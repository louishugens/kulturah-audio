# Kulturah Audio - PDF to Audio Lesson Generator

A Next.js application that converts PDF files into audio lessons using AI-generated scripts and ElevenLabs text-to-speech.

## Features

- Upload PDF files and automatically extract text
- Generate multiple ~5-minute lesson scripts using Claude Sonnet 4.5 via Vercel AI Gateway
- Convert scripts to MP3 audio using ElevenLabs with your cloned voice
- Parallel audio generation with download links available as soon as each file is ready
- Built with Workflow DevKit for durable, reliable orchestration

## Getting Started

First, install dependencies:

```bash
npm install
```

Set up your environment variables by creating a `.env.local` file (see `.env.example` for reference):

```bash
# ElevenLabs API
ELEVENLABS_API_KEY=your_api_key_here
ELEVENLABS_VOICE_ID=your_cloned_voice_id_here

# Vercel Blob Storage
BLOB_READ_WRITE_TOKEN=your_blob_token_here

# Vercel KV (provided automatically when using Vercel KV integration)
KV_URL=your_kv_url_here
KV_REST_API_URL=your_kv_rest_url_here
KV_REST_API_TOKEN=your_kv_rest_token_here
KV_REST_API_READ_ONLY_TOKEN=your_kv_readonly_token_here

# Vercel AI Gateway (if using)
# Configure according to Vercel AI Gateway setup
```

Then, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Tech Stack

- **Next.js 16** - React framework
- **Workflow DevKit** - Durable workflow orchestration
- **AI SDK** - AI model integration via Vercel AI Gateway
- **Claude Sonnet 4.5** - Script generation
- **ElevenLabs** - Text-to-speech with cloned voice
- **Vercel Blob** - File storage
- **Vercel KV** - Job state management
- **shadcn/ui** - UI components
- **AI Elements** - AI-focused UI components

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Workflow DevKit](https://useworkflow.dev/)
- [Vercel AI SDK](https://sdk.vercel.ai/)
- [ElevenLabs API](https://elevenlabs.io/docs)

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme).

Make sure to configure all environment variables in your Vercel project settings.
