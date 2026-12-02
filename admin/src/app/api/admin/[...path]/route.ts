import { NextResponse } from 'next/server';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL;
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY;
const UPSTREAM_TIMEOUT_MS = 12_000;

function cleanBaseUrl(value: string) {
  return value.replace(/\/+$/, '');
}

async function proxy(request: Request, path: string[]) {
  if (!ADMIN_SECRET_KEY) {
    return NextResponse.json({ error: 'ADMIN_SECRET_KEY is not configured.' }, { status: 500 });
  }

  if (!ADMIN_API_URL) {
    return NextResponse.json({ error: 'NEXT_PUBLIC_ADMIN_API_URL is not configured.' }, { status: 500 });
  }

  const url = new URL(request.url);
  const targetUrl = `${cleanBaseUrl(ADMIN_API_URL)}/${path.join('/')}${url.search}`;
  const body = request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.text();

  const upstreamSignal = request.signal
    ? AbortSignal.any([request.signal, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)])
    : AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      method: request.method,
      headers: {
        'Content-Type': request.headers.get('content-type') || 'application/json',
        'x-admin-secret': ADMIN_SECRET_KEY,
      },
      body,
      cache: 'no-store',
      signal: upstreamSignal,
    });
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      return NextResponse.json(
        { error: 'Upstream admin service timed out after 12s.' },
        { status: 504 }
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      return NextResponse.json({ error: 'Request was aborted.' }, { status: 499 });
    }
    const message = err instanceof Error ? err.message : 'Upstream admin service is unreachable.';
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const payload = await response.json().catch(() => null);
    return NextResponse.json(payload ?? {}, { status: response.status });
  }

  return new NextResponse(await response.text(), { status: response.status });
}

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(request, (await params).path);
}

export async function POST(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(request, (await params).path);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(request, (await params).path);
}

export async function PUT(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(request, (await params).path);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(request, (await params).path);
}
