import Link from 'next/link';
import ThemeToggle from './ThemeToggle';
import { IconSearch, IconCrown, LogoMark } from './Icons';

export function Logo({ footer }) {
  return (
    <Link href="/" className={footer ? 'x-logo x-logo--foot' : 'x-logo'}>
      <LogoMark className="x-logo__mark" />
      <span>BK <em>Movie</em></span>
    </Link>
  );
}

export default function Header({ user }) {
  return (
    <header className="x-top">
      <Logo />
      <Link href="/movies?focus=1" className="x-icon" aria-label="Search"><IconSearch /></Link>
      <ThemeToggle />
      <Link href="/vip" className="x-crownbtn" aria-label="VIP"><IconCrown /></Link>
      {user ? (
        <Link href="/library" className="x-btn x-btn--accent">Account</Link>
      ) : (
        <Link href="/login" className="x-btn x-btn--accent">Log in</Link>
      )}
    </header>
  );
}
