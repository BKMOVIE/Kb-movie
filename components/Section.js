import Link from 'next/link';
import { IconChevron } from './Icons';

export default function SectionHead({ icon: Icon, title, more, moreLabel = 'See all' }) {
  return (
    <h2 className="x-h2">
      <span className="x-h2__t">{Icon && <Icon className="x-h2__i" />}{title}</span>
      {more && <Link href={more} prefetch={false}>{moreLabel}<IconChevron /></Link>}
    </h2>
  );
}
