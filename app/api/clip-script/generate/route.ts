import fs from 'fs';
import os from 'os';
import path from 'path';
import { NextResponse } from 'next/server';
import youtubeDl from 'youtube-dl-exec';

function extractYouTubeId(url: string) {
  // common YouTube URL patterns
  const vMatch = url.match(/[?&]v=([A-Za-z0-9_-]{11})/);
  if (vMatch) return vMatch[1];
  const shortMatch = url.match(/youtu\.be\/([A-Za-z0-9_-]{11})/);
  if (shortMatch) return shortMatch[1];
  const embedMatch = url.match(/embed\/([A-Za-z0-9_-]{11})/);
  if (embedMatch) return embedMatch[1];
  return null;
}

async function downloadYoutubeAudio(url: string, outputPrefix: string) {
  await youtubeDl(url, {
    noPlaylist: true,
    noWarnings: true,
    quiet: true,
    ignoreConfig: true,
    preferFreeFormats: true,
    preferFfmpeg: true,
    extractAudio: true,
    audioFormat: 'mp3',
    output: `${outputPrefix}.%(ext)s`,
  });

  const candidates = ['.mp3', '.m4a', '.webm', '.opus', '.aac', '.wav'];
  const existing = candidates
    .map((ext) => `${outputPrefix}${ext}`)
    .find((filePath) => fs.existsSync(filePath));

  if (!existing) {
    throw new Error('Không tải được audio từ video');
  }

  return existing;
}

async function transcribeWithOpenAI(audioPath: string) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Thiếu OPENAI_API_KEY trong .env.local.');
  }

  const model = process.env.OPENAI_TRANSCRIBE_MODEL?.trim() || 'whisper-1';
  const language = process.env.OPENAI_TRANSCRIBE_LANGUAGE?.trim() || 'vi';
  const audioBuffer = await fs.promises.readFile(audioPath);
  const contentType =
    audioPath.endsWith('.mp3')
      ? 'audio/mpeg'
      : audioPath.endsWith('.m4a')
        ? 'audio/mp4'
        : audioPath.endsWith('.webm')
          ? 'audio/webm'
          : 'application/octet-stream';

  const formData = new FormData();
  formData.append('model', model);
  formData.append('language', language);
  formData.append('response_format', 'text');
  formData.append('file', new Blob([audioBuffer], { type: contentType }), path.basename(audioPath));

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(`OpenAI transcription failed (${response.status}): ${responseText}`);
  }

  return responseText.trim();
}

export async function POST(req: Request) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-script-'));

  try {
    if (!process.env.OPENAI_API_KEY?.trim()) {
      return NextResponse.json(
        { error: 'Thiếu OPENAI_API_KEY trong .env.local.' },
        { status: 500 },
      );
    }

    const body = await req.json();
    const url = String(body?.url || '').trim();
    if (!url) return NextResponse.json({ error: 'Missing url' }, { status: 400 });

    const id = extractYouTubeId(url);
    if (!id) return NextResponse.json({ error: 'Không phải URL YouTube hợp lệ' }, { status: 400 });

    const audioPrefix = path.join(tmpDir, `audio-${id}`);

    const downloadedAudioPath = await downloadYoutubeAudio(url, audioPrefix);

    const text = await transcribeWithOpenAI(downloadedAudioPath);
    return NextResponse.json({ text });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }
}
