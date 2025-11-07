# Agentic Video Studio

A Next.js edge-ready agent that orchestrates Qwen for screenplay generation and MovieFlow for automated video production. Provide a creative brief and the app delivers a scripted outline while launching a MovieFlow render job, with live status polling and playback when the video is ready.

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create a `.env.local` file in the project root with the required credentials:

```bash
# Qwen (DashScope) API
QWEN_API_KEY=your_dashscope_api_key
# Optional: override the default model (defaults to qwen-plus)
# QWEN_MODEL=qwen-max

# MovieFlow API
MOVIEFLOW_API_BASE_URL=https://<your-movieflow-api-host>
MOVIEFLOW_API_KEY=your_movieflow_token
# Optional workflow customisation
# MOVIEFLOW_WORKFLOW_ID=wf_xxx
# MOVIEFLOW_WEBHOOK_URL=https://example.com/hooks/movieflow
```

> `MOVIEFLOW_API_BASE_URL` and `MOVIEFLOW_API_KEY` must point to the MovieFlow REST API you have access to. The generator expects MovieFlow endpoints compatible with `POST {baseUrl}/videos` and `GET {baseUrl}/videos/:id`.

### 3. Run locally

```bash
npm run dev
```

Visit http://localhost:3000 to iterate on prompts and inspect the workflow timeline.

### 4. Build for production

```bash
npm run build
npm run start
```

## Architecture Overview

- **Next.js App Router (Edge runtime)** – React UI paired with API routes deployed to the edge for low-latency orchestrations.
- **`/api/generate`** – Validates user input, calls Qwen to craft a screenplay, then boots a MovieFlow render job. Returns the script, job metadata, and soft error messaging when MovieFlow is unavailable.
- **`/api/movieflow/status/[id]`** – Polls MovieFlow for job progress, normalises the response, and streams status updates back to the UI.
- **React Client** – Tailwind-styled control panel with real-time status timeline, screenplay viewer, and video playback once MovieFlow delivers a URL.

## Additional Notes

- The MovieFlow integration requires a compatible API. Update `lib/movieflow.ts` if your endpoint naming differs.
- The UI gracefully handles missing MovieFlow credentials by still exposing the Qwen-generated script and warning the operator.
- For deployments (e.g. Vercel), surface the same environment variables in the hosting platform.

Happy storytelling! 🎬
