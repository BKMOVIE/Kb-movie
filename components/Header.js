import Link from 'next/link';
import { isVip } from '@/lib/auth';

export function Logo() {
  return (
    <Link href="/" className="logo">
      <svg viewBox="0 0 24 24" fill="none" stroke="#f26a1b" strokeWidth="2.6" strokeLinejoin="round">
        <path d="M6 4l14 8-14 8z" />
      </svg>
      BK <span>Movie</span>
    </Link>
  );
}

export default function Header({ user }) {
  return (
    <header className="header">
      <div className="wrap">
        <Logo />
        <div className="spacer" />
        <Link href="/movies" className="icon-btn" aria-label="Search">🔍</Link>
        <Link href="/vip" className="icon-btn crown" aria-label="VIP">👑</Link>
        {user ? (
          <>
            {user.is_admin && <Link href="/admin" className="btn light">Admin</Link>}
            <form action="/api/auth/logout" method="post">
              <button className="btn">{isVip(user) ? 'VIP · ' : ''}Log out</button>
            </form>
          </>
        ) : (
          <Link href="/login" className="btn">Log in</Link>
        )}
      </div>
    </header>
  );
}
