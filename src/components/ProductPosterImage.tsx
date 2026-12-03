import React, { useEffect, useRef, useState } from 'react';
import { CatalogProduct, MatEndShape } from '../data/catalog';
import { studioThumbnailQueue } from '../three/studioEngine';

interface ProductPosterImageProps {
  product: CatalogProduct;
  colorHex: string;
  endShape?: MatEndShape;
  alt?: string;
  className?: string;
  instant?: boolean;
}

export const ProductPosterImage: React.FC<ProductPosterImageProps> = ({
  product,
  colorHex,
  endShape = 'rect',
  alt,
  className = '',
  instant = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string>(
    () => studioThumbnailQueue.getCached(product.id, colorHex, endShape) || ''
  );
  const [isVisible, setIsVisible] = useState(instant);

  useEffect(() => {
    const cached = studioThumbnailQueue.getCached(product.id, colorHex, endShape);
    if (cached) {
      setSrc(cached);
      return;
    }
    if (instant) {
      setIsVisible(true);
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '280px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product.id, colorHex, endShape, instant]);

  useEffect(() => {
    if (!isVisible) return;
    let active = true;
    const cached = studioThumbnailQueue.getCached(product.id, colorHex, endShape);
    if (cached) {
      setSrc(cached);
      return;
    }
    studioThumbnailQueue.enqueue(product, colorHex, endShape).then((url) => {
      if (active && url) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [isVisible, product, colorHex, endShape]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#FAF9F7] flex items-center justify-center ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={alt || product.altText}
          width={960}
          height={720}
          loading={instant ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain transition-opacity duration-200"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center select-none bg-[#FAF9F7]">
          <div
            className={`w-12 h-8 border border-[#1C1917]/12 mb-2 shadow-2xs ${
              endShape === 'oval' ? 'rounded-full' : 'rounded-md'
            }`}
            style={{ backgroundColor: colorHex }}
          />
          <span className="text-[11px] text-[#57534E] font-medium tracking-wide">
            {product.name}
          </span>
        </div>
      )}
    </div>
  );
};
