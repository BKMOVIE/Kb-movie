import Link from 'next/link';
export default function AuthTabs({ mode, next }) {
  const q = next && next !== '/' ? `?next=${encodeURIComponent(next)}` : '';
  return (
    <div className="x-tabs" role="tablist">
      <Link href={`/login${q}`} className={mode === 'login' ? 'on' : ''} role="tab" aria-selected={mode === 'login'}>Log in</Link>
      <Link href={`/register${q}`} className={mode === 'register' ? 'on' : ''} role="tab" aria-selected={mode === 'register'}>Sign up</Link>
    </div>
  );
}
