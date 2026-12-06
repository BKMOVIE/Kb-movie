import './globals.css';
import Header, { Logo } from '@/components/Header';
import Link from 'next/link';
import BottomNav from '@/components/BottomNav';
import { IconWhatsApp, IconGooglePlay } from '@/components/Icons';
import { getUser } from '@/lib/auth';
import { SITE_NAME, WHATSAPP, STUDIOS, PLAY_STORE_URL } from '@/lib/config';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: `${SITE_NAME} - Indian films dubbed in Hausa`,
  description: 'Watch Indian films and series dubbed in Hausa by Algaita, Sultan, Yusuf Zamani, Fikira, Mega and more.',
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#F26A1B' };

// Applies the saved theme before first paint so there is no flash.
const themeScript = `try{var t=localStorage.getItem('bk-theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default async function RootLayout({ children }) {
  const user = await getUser();
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400&display=swap" />
        <link rel="preconnect" href="https://vz-4b3c1b70-990.b-cdn.net" />
      </head>
      <body>
        <div className="x-app">
          <Header user={user} />
          <main>{children}</main>
          <footer className="x-foot">
            <Logo footer />
            <p className="x-foot__tag">Your home for Hausa and Indian films</p>
            {PLAY_STORE_URL && (
              <a className="x-play-badge" href={PLAY_STORE_URL} target="_blank" rel="noopener">
                <IconGooglePlay /><span><small>GET IT ON</small>Google Play</span>
              </a>
            )}
            <div className="x-foot__cols">
              <div>
                <h4>Watch</h4>
                <Link href="/movies">Movies</Link>
                <Link href="/series">Series</Link>
                <Link href="/vip">VIP</Link>
                <Link href="/library">Library</Link>
              </div>
              <div>
                <h4>Studios</h4>
                {STUDIOS.map((s) => <Link key={s} href={`/movies?studio=${encodeURIComponent(s)}`} prefetch={false}>{s}</Link>)}
              </div>
            </div>
            <p className="x-foot__copy">
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener">WhatsApp: 0810 070 4760</a>
              <br />&copy; {new Date().getFullYear()} {SITE_NAME}
            </p>
          </footer>
        </div>
        <BottomNav user={user} />
        <a className="x-wa" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><IconWhatsApp /></a>
      </body>
    </html>
  );
}
