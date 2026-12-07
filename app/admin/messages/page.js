import { sql } from '@/lib/db';
import { getFirebaseWeb, getFirebaseServiceAccount } from '@/lib/settings';
import { imageUrl } from '@/lib/images';
import { prettyPhone } from '@/lib/config';
import { fmtDateTime } from '../parts';
import { ActButton } from '../ui';
import Compose from './Compose';

export const dynamic = 'force-dynamic';

export default async function Messages() {
  const [web, sa, sent, devices] = await Promise.all([
    getFirebaseWeb(),
    getFirebaseServiceAccount(),
    sql`SELECT m.*, u.full_name, u.phone, (SELECT COUNT(*)::int FROM message_reads r WHERE r.message_id = m.id) AS reads
        FROM messages m LEFT JOIN users u ON u.id = m.user_id ORDER BY m.created_at DESC LIMIT 50`,
    sql`SELECT COUNT(*)::int AS n FROM fcm_tokens`,
  ]);
  const pushReady = !!(web && sa);
  return (
    <>
      <h1 className="x-h1">Messages</h1>
      <p className="x-sub">Messages go to the Inbox (bell at the top of the site){pushReady ? ` and as a phone notification to ${devices[0].n} device${devices[0].n === 1 ? '' : 's'}` : ''}.</p>
      {!pushReady && <p className="a-note">Push notifications are not configured yet. Add the Firebase settings in Settings; the Inbox works without them.</p>}
      {pushReady && !web.vapidKey && <p className="a-note">Add the Firebase VAPID key in Settings so browsers can turn on notifications.</p>}
      <Compose />
      <h2 className="x-h2">Sent</h2>
      {sent.length ? (
        <ul className="a-list">
          {sent.map((m) => (
            <li key={m.id} className="a-item a-msgitem">
              {m.image_id && <img src={imageUrl(m.image_id)} alt="" className="a-msgitem__img" />}
              <div className="a-item__main">
                <b>{m.title}</b>
                <span className="a-clamp">{m.body}</span>
                <small>{m.user_id ? `To ${m.full_name || prettyPhone(m.phone)}` : 'To all users'} · {fmtDateTime(m.created_at)} · {m.reads} read</small>
                {m.push_note && <small>{m.push_note}</small>}
              </div>
              <div className="a-item__side">
                <ActButton url={`/api/admin/messages?id=${m.id}`} method="DELETE" confirmText="Delete this message from every inbox?" className="x-btn a-btn-sm">Delete</ActButton>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="x-sub">No messages sent yet.</p>}
    </>
  );
}
