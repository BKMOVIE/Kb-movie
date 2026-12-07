import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { pendingUploads } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

// Films whose video upload has not finished (for "Upload bai kare ba" in Admin).
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  return NextResponse.json({ uploads: await pendingUploads() });
}
