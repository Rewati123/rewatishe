import Link from 'next/link';
import { formatHeading, formatButtonText } from '@/lib/utils/case-converter';

export default function SectionHeader({ icon: Icon, title, iconColor, viewAllLink }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-2">
        <Icon className={`w-6 h-6 ${iconColor}`} />
        <h2 className="text-2xl font-bold text-gray-900">{formatHeading(title)}</h2>
      </div>
      {viewAllLink && (
        <Link href={viewAllLink} className="text-brand hover:text-brand-600 font-medium">
          {formatButtonText('View All')}
        </Link>
      )}
    </div>
  );
}