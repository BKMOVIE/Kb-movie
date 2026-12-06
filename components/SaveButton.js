'use client';
import { useEffect, useState } from 'react';
import { IconHeart } from './Icons';

const KEY = 'bk-saved';
export const readSaved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').map(Number).filter(Boolean); } catch { return []; } };

// Saves the film to a list kept on this phone; the Library page shows it.
export default function SaveButton({ id }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => { setSaved(readSaved().includes(Number(id))); }, [id]);
  function toggle() {
    const list = readSaved().filter((x) => x !== Number(id));
    if (!saved) list.unshift(Number(id));
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200))); } catch { /* storage blocked */ }
    setSaved(!saved);
  }
  return (
    <button type="button" className={`x-act${saved ? ' on' : ''}`} onClick={toggle} aria-pressed={saved}>
      <IconHeart />{saved ? 'Saved' : 'Save'}
    </button>
  );
}
