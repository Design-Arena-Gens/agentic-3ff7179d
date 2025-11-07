export type MovieFlowJob = {
  id: string;
  status: string;
  videoUrl?: string;
  title?: string;
  metadata?: Record<string, unknown>;
  raw?: unknown;
};

export type CreateMovieFlowPayload = {
  script: string;
  idea: string;
  style: string;
  voice: string;
  duration: string;
  aspectRatio: string;
};

const REQUIRED_MESSAGE =
  'MOVIEFLOW_API_BASE_URL and MOVIEFLOW_API_KEY must be set in the environment to use MovieFlow integration.';

function getBaseUrl() {
  const base = process.env.MOVIEFLOW_API_BASE_URL?.replace(/\/$/, '');
  if (!base) {
    throw new Error(REQUIRED_MESSAGE);
  }
  return base;
}

function getHeaders() {
  const apiKey = process.env.MOVIEFLOW_API_KEY;
  if (!apiKey) {
    throw new Error(REQUIRED_MESSAGE);
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`
  };
}

export async function createMovieFlowJob(payload: CreateMovieFlowPayload): Promise<MovieFlowJob> {
  const baseUrl = getBaseUrl();
  const response = await fetch(`${baseUrl}/videos`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      script: payload.script,
      idea: payload.idea,
      visual_style: payload.style,
      voice_direction: payload.voice,
      duration_seconds: Number(payload.duration),
      aspect_ratio: payload.aspectRatio,
      workflow_id: process.env.MOVIEFLOW_WORKFLOW_ID,
      callbacks: process.env.MOVIEFLOW_WEBHOOK_URL
        ? [
            {
              event: 'completed',
              url: process.env.MOVIEFLOW_WEBHOOK_URL
            }
          ]
        : undefined
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`MovieFlow create failed (${response.status}): ${body}`);
  }

  const data = await response.json();
  return normaliseJob(data);
}

export async function fetchMovieFlowJob(id: string): Promise<MovieFlowJob> {
  const baseUrl = getBaseUrl();
  const response = await fetch(`${baseUrl}/videos/${id}`, {
    method: 'GET',
    headers: getHeaders()
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`MovieFlow status failed (${response.status}): ${body}`);
  }

  const data = await response.json();
  return normaliseJob(data);
}

function normaliseJob(raw: any): MovieFlowJob {
  if (!raw) {
    throw new Error('MovieFlow response was empty.');
  }

  const job = raw.job ?? raw.data ?? raw;
  const id = String(job.id ?? job.job_id ?? job.video_id ?? '');
  if (!id) {
    throw new Error('MovieFlow response missing job id.');
  }

  const status = String(job.status ?? job.state ?? 'unknown');
  const videoUrl = job.video_url ?? job.output_url ?? job.asset_url ?? undefined;

  return {
    id,
    status,
    videoUrl,
    title: job.title ?? job.name,
    metadata: {
      ...job.metadata,
      posterUrl: job.poster_url ?? job.thumbnail_url
    },
    raw
  };
}
