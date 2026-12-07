import { NextResponse } from 'next/server';
import { getAppVersion } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const HEADERS = { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0', 'Access-Control-Allow-Origin': '*' };

// Public: latest Android app release for the in-app update check.
export async function GET() {
  try {
    return NextResponse.json(await getAppVersion(), { headers: HEADERS });
  } catch {
    return NextResponse.json({ versionCode: 5, versionName: '1.4', apkUrl: 'https://bkmovie.vercel.app/app/BKMovie.apk', notes: 'Upload yana ci gaba ko ka fita', force: false }, { headers: HEADERS });
  }
}
