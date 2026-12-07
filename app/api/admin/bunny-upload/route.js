import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createTusUpload } from '@/lib/bunny';

// Body: { title }. Creates the video in Bunny Stream and returns a signed TUS upload for the browser.
export async function POST(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  try {
    const { title } = await req.json();
    return NextResponse.json(await createTusUpload(title));
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
