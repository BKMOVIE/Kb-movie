'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function BottomNav({ user }) {
  const path = usePathname();
  const items = [
    { href: '/', label: 'Home', ic: '🏠' },
    { href: '/movies', label: 'Movies', ic: '🎬' },
    { href: '/vip', label: 'VIP', ic: '👑' },
    { href: '/library', label: 'Library', ic: '📚' },
    user ? { href: '/library', label: 'Account', ic: '👤', key: 'acc' } : { href: '/login', label: 'Log in', ic: '👤' },
  ];
  return (
    <nav className="bottom-nav">
      {items.map((it) => (
        <Link key={it.key || it.href + it.label} href={it.href} className={path === it.href && !it.key ? 'active' : ''}>
          <span className="ic">{it.ic}</span>
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
