import { useEffect, useRef, useState } from 'react';

export default function BrandMark() {
  const [imageReady, setImageReady] = useState(false);
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (image.current?.naturalWidth) setImageReady(true);
  }, []);

  return (
    <>
      {!imageReady && (
        <span
          className="block text-lg uppercase tracking-[0.18em] text-[hsl(var(--ivory))]"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Altivelor
        </span>
      )}
      <img
        ref={image}
        src="/airo-assets/images/logo/horizontal/dark"
        alt="Altivelor"
        className={`${imageReady ? 'block' : 'hidden'} h-auto max-h-8 w-auto max-w-[160px] object-contain`}
        onLoad={() => setImageReady(true)}
      />
    </>
  );
}
