import './globals.css';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import { getUser } from '@/lib/auth';
import { SITE_NAME, WHATSAPP } from '@/lib/config';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: `${SITE_NAME} — Hausa and Indian films`,
  description: 'Watch Indian films dubbed in Hausa by Algaita, Sultan, Yusuf Zamani, Fikira, Mega and more.',
};

export default async function RootLayout({ children }) {
  const user = await getUser();
  return (
    <html lang="en">
      <body>
        <Header user={user} />
        <main className="wrap">{children}</main>
        <footer className="footer">
          <div className="wrap">
            <strong>{SITE_NAME}</strong> — Your home for Hausa and Indian films.
            <br />
            WhatsApp: <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener">0810 070 4760</a>
            <br />© {new Date().getFullYear()} {SITE_NAME}
          </div>
        </footer>
        <a className="whatsapp" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener" aria-label="WhatsApp">
          <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>
        </a>
        <BottomNav user={user} />
      </body>
    </html>
  );
}
