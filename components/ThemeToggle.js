'use client';
import { IconMoon, IconSun } from './Icons';

// Flips light/dark on <html data-theme> and remembers the choice in localStorage.
export default function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('bk-theme', next); } catch (e) { /* storage blocked */ }
  }
  return (
    <button type="button" className="x-icon" onClick={toggle} aria-label="Switch theme">
      <IconMoon className="x-moon" /><IconSun className="x-sun" />
    </button>
  );
}
