import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { saveImage, imageUrl } from '@/lib/images';

// Body: { data: 'data:image/webp;base64,...' } (already resized in the browser). Returns { id, url }.
export async function POST(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  try {
    const { data } = await req.json();
    const id = await saveImage(data);
    return NextResponse.json({ id, url: imageUrl(id) });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
