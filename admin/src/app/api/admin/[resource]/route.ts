import { NextResponse } from 'next/server';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL;
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY;

const ALLOWED_RESOURCES = new Set(['buyers', 'sellers', 'shops', 'providers', 'products', 'services', 'service-applications', 'delivery-applications']);

function cleanBaseUrl(value: string) {
  return value.replace(/\/+$/, '');
}

export async function GET(_: Request, { params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;

  if (!ALLOWED_RESOURCES.has(resource)) {
    return NextResponse.json({ error: 'Unsupported admin resource.' }, { status: 404 });
  }

  if (!ADMIN_SECRET_KEY) {
    return NextResponse.json({ error: 'ADMIN_SECRET_KEY is not configured.' }, { status: 500 });
  }

  if (!ADMIN_API_URL) {
    return NextResponse.json({ error: 'NEXT_PUBLIC_ADMIN_API_URL is not configured.' }, { status: 500 });
  }

  const response = await fetch(`${cleanBaseUrl(ADMIN_API_URL)}/${resource}`, {
    headers: {
      'x-admin-secret': ADMIN_SECRET_KEY,
    },
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    return NextResponse.json(
      { error: payload?.error || `Failed to load admin ${resource}.` },
      { status: response.status },
    );
  }

  if (resource.endsWith('applications')) {
    return NextResponse.json(payload, { status: response.status });
  }

  const users = Array.isArray(payload?.users)
    ? payload.users
    : Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : [];

  return NextResponse.json({
    users,
    count: users.length,
  });
}