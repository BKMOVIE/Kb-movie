import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { inboxFor, markAllRead } from '@/lib/inbox';
import { imageUrl } from '@/lib/images';
import { getFirebaseWeb } from '@/lib/settings';
import { IconBell } from '@/components/Icons';
import PushToggle from '@/components/PushToggle';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Inbox - BK Movie' };

const when = (d) => new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' });

export default async function Inbox() {
  const user = await getUser();
  if (!user) {
    return (
      <div className="x-view">
        <h1 className="x-h1">Inbox</h1>
        <div className="x-empty"><IconBell /><h2>Log in to see your messages</h2><p>News about new films and your account shows up here.</p>
          <Link href="/login?next=/inbox" className="x-btn x-btn--accent" style={{ marginTop: 16 }}>Log in</Link></div>
      </div>
    );
  }
  const [items, fb] = await Promise.all([inboxFor(user), getFirebaseWeb()]);
  await markAllRead(user, items.filter((m) => !m.read).map((m) => m.id));
  return (
    <div className="x-view">
      <h1 className="x-h1">Inbox</h1>
      <p className="x-sub">Messages from BK Movie.</p>
      {fb?.vapidKey ? <PushToggle /> : <p className="x-note-line">Phone notifications are not set up yet. New messages still show here.</p>}
      {items.length ? (
        <ul className="x-inbox">
          {items.map((m) => (
            <li key={m.id} className={m.read ? '' : 'unread'}>
              {m.image_id && <img src={imageUrl(m.image_id)} alt="" loading="lazy" />}
              <div className="x-inbox__body">
                <h2>{!m.read && <span className="x-dot" aria-label="New" />}{m.title}</h2>
                <p>{m.body}</p>
                <time>{when(m.created_at)}</time>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="x-empty"><IconBell /><h2>No messages yet</h2><p>When we post news or new films, you will see it here.</p></div>
      )}
    </div>
  );
}
