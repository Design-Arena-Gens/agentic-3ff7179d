import { NextResponse } from 'next/server';

import { fetchMovieFlowJob } from '@/lib/movieflow';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: {
    params: { id: string };
  }
) {
  const id = context.params?.id;
  if (!id) {
    return NextResponse.json({ message: 'Missing MovieFlow job id.' }, { status: 400 });
  }

  try {
    const job = await fetchMovieFlowJob(id);
    return NextResponse.json({ movieflow: job });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : 'Failed to fetch MovieFlow status.'
      },
      { status: 500 }
    );
  }
}
