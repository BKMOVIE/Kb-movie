'use client';
import { useRouter } from 'next/navigation';
import { api } from '../ui';

export default function DeleteFilm({ id, title, after }) {
  const router = useRouter();
  async function remove() {
    if (!confirm(`Delete "${title}" from the site? People who bought it lose it. (Tip: Hide keeps it for buyers' records.)`)) return;
    const alsoVideo = confirm('Also delete the video file from Bunny Stream? Press Cancel to keep the video.');
    try { await api(`/api/admin/films?id=${id}${alsoVideo ? '&video=1' : ''}`, 'DELETE'); after ? router.push(after) : router.refresh(); }
    catch (e) { alert(e.message); }
  }
  return <button type="button" className="x-btn a-btn-sm a-danger" onClick={remove}>Delete</button>;
}
