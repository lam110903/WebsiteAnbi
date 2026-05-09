import type { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import ffmpegStatic from 'ffmpeg-static';
import youtubeDl from 'youtube-dl-exec';

export const config = {
  api: {
    bodyParser: false,
  },
};

const ffmpegPath = process.env.FFMPEG_PATH || ffmpegStatic || 'ffmpeg';

function isLikelyMediaContentType(contentType: string): boolean {
  const normalized = contentType.toLowerCase();
  return (
    normalized.startsWith('video/') ||
    normalized.startsWith('audio/') ||
    normalized.includes('application/octet-stream')
  );
}

async function writeWebStreamToWritable(stream: ReadableStream<Uint8Array>, dest: NodeJS.WritableStream): Promise<void> {
  const reader = stream.getReader();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!dest.write(Buffer.from(value))) {
        await new Promise<void>((resolve, reject) => {
          dest.once('drain', resolve);
          dest.once('error', reject);
        });
      }
    }

    await new Promise<void>((resolve, reject) => {
      dest.end(() => resolve());
      dest.once('error', reject);
    });
  } finally {
    reader.releaseLock();
  }
}

async function pipeWebStreamToFfmpegOutput(
  stream: ReadableStream<Uint8Array>,
  outputPath: string,
): Promise<void> {
  const args = ['-y', '-i', 'pipe:0', '-vn', '-acodec', 'libmp3lame', '-q:a', '2', outputPath];
  const p = spawn(ffmpegPath, args);
  let stderr = '';
  p.stderr.on('data', (d) => (stderr += d.toString()));

  const finished = new Promise<void>((resolve, reject) => {
    p.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with ${code}: ${stderr}`));
    });
    p.on('error', reject);
  });

  if (!p.stdin) {
    p.kill('SIGKILL');
    throw new Error('ffmpeg stdin unavailable');
  }

  try {
    await writeWebStreamToWritable(stream, p.stdin);
    await finished;
  } catch (error) {
    p.kill('SIGKILL');
    throw error;
  }
}

async function resolveDirectMediaUrlFromWebsite(url: string): Promise<string> {
  const result = await youtubeDl(url, {
    getUrl: true,
    format: 'bestaudio/best',
    noPlaylist: true,
    noWarnings: true,
    ignoreConfig: true,
    preferFreeFormats: true,
    preferFfmpeg: true,
    quiet: true,
  });

  const resolved = Array.isArray(result) ? result[0] : result;
  const directUrl = String(resolved || '').trim().split(/\r?\n/)[0]?.trim();

  if (!directUrl) {
    throw new Error('Không thể lấy URL media thật từ trang web này');
  }

  return directUrl;
}

const runFfmpeg = (inputPath: string, outputPath: string) =>
  new Promise<void>((resolve, reject) => {
    const args = ['-y', '-i', inputPath, '-vn', '-acodec', 'libmp3lame', '-q:a', '2', outputPath];
    const p = spawn(ffmpegPath, args);
    let stderr = '';
    p.on('error', reject);
    p.stderr.on('data', (d) => (stderr += d.toString()));
    p.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with ${code}: ${stderr}`));
    });
  });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end('Method not allowed');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'audio-extract-'));
  const outputPath = path.join(tmpDir, 'output.mp3');

  try {
    const contentType = String(req.headers['content-type'] || '');
    if (contentType.includes('multipart/form-data')) {
      const form = formidable({ multiples: false, keepExtensions: true });
      await new Promise<void>((resolve, reject) => {
        form.parse(req, async (err: unknown, fields: formidable.Fields, files: formidable.Files) => {
          if (err) return reject(err);
          const fileEntry = files.file;
          const file = Array.isArray(fileEntry) ? fileEntry[0] : fileEntry;
          if (!file) return reject(new Error('No file uploaded'));
          try {
            await runFfmpeg(file.filepath, outputPath);
            await fs.promises.unlink(file.filepath).catch(() => {});
            resolve();
          } catch (error) {
            reject(error);
          }
        });
      });
    } else {
      // expect JSON { url }
      const buffers: Buffer[] = [];
      for await (const chunk of req) {
        buffers.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const body = Buffer.concat(buffers).toString();
      const data = JSON.parse(body || '{}');
      const url = data.url;
      if (!url) throw new Error('No url provided');
      const resp = await fetch(url, { redirect: 'follow' });
      const contentType = String(resp.headers.get('content-type') || '');

      if (resp.ok && isLikelyMediaContentType(contentType)) {
        if (!resp.body) throw new Error('Failed to read video response body');
        await pipeWebStreamToFfmpegOutput(resp.body, outputPath);
      } else {
        const directMediaUrl = await resolveDirectMediaUrlFromWebsite(url);
        await runFfmpeg(directMediaUrl, outputPath);
      }
    }

    const stat = await fs.promises.stat(outputPath);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', String(stat.size));
    res.setHeader('Content-Disposition', 'attachment; filename="extracted.mp3"');
    const stream = fs.createReadStream(outputPath);
    stream.pipe(res);
    stream.on('end', () => {
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    });
  } catch (error: unknown) {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    const message = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: message });
  }
}
