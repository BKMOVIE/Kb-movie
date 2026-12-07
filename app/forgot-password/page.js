import { getFirebaseWeb, getContact } from '@/lib/settings';
import ForgotForm from './ForgotForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Reset password - BK Movie' };

export default async function ForgotPassword() {
  const [fb, contact] = await Promise.all([getFirebaseWeb(), getContact()]);
  return <ForgotForm firebaseConfig={fb?.config || null} whatsapp={contact.whatsapp} />;
}
