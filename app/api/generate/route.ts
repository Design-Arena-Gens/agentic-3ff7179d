import { NextResponse } from 'next/server';

import { generateScriptWithQwen } from '@/lib/qwen';
import { createMovieFlowJob } from '@/lib/movieflow';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const idea = String(body?.idea ?? '').trim();
    if (!idea) {
      return NextResponse.json({ message: 'Idea is required.' }, { status: 400 });
    }

    const style = String(body?.style ?? '').trim();
    const voice = String(body?.voice ?? '').trim();
    const duration = String(body?.duration ?? '45');
    const aspectRatio = String(body?.aspectRatio ?? '16:9');

    const script = await generateScriptWithQwen({ idea, style, voice, duration, aspectRatio });

    try {
      const job = await createMovieFlowJob({ script, idea, style, voice, duration, aspectRatio });
      return NextResponse.json({ script, movieflow: job });
    } catch (movieflowError) {
      console.error(movieflowError);
      return NextResponse.json(
        {
          script,
          movieflow: null,
          warning:
            movieflowError instanceof Error ? movieflowError.message : 'Failed to create MovieFlow job. Check your API keys.'
        },
        { status: 200 }
      );
    }
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : 'Unexpected error.'
      },
      { status: 500 }
    );
  }
}
