import { useState } from 'react';
import type { ImgHTMLAttributes } from 'react';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> & {
  src?: string | null;
  alt: string;
  pendingLabel?: string;
};

export default function AircraftPhoto({ src, alt, pendingLabel = 'Photography pending', ...props }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div className="grid h-full min-h-16 place-items-center bg-[hsl(var(--navy))] px-4 text-center text-xs text-[hsl(var(--ivory))]">
        {pendingLabel}
      </div>
    );
  }

  return <img {...props} src={src} alt={alt} onError={() => setFailedSrc(src)} />;
}
