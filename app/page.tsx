'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

type GenerateResponse = {
  script: string;
  movieflow: {
    id: string;
    status: string;
    videoUrl?: string;
    title?: string;
    metadata?: Record<string, unknown>;
  } | null;
  warning?: string;
};

type MovieFlowStatusResponse = {
  movieflow: GenerateResponse['movieflow'];
  warning?: string;
};

const defaultPrompt = 'A heartwarming short film about a robot learning to paint in a neon-lit future city.';

const durationOptions = [
  { value: '30', label: '30s' },
  { value: '45', label: '45s' },
  { value: '60', label: '60s' }
];

const aspectRatios = [
  { value: '16:9', label: '16:9 (Landscape)' },
  { value: '9:16', label: '9:16 (Vertical)' },
  { value: '1:1', label: '1:1 (Square)' }
];

export default function HomePage() {
  const [idea, setIdea] = useState(defaultPrompt);
  const [style, setStyle] = useState('Cinematic, high contrast lighting, inspired by Blade Runner.');
  const [voice, setVoice] = useState('Warm, empathetic narrator with subtle synth ambiance.');
  const [duration, setDuration] = useState('45');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [statusHistory, setStatusHistory] = useState<string[]>([]);

  const handleSubmit = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setWarning(null);
    setStatusHistory([]);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          idea,
          style,
          voice,
          duration,
          aspectRatio
        })
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody?.message ?? 'Failed to generate video.');
      }

      const data: GenerateResponse = await response.json();
      setResult(data);
      setWarning(data.warning ?? null);
      setStatusHistory(['Generated script via Qwen']);

      if (data.movieflow) {
        const job = data.movieflow;
        setStatusHistory((history) => [...history, `MovieFlow job created (#${job.id})`]);
      } else if (data.warning) {
        setStatusHistory((history) => [...history, 'MovieFlow integration not active.']);
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setLoading(false);
    }
  }, [idea, style, voice, duration, aspectRatio]);

  useEffect(() => {
    if (!result?.movieflow?.id) {
      setPolling(false);
      return;
    }

    const job = result.movieflow;
    if (job.videoUrl || job.status === 'completed' || job.status === 'ready') {
      setPolling(false);
      return;
    }

    setPolling(true);
    const poll = async () => {
      try {
        const res = await fetch(`/api/movieflow/status/${job.id}`);
        if (!res.ok) {
          throw new Error('Failed to refresh MovieFlow status.');
        }
        const payload: MovieFlowStatusResponse = await res.json();
        setWarning(payload.warning ?? null);
        setResult((prev) => {
          if (!prev) {
            return prev;
          }
          const previousStatus = prev.movieflow?.status;
          const nextMovieflow = payload.movieflow ?? prev.movieflow;
          if (nextMovieflow?.status && previousStatus !== nextMovieflow.status) {
            setStatusHistory((history) => [...history, `MovieFlow status: ${nextMovieflow.status}`]);
          }
          return {
            ...prev,
            movieflow: nextMovieflow
          };
        });
        if (
          payload.movieflow?.videoUrl ||
          payload.movieflow?.status === 'ready' ||
          payload.movieflow?.status === 'completed'
        ) {
          setPolling(false);
        }
      } catch (err) {
        console.error(err);
        setPolling(false);
      }
    };

    poll();
    const interval = setInterval(poll, 8000);

    return () => {
      clearInterval(interval);
    };
  }, [result?.movieflow?.id, result?.movieflow?.status]);

  const isGenerateDisabled = useMemo(() => {
    return loading || !idea.trim();
  }, [loading, idea]);

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-12 px-6 py-12">
      <header className="space-y-4 text-center">
        <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Agentic Video Studio</h1>
        <p className="text-neutral-300 md:text-lg">
          Ideate with Qwen, storyboard with MovieFlow. Describe your concept and this agent will craft a script and
          launch a MovieFlow production pipeline.
        </p>
      </header>

      <section className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 shadow-xl">
          <h2 className="text-xl font-semibold">Creative Brief</h2>
          <label className="flex flex-col gap-2">
            <span className="text-sm uppercase tracking-wide text-neutral-400">Concept</span>
            <textarea
              value={idea}
              onChange={(event) => setIdea(event.target.value)}
              className="h-40 w-full resize-none rounded-xl border border-neutral-700 bg-neutral-950/60 px-4 py-3 text-base text-neutral-100 outline-none transition focus:border-brand-400 focus:bg-neutral-900"
              placeholder="Describe the story you want to tell"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm uppercase tracking-wide text-neutral-400">Visual Style</span>
            <input
              value={style}
              onChange={(event) => setStyle(event.target.value)}
              className="rounded-xl border border-neutral-700 bg-neutral-950/60 px-4 py-3 text-base text-neutral-100 outline-none transition focus:border-brand-400 focus:bg-neutral-900"
              placeholder="e.g. Moody cyberpunk, dynamic camera work"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm uppercase tracking-wide text-neutral-400">Voice & Audio</span>
            <input
              value={voice}
              onChange={(event) => setVoice(event.target.value)}
              className="rounded-xl border border-neutral-700 bg-neutral-950/60 px-4 py-3 text-base text-neutral-100 outline-none transition focus:border-brand-400 focus:bg-neutral-900"
              placeholder="Narration or ambience notes"
            />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-sm uppercase tracking-wide text-neutral-400">Duration</span>
              <select
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                className="rounded-xl border border-neutral-700 bg-neutral-950/60 px-4 py-3 text-base text-neutral-100 outline-none transition focus:border-brand-400 focus:bg-neutral-900"
              >
                {durationOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm uppercase tracking-wide text-neutral-400">Aspect Ratio</span>
              <select
                value={aspectRatio}
                onChange={(event) => setAspectRatio(event.target.value)}
                className="rounded-xl border border-neutral-700 bg-neutral-950/60 px-4 py-3 text-base text-neutral-100 outline-none transition focus:border-brand-400 focus:bg-neutral-900"
              >
                {aspectRatios.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isGenerateDisabled}
            className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-lg font-semibold text-white transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:bg-brand-900 disabled:text-neutral-400"
          >
            {loading ? 'Generating…' : 'Generate Script & Video'}
          </button>
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6">
            <h3 className="text-lg font-semibold">Automation Timeline</h3>
            <ol className="mt-4 space-y-3 text-sm text-neutral-300">
              {statusHistory.length === 0 ? (
                <li className="text-neutral-500">Status updates will appear here once you launch a run.</li>
              ) : (
                statusHistory.map((entry, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="mt-1 inline-block h-2 w-2 rounded-full bg-brand-400" aria-hidden />
                    <span>{entry}</span>
                  </li>
                ))
              )}
              {polling ? <li className="text-neutral-400">Polling MovieFlow for updates…</li> : null}
            </ol>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6">
            <h3 className="text-lg font-semibold">Script</h3>
            {result?.script ? (
              <article className="mt-4 space-y-4 whitespace-pre-wrap text-sm leading-relaxed text-neutral-200">
                {result.script.split('\n').map((chunk, index) => (
                  <p key={index}>{chunk}</p>
                ))}
              </article>
            ) : (
              <p className="mt-3 text-sm text-neutral-500">Run the agent to see the generated screenplay.</p>
            )}
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6">
            <h3 className="text-lg font-semibold">MovieFlow Output</h3>
            {warning ? <p className="mt-3 text-sm text-amber-300">{warning}</p> : null}
            {result?.movieflow ? (
              <div className="mt-4 space-y-4 text-sm text-neutral-200">
                <div className="space-y-2 text-neutral-300">
                  <p>
                    <span className="text-neutral-500">Job ID:</span> {result.movieflow.id}
                  </p>
                  <p>
                    <span className="text-neutral-500">Status:</span> {result.movieflow.status}
                  </p>
                </div>
                {result.movieflow.videoUrl ? (
                  <video
                    className="w-full rounded-xl border border-neutral-800"
                    controls
                    src={result.movieflow.videoUrl}
                    poster={result.movieflow.metadata?.posterUrl as string | undefined}
                  />
                ) : (
                  <p className="text-neutral-500">
                    MovieFlow is rendering your video. This panel will update automatically once it is ready.
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-neutral-500">Submit a brief to start a MovieFlow render.</p>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}
