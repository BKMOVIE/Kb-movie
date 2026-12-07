// Inline SVG icons (same drawings as the approved prototype). No emoji anywhere in the UI.
const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 2 };
export const IconSearch = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
export const IconMoon = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>;
export const IconSun = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
export const IconCrown = (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z" /></svg>;
export const IconHome = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinejoin="round" {...p}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>;
export const IconFilm = (p) => <svg viewBox="0 0 24 24" {...s} {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></svg>;
export const IconTv = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="m8 3 4 4 4-4" /></svg>;
export const IconBookmark = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinejoin="round" {...p}><path d="M6 3h12v18l-6-4-6 4z" /></svg>;
export const IconUser = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
export const IconPlay = (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M7 4v16l13-8z" /></svg>;
export const IconShare = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>;
export const IconCheck = (p) => <svg viewBox="0 0 24 24" {...s} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M5 12l5 5 9-10" /></svg>;
export const IconEye = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
export const IconEyeOff = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>;
export const IconLogout = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11" /></svg>;
export const IconWhatsApp = (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.5-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z" /></svg>;
export const IconSparkle = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinejoin="round" {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></svg>;
export const IconTrend = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></svg>;
export const IconNew = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
export const IconMic = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>;
export const IconInfo = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>;
export const IconPlayOutline = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinejoin="round" {...p}><path d="M7 4.5v15l12-7.5z" /></svg>;
export const IconChevron = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 6l6 6-6 6" /></svg>;
export const IconCheckCircle = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.6 2.5L16 9.5" /></svg>;
export const IconLock = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
export const IconTicket = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinejoin="round" {...p}><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" /><path d="M14 7v10" strokeDasharray="2 2" /></svg>;
export const IconHeart = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinejoin="round" {...p}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>;
export const IconLogin = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M10 17l5-5-5-5M15 12H4" /></svg>;
export const IconUserPlus = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><circle cx="10" cy="8" r="4" /><path d="M2 21a8 8 0 0 1 14.5-4.7M19 14v6M16 17h6" /></svg>;
export const IconGooglePlay = (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M5 3.5v17a.6.6 0 0 0 .9.5L20 12.5a.6.6 0 0 0 0-1L5.9 3a.6.6 0 0 0-.9.5z" /></svg>;
export function LogoMark(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.4" strokeLinejoin="round" {...p}>
      <defs><linearGradient id="bkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F26A1B" /><stop offset="1" stopColor="#F5A623" /></linearGradient></defs>
      <path d="M6 4.2v15.6L19 12z" stroke="url(#bkg)" />
    </svg>
  );
}
export const IconBell = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a2 2 0 0 0 3.4 0" /></svg>;
export const IconClose = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>;
export const IconDownload = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 4v11M7 10l5 5 5-5" /><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></svg>;
export const IconKey = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="8" cy="15" r="4" /><path d="M10.8 12.2L20 3M16 7l3 3M14 9l2 2" /></svg>;
export const IconShield = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinejoin="round" {...p}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg>;
export const IconGear = (p) => <svg viewBox="0 0 24 24" {...s} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;
