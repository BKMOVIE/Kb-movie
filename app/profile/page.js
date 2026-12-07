import Link from 'next/link';
import { redirect } from 'next/navigation';
import { sql } from '@/lib/db';
import { getUser, isVip } from '@/lib/auth';
import { fmtDate } from '@/lib/vip';
import { prettyPhone } from '@/lib/config';
import { IconCrown, IconLogout, IconBell, IconBookmark, IconGear, IconChevron } from '@/components/Icons';
import ProfileForms from './ProfileForms';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Profile - BK Movie' };

export default async function Profile() {
  const user = await getUser();
  if (!user) redirect('/login?next=/profile');
  const owned = await sql`SELECT COUNT(*)::int AS n FROM purchases WHERE user_id = ${user.id}`;
  const vip = isVip(user);
  return (
    <div className="x-view x-profile">
      <h1 className="x-h1">{user.full_name || 'Your account'}</h1>
      <p className="x-sub">{user.phone ? prettyPhone(user.phone) : user.email}</p>
      <div className={`x-vipline${vip ? ' on' : ''}`}>
        <IconCrown />
        <span>{vip ? `VIP active until ${fmtDate(user.vip_until)}` : 'No VIP yet'}</span>
        {!vip && <Link href="/vip" className="x-btn x-btn--gold">Get VIP</Link>}
      </div>
      <nav className="x-menu">
        <Link href="/library" prefetch={false}><IconBookmark /><span>My films ({owned[0].n})</span><IconChevron /></Link>
        <Link href="/inbox" prefetch={false}><IconBell /><span>Inbox</span><IconChevron /></Link>
        {user.is_admin && <Link href="/admin" prefetch={false}><IconGear /><span>Admin panel</span><IconChevron /></Link>}
      </nav>
      {!user.has_pin && <p className="x-note-line">Set a recovery PIN below so you can reset your password yourself if you forget it.</p>}
      <ProfileForms name={user.full_name || ''} email={user.email || ''} hasPin={user.has_pin} />
      <form action="/api/auth/logout" method="post" className="x-logout"><button className="x-btn x-btn--block"><IconLogout width="18" height="18" /> Log out</button></form>
    </div>
  );
}
