import { getUser, isVip } from '@/lib/auth';
import PayButton from '@/components/PayButton';
import { VIP_PLANS, naira } from '@/lib/config';

export const dynamic = 'force-dynamic';

export default async function Vip() {
  const user = await getUser();
  const active = isVip(user);
  return (
    <section className="vip">
      <span className="badge gold">👑 BK Movie VIP</span>
      <h2>Every VIP film.<br />Zero ads.</h2>
      {active && (
        <p style={{ color: 'var(--gold)', fontWeight: 700 }}>
          Your VIP is active until {new Date(user.vip_until).toLocaleDateString('en-NG', { dateStyle: 'medium' })}. Buying again adds more days.
        </p>
      )}
      <ul>
        <li>Unlock every film on BK Movie</li>
        <li>Stream in HD, no ads</li>
        <li>Pay by card, bank transfer or USSD with Paystack</li>
      </ul>
      <div className="plans">
        {Object.entries(VIP_PLANS).map(([key, p]) => (
          <div className="plan" key={key}>
            <div>{p.label} · {p.days} days</div>
            <div className="price">{naira(p.price)}</div>
            <PayButton kind="vip" plan={key} className="btn gold block">Get VIP</PayButton>
          </div>
        ))}
      </div>
    </section>
  );
}
