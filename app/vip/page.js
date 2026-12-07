import { getUser, isVip } from '@/lib/auth';
import VipCard from '@/components/VipCard';
import { vipPlanList, fmtDate } from '@/lib/vip';

export const dynamic = 'force-dynamic';

export default async function Vip() {
  const user = await getUser();
  return (
    <div className="x-view">
      <VipCard plans={await vipPlanList()} activeUntil={isVip(user) ? fmtDate(user.vip_until) : null} />
    </div>
  );
}
