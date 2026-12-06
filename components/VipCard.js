'use client';
import { useState } from 'react';
import PayButton from './PayButton';
import { IconCrown, IconCheckCircle } from './Icons';

// plans: [{ key, label, price, per, days }]
export default function VipCard({ plans, activeUntil, id = 'vip' }) {
  const [plan, setPlan] = useState(plans.find((p) => p.key === 'monthly')?.key || plans[0]?.key);
  return (
    <section className="x-vip" id={id}>
      <span className="x-vippill"><IconCrown />BK Movie VIP</span>
      <h2>Every VIP film.<br />Zero ads.</h2>
      <p className="x-vip__lead">One membership, every film on BK Movie unlocked.</p>
      {activeUntil && <p className="x-note">Your VIP is active until {activeUntil}. Buying again adds more days.</p>}
      <ul>
        {['Stream every VIP film in HD', 'Every film and series unlocked', 'No ads', 'Pay by card, bank transfer or USSD'].map((t) => (
          <li key={t}><IconCheckCircle />{t}</li>
        ))}
      </ul>
      <div className="x-plans" role="radiogroup" aria-label="VIP plan">
        {plans.map((p) => (
          <button key={p.key} type="button" role="radio" aria-checked={plan === p.key} className={`x-plan${plan === p.key ? ' on' : ''}`} onClick={() => setPlan(p.key)}>
            <span className="x-plan__l">{p.label}</span>
            <b>{p.price}</b>
            <span className="x-plan__d">{p.days} days</span>
          </button>
        ))}
      </div>
      <PayButton kind="vip" plan={plan} className="x-btn x-btn--gold x-btn--block">
        <IconCrown width="18" height="18" /> Get {plans.find((p) => p.key === plan)?.label || 'VIP'}
      </PayButton>
    </section>
  );
}
