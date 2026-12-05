import { formatDemoCredit, getDemoCreditByUrl } from '@/lib/demo-media';

/** Attribution caption for openly licensed demo photos. Renders nothing for any other image. Parent must be positioned. */
export default function DemoPhotoCredit({ src, className = '' }: { src?: string | null; className?: string }) {
  const credit = getDemoCreditByUrl(src);
  if (!credit) return null;
  return (
    <a
      href={credit.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`absolute bottom-1.5 right-1.5 z-10 max-w-[92%] truncate bg-black/65 px-1.5 py-0.5 text-[9px] leading-tight text-white hover:underline ${className}`}
      style={{ fontFamily: 'var(--font-sans)' }}
      data-demo-credit={credit.title}
    >
      {formatDemoCredit(credit)}
    </a>
  );
}
