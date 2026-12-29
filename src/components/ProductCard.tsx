import React from 'react';
import { BookOpen, Download, Lock, Sparkles } from 'lucide-react';
import type { Product } from '../types';
import { BookCover } from './BookCover';
import { baixarProduto } from '../utils/download';
import { t } from '../i18n';

interface ProductCardProps {
  product: Product;
  isOwned: boolean;
  onRead: (productId: string) => void;
  onUnlock?: (productId: string) => void;
  index?: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, isOwned, onRead, onUnlock, index = 0 }) => {

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    baixarProduto(product.id);
  };

  return (
    <article
      style={{ ['--i' as string]: index }}
      className="am-card am-hover am-rise group flex flex-col justify-between p-4 sm:p-5"
    >
      <div>
        <button
          type="button"
          onClick={() => (isOwned ? onRead(product.id) : onUnlock?.(product.id))}
          className="relative block w-full cursor-pointer rounded-[12px] bg-gradient-to-b from-[#F2F9FD] to-[#E6F2FA] px-4 py-5 overflow-hidden"
        >
          <span aria-hidden="true" className="absolute -left-10 -bottom-12 h-36 w-36 rounded-full bg-[#4A9BD4]/10 blur-2xl transition-transform duration-700 group-hover:translate-x-6" />
          <BookCover product={product} size="md" dimmed={!isOwned} />
          {!isOwned && (
            <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#2F79B0] shadow-sm">
              <Lock className="h-3 w-3" strokeWidth={2.2} /> {t("Bloqueado", "Locked")}
            </span>
          )}
          {product.flagship && isOwned && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#2F79B0] px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
              <Sparkles className="h-3 w-3" strokeWidth={2.2} /> {t("Kit principal", "Main kit")}
            </span>
          )}
        </button>


        <button type="button" onClick={() => (isOwned ? onRead(product.id) : onUnlock?.(product.id))} className="mt-4 block w-full text-left cursor-pointer">
          {product.kind === 'bonus' && <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#E8806A]">{t('Bônus incluso', 'Included bonus')}</span>}
          <h3 className="font-serif text-[19px] leading-[1.2] font-bold text-[#2F5468] transition-colors duration-300 group-hover:text-[#2F79B0]">
            {product.title}
          </h3>
          <p className="mt-1 text-[13px] leading-snug text-[#5C6C77]">{product.subtitle}</p>
        </button>
      </div>

      <div className="mt-5 flex items-center gap-2.5">
        {isOwned ? (
          <>
            <button
              type="button"
              onClick={() => onRead(product.id)}
              className="am-btn-primary flex-1 h-10 inline-flex items-center justify-center gap-2 rounded-[10px] text-white text-[14px] font-medium px-4 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>{t("Abrir", "Open")}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              aria-label={`${t("Abrir PDF em nova guia", "Open PDF in new tab")} ${product.title}`}
              title={t("Abrir PDF em nova guia", "Open PDF in new tab")}
              className="am-btn-ghost h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-[10px] text-[#2F5468] cursor-pointer"
            >
              <Download className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onUnlock?.(product.id)}
            className="am-btn-primary flex-1 h-10 inline-flex items-center justify-center gap-2 rounded-[10px] text-white text-[14px] font-medium px-4 cursor-pointer whitespace-nowrap"
          >
            <Lock className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span>{t("Liberar", "Unlock")}</span>
          </button>
        )}
      </div>
    </article>
  );
};
