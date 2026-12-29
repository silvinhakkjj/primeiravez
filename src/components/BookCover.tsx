import React, { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import type { Product } from '../types';
import { getCoverImage, getCoverTone } from '../utils/contentHelpers';

interface BookCoverProps {
  product: Product;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** Capa um pouco apagada (material ainda não liberado) */
  dimmed?: boolean;
}

const SIZES = {
  sm: 'w-[84px] h-[112px]',
  md: 'w-full h-[200px]',
  lg: 'w-full max-w-[240px] aspect-[3/4]',
};

export const BookCover: React.FC<BookCoverProps> = ({ product, size = 'md', className = '', dimmed = false }) => {
  const coverSrc = getCoverImage(product.id);
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => setImgFailed(false), [coverSrc]);
  const fade = dimmed ? 'opacity-70 saturate-[0.6]' : '';

  if (coverSrc && !imgFailed) {
    return (
      <div className={`relative ${SIZES[size]} shrink-0 flex items-center justify-center ${className}`}>
        <img
          src={coverSrc}
          alt={product.title}
          loading={size === 'sm' ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`am-cover-tilt h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(47,84,104,0.22)] ${fade}`}
        />
      </div>
    );
  }

  // Capa gerada (material ainda sem imagem)
  const small = size === 'sm';
  return (
    <div className={`relative ${SIZES[size]} shrink-0 flex items-center justify-center ${className}`}>
      <div
        style={{ backgroundColor: getCoverTone(product.id) }}
        className={`am-cover-tilt relative h-full ${small ? 'w-full' : 'aspect-[3/4]'} rounded-[6px] overflow-hidden text-white flex flex-col justify-between ${small ? 'p-2.5' : 'p-4'} shadow-[0_12px_22px_-12px_rgba(47,84,104,0.55)] ${fade}`}
      >
        <FileText className="w-4 h-4 opacity-80" strokeWidth={1.8} />
        <p className={`font-serif font-bold leading-tight ${small ? 'text-[11px] line-clamp-3' : 'text-[17px]'}`}>{product.title}</p>
      </div>
    </div>
  );
};
