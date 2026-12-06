import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { createUploadUrl } from '@/lib/r2';

const ALLOWED = {
  posters: ['image/jpeg', 'image/png', 'image/webp'],
  videos: ['video/mp4', 'video/webm', 'video/quicktime'],
};

// Body: { filename, contentType, folder: 'posters' | 'videos' }
export async function POST(req) {
  const user = await getUser();
  if (!user?.is_admin) return NextResponse.json({ error: 'Admins only' }, { status: 403 });

  const { filename, contentType, folder } = await req.json();
  if (!ALLOWED[folder]?.includes(contentType))
    return NextResponse.json({ error: 'File type not allowed' }, { status: 400 });

  const urls = await createUploadUrl(filename, contentType, folder);
  return NextResponse.json(urls);
}
