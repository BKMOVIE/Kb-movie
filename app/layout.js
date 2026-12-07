import './globals.css';
import { Plus_Jakarta_Sans } from 'next/font/google';
import Header, { Logo } from '@/components/Header';
import Link from 'next/link';
import BottomNav from '@/components/BottomNav';
import PushSetup from '@/components/PushSetup';
import UploadProvider from '@/components/UploadManager';
import { IconWhatsApp, IconGooglePlay } from '@/components/Icons';
import { getUser } from '@/lib/auth';
import { unreadCount } from '@/lib/inbox';
import { getContact, getFirebaseWeb } from '@/lib/settings';
import { SITE_NAME, STUDIOS, prettyPhone } from '@/lib/config';

export const dynamic = 'force-dynamic';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], display: 'swap', variable: '--font-jakarta' });

export const metadata = {
  title: `${SITE_NAME} - Indian films dubbed in Hausa`,
  description: 'Watch Indian films and series dubbed in Hausa by Algaita, Sultan, Yusuf Zamani, Fikira, Mega and more.',
  applicationName: SITE_NAME,
  icons: {
    icon: [{ url: '/favicon.ico', sizes: '32x32 48x48' }, { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' }, { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'default' },
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#F2620F' };

// Applies the saved theme before first paint so there is no flash.
const themeScript = `try{var t=localStorage.getItem('bk-theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default async function RootLayout({ children }) {
  const [user, contact, fb] = await Promise.all([getUser(), getContact(), getFirebaseWeb()]);
  const unread = user ? await unreadCount(user).catch(() => 0) : 0;
  const wa = contact.whatsapp;
  return (
    <html lang="en" data-theme="light" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://vz-4b3c1b70-990.b-cdn.net" />
      </head>
      <body>
        <UploadProvider enabled={!!user?.is_admin}>
        <div className="x-app">
          <Header user={user} unread={unread} />
          {user && <PushSetup web={!!fb?.vapidKey} />}
          <main>{children}</main>
          <footer className="x-foot">
            <Logo footer />
            <p className="x-foot__tag">Your home for Hausa and Indian films</p>
            {contact.playStoreUrl && (
              <a className="x-play-badge" href={contact.playStoreUrl} target="_blank" rel="noopener">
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
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener">WhatsApp: {prettyPhone(wa)}</a>
              <br />&copy; {new Date().getFullYear()} {SITE_NAME}
            </p>
          </footer>
        </div>
        <BottomNav user={user} />
        <a className="x-wa" href={`https://wa.me/${wa}`} target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><IconWhatsApp /></a>
        </UploadProvider>
      </body>
    </html>
  );
}
