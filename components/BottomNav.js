'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconHome, IconFilm, IconTv, IconBookmark, IconUser } from './Icons';

export default function BottomNav({ user }) {
  const path = usePathname();
  const items = [
    { href: '/', label: 'Home', Icon: IconHome, on: path === '/' },
    { href: '/movies', label: 'Movies', Icon: IconFilm, on: path.startsWith('/movies') },
    { href: '/series', label: 'Series', Icon: IconTv, on: path.startsWith('/series') },
    { href: '/library', label: 'Library', Icon: IconBookmark, on: path.startsWith('/library') },
    user
      ? { href: '/profile', label: 'Account', Icon: IconUser, on: path.startsWith('/profile') || path.startsWith('/inbox'), key: 'acc' }
      : { href: '/login', label: 'Log in', Icon: IconUser, on: path.startsWith('/login') || path.startsWith('/register') || path.startsWith('/forgot') },
  ];
  return (
    <nav className="x-bnav" aria-label="Main">
      {items.map(({ href, label, Icon, on, key }) => (
        <Link key={key || href} href={href} className={on ? 'on' : ''}>
          <Icon />{label}
        </Link>
      ))}
    </nav>
  );
}
