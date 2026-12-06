'use client';
import { useRouter } from 'next/navigation';

export default function DeleteButton({ id, title }) {
  const router = useRouter();
  async function remove() {
    if (!confirm(`Delete "${title}"? This also deletes its poster and video.`)) return;
    await fetch(`/api/admin/films?id=${id}`, { method: 'DELETE' });
    router.refresh();
  }
  return <button className="btn light" onClick={remove}>Delete</button>;
}
