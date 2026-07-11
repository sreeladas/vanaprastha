import { useEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from 'react';

interface RotatedImageProps {
  src: string;
  alt?: string;
  rotate?: number;
  fit?: 'cover' | 'contain';
  className?: string;
  imgClassName?: string;
  imgStyle?: CSSProperties;
  loading?: 'lazy' | 'eager';
  onError?: ImgHTMLAttributes<HTMLImageElement>['onError'];
}

function normalize(rotate?: number): number {
  return (((rotate ?? 0) % 360) + 360) % 360;
}

export default function RotatedImage({
  src,
  alt = '',
  rotate,
  fit = 'cover',
  className = '',
  imgClassName = '',
  imgStyle,
  loading,
  onError,
}: RotatedImageProps) {
  const deg = normalize(rotate);
  const swap = deg === 90 || deg === 270;
  const outerRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (!swap) return;
    const el = outerRef.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [swap]);

  const layerStyle: CSSProperties = swap
    ? {
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: box ? box.h : '100%',
        height: box ? box.w : '100%',
        transform: `translate(-50%, -50%) rotate(${deg}deg)`,
      }
    : {
        position: 'absolute',
        inset: 0,
        transform: deg === 180 ? 'rotate(180deg)' : undefined,
      };

  return (
    <div ref={outerRef} className={`relative overflow-hidden ${className}`}>
      <div style={layerStyle}>
        <img
          src={src}
          alt={alt}
          loading={loading}
          onError={onError}
          className={`w-full h-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${imgClassName}`}
          style={imgStyle}
        />
      </div>
    </div>
  );
}
