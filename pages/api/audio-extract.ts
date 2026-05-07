import type { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';

export const config = {
  api: {
    bodyParser: false,
  },
};

async function writeWebStreamToFile(stream: ReadableStream<Uint8Array>, dest: string): Promise<void> {
  const out = fs.createWriteStream(dest);
  const reader = stream.getReader();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!out.write(Buffer.from(value))) {
        await new Promise<void>((resolve, reject) => {
          out.once('drain', resolve);
          out.once('error', reject);
        });
      }
    }

    await new Promise<void>((resolve, reject) => {
      out.end(() => resolve());
      out.once('error', reject);
    });
  } finally {
    reader.releaseLock();
  }
}

const runFfmpeg = (inputPath: string, outputPath: string) =>
  new Promise<void>((resolve, reject) => {
    const args = ['-y', '-i', inputPath, '-vn', '-acodec', 'libmp3lame', '-q:a', '2', outputPath];
    const p = spawn('ffmpeg', args);
    let stderr = '';
    p.stderr.on('data', (d) => (stderr += d.toString()));
    p.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with ${code}: ${stderr}`));
    });
  });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end('Method not allowed');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'audio-extract-'));
  const inputPath = path.join(tmpDir, 'input');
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
            await fs.promises.copyFile(file.filepath, inputPath);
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
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('Failed to fetch video');
      if (!resp.body) throw new Error('Failed to read video response body');
      await writeWebStreamToFile(resp.body, inputPath);
    }

    await runFfmpeg(inputPath, outputPath);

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
