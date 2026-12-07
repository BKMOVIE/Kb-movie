import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { AdminNav } from './ui';
import { PendingUploads } from '@/components/UploadManager';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin - BK Movie' };

export default async function AdminLayout({ children }) {
  const user = await getUser();
  if (!user) redirect('/login?next=/admin');
  if (!user.is_admin) {
    return (
      <div className="x-view">
        <div className="x-empty"><h2>Admins only</h2><p>This page is for the BK Movie team.</p><Link href="/" className="x-btn x-btn--accent" style={{ marginTop: 16 }}>Back home</Link></div>
      </div>
    );
  }
  return (
    <div className="x-view a-wrap">
      <AdminNav />
      <PendingUploads />
      {children}
    </div>
  );
}
