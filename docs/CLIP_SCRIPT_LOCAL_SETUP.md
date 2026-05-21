# Clip Script Online Setup

This tool converts YouTube video audio into text using OpenAI transcription.

## Pipeline

1. Parse the YouTube link.
2. Download the audio track locally.
3. Convert it to WAV with FFmpeg.
4. Send it to OpenAI for transcription.

## Required Environment Variables

Add these to `.env.local`:

```bash
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_TRANSCRIBE_MODEL=whisper-1
OPENAI_TRANSCRIBE_LANGUAGE=vi
```

## Dependencies

- `youtube-dl-exec`
- Access to the OpenAI API

## Windows Example

No local Whisper model file is needed.

Example:

```bash
OPENAI_API_KEY=sk-...
OPENAI_TRANSCRIBE_MODEL=whisper-1
OPENAI_TRANSCRIBE_LANGUAGE=vi
```

## Troubleshooting

- If transcription fails immediately, check that `OPENAI_API_KEY` is set and valid.
- If download fails, verify that the server can reach YouTube and that `yt-dlp` can run in your environment.
- If your server cannot spawn `yt-dlp`, move the download step to a hosted service.
