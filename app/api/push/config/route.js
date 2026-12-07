import { NextResponse } from 'next/server';
import { getFirebaseWeb } from '@/lib/settings';

export const dynamic = 'force-dynamic';

// Public Firebase web config (safe to share) for the browser.
export async function GET() {
  const fb = await getFirebaseWeb();
  return NextResponse.json(fb || {});
}
