import { validSignature, fulfillPayment } from '@/lib/paystack';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Paystack Dashboard > Settings > API Keys & Webhooks > Webhook URL:
//   https://YOUR-SITE/api/paystack/webhook
export async function POST(req) {
  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get('x-paystack-signature')))) {
    return new Response('Invalid signature', { status: 401 });
  }

  const event = JSON.parse(raw);
  if (event.event === 'charge.success' && event.data?.reference) {
    try {
      await fulfillPayment(event.data.reference);
    } catch (err) {
      console.error('Webhook fulfil error', err);
      return new Response('Retry', { status: 500 }); // Paystack will retry
    }
  }
  return new Response('OK', { status: 200 });
}
