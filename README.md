# Thiết lập biến môi trường cho gửi liên hệ về Telegram

Thêm vào file `.env.local`:

```
TELEGRAM_BOT_TOKEN_CONTACT_FORM=8587421585:AAHXA_Vz9VMAeBAF_1ou5po40qH-cJX9kKA
TELEGRAM_CHAT_ID_CONTACT_FORM=6272296083
```

## Clip Script Online Transcription

The `Clip Script` tool at `/tien-ich/clipScript` downloads the video audio locally and sends it to OpenAI for transcription. You do not need a local Whisper model file.

Add these to `.env.local`:

```bash
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_TRANSCRIBE_MODEL=whisper-1
OPENAI_TRANSCRIBE_LANGUAGE=vi
```

Notes:

- `youtube-dl-exec` is used to fetch the audio from the video link.
- The transcript step runs online through OpenAI.
- If your server cannot run video downloads, you will need a separate hosted downloader.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
