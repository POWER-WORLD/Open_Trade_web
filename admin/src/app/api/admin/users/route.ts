import { NextResponse } from 'next/server';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL;
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY;

function cleanBaseUrl(value: string) {
  return value.replace(/\/+$/, '');
}

export async function GET() {
  if (!ADMIN_SECRET_KEY) {
    return NextResponse.json({ error: 'ADMIN_SECRET_KEY is not configured.' }, { status: 500 });
  }

  if (!ADMIN_API_URL) {
    return NextResponse.json({ error: 'NEXT_PUBLIC_ADMIN_API_URL is not configured.' }, { status: 500 });
  }

  const response = await fetch(`${cleanBaseUrl(ADMIN_API_URL)}/users`, {
    headers: {
      'x-admin-secret': ADMIN_SECRET_KEY,
    },
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    return NextResponse.json(
      { error: payload?.error || 'Failed to load admin users.' },
      { status: response.status },
    );
  }

  const users = Array.isArray(payload) ? payload : payload?.users ?? [];

  return NextResponse.json({
    users,
    count: users.length,
  });
}