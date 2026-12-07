import Link from 'next/link';
import ThemeToggle from './ThemeToggle';
import { IconSearch, IconCrown, IconBell, IconUser } from './Icons';

export function Logo({ footer }) {
  return (
    <Link href="/" className={footer ? 'x-logo x-logo--foot' : 'x-logo'} aria-label="BK Movie home">
      <img src="/logo-72.png" alt="" className="x-logo__icon" width="36" height="36" />
      <span className="x-logo__word"><b>BK</b><em>Movie</em></span>
    </Link>
  );
}

export default function Header({ user, unread = 0 }) {
  return (
    <header className="x-top">
      <Logo />
      <Link href="/movies?focus=1" className="x-icon" aria-label="Search" prefetch={false}><IconSearch /></Link>
      {user && (
        <Link href="/inbox" className="x-icon x-bell" aria-label={unread ? `Inbox, ${unread} new` : 'Inbox'} prefetch={false}>
          <IconBell />{unread > 0 && <span className="x-bell__n">{unread > 9 ? '9+' : unread}</span>}
        </Link>
      )}
      <ThemeToggle />
      <Link href="/vip" className="x-crownbtn" aria-label="VIP"><IconCrown /></Link>
      {user ? (
        <Link href="/profile" className="x-acctbtn" aria-label="Account" prefetch={false}><IconUser /></Link>
      ) : (
        <Link href="/login" className="x-btn x-btn--accent">Log in</Link>
      )}
    </header>
  );
}
