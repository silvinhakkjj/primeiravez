import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppRoute, KitContent } from '../types';
import { BookCover } from '../components/BookCover';
import { ProductCard } from '../components/ProductCard';
import { OfferCard } from '../components/Offers';
import { OFFERS } from '../data/offers';
import { t } from '../i18n';

interface HomeViewProps {
  content: KitContent;
  ownedIds: string[];
  onNavigate: (route: AppRoute) => void;
  onUnlock: (productId: string) => void;
}

const SectionTitle: React.FC<{ title: string; hint?: string; action?: React.ReactNode }> = ({ title, hint, action }) => (
  <div className="flex items-end justify-between gap-4 pb-5">
    <div>
      <h2 className="font-serif text-[26px] sm:text-[30px] leading-tight font-bold text-[#2F5468]">{title}</h2>
      {hint && <p className="mt-1 text-[14px] text-[#5C6C77]">{hint}</p>}
    </div>
    {action}
  </div>
);

export const HomeView: React.FC<HomeViewProps> = ({ content, ownedIds, onNavigate, onUnlock }) => {
  const { products } = content;
  const flagship = products.find((p) => p.flagship) || products[0];
  const flagshipOwned = ownedIds.includes(flagship.id);
  const faltam = OFFERS.filter((o) => !ownedIds.includes(o.id));
  const extrasLiberados = OFFERS.filter((o) => ownedIds.includes(o.id));

  return (
    <div className="space-y-12 sm:space-y-14">
      {/* Abrir o kit */}
      <section className="am-hero am-rise px-6 py-7 sm:px-10 sm:py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-7">
          <div className="flex items-center gap-5 sm:gap-7 min-w-0">
            <div className="am-float">
              <BookCover product={flagship} size="sm" className="!w-[96px] !h-[128px] sm:!w-[112px] sm:!h-[150px]" />
            </div>
            <div className="min-w-0 space-y-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold text-[#DDEFF9] ring-1 ring-white/15">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFDA80] animate-pulse" /> {t('Seu kit está liberado', 'Your kit is unlocked')}
              </span>
              <h1 className="font-serif text-[28px] sm:text-[38px] leading-[1.08] font-bold text-white max-w-xl">{flagship.title}</h1>
              <p className="text-[14px] text-[#C4DDEA] max-w-md">{content.tagline}. {t('Abra, imprima e comece hoje.', 'Open, print and start today.')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => (flagshipOwned ? onNavigate({ name: 'pdf', productId: flagship.id }) : onUnlock(flagship.id))}
            className="group/btn w-full sm:w-auto h-12 px-6 inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#FFDA80] text-[#2F5468] text-[15px] font-bold border-b-4 border-[#E9B84E] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            <span>{flagshipOwned ? t('Abrir o kit', 'Open the kit') : t('Liberar o kit', 'Unlock the kit')}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" strokeWidth={2.2} />
          </button>
        </div>
      </section>

      {/* Como usar */}
      <section>
        <SectionTitle title={t('Como usar', 'How to use')} hint={t('Do download à parede do banheiro', 'From download to the bathroom wall')} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {content.comoUsar.map((p, i) => (
            <div key={p.titulo} style={{ ['--i' as string]: i + 1 }} className="am-card am-rise p-4 sm:p-5">
              <p className="font-serif text-[26px] font-bold leading-none text-[#E8806A]">{String(i + 1).padStart(2, '0')}</p>
              <p className="mt-2 font-serif text-[17px] font-bold text-[#2F5468] leading-tight">{p.titulo}</p>
              <p className="mt-1 text-[13px] leading-snug text-[#5C6C77]">{p.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Materiais */}
      <section>
        <SectionTitle
          title={t('Seus materiais', 'Your materials')}
          hint={t('O kit e os 3 bônus inclusos', 'The kit and the 3 included bonuses')}
          action={
            <button type="button" onClick={() => onNavigate({ name: 'library' })} className="group inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#2F79B0] cursor-pointer whitespace-nowrap">
              <span>{t('Ver todos', 'View all')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.8} />
            </button>
          }
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product, i) => (
            <ProductCard
              key={product.id}
              index={i}
              product={product}
              isOwned={ownedIds.includes(product.id)}
              onRead={(id) => onNavigate({ name: 'pdf', productId: id })}
              onUnlock={onUnlock}
            />
          ))}
        </div>
      </section>

      {/* Extras */}
      {(faltam.length > 0 || extrasLiberados.length > 0) && (
        <section>
          <SectionTitle
            title={faltam.length ? t('Complete o seu kit', 'Complete your kit') : t('Seus extras', 'Your extras')}
            hint={faltam.length ? t('Materiais extras que ainda não estão na sua conta', 'Extra materials not yet on your account') : undefined}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...faltam, ...extrasLiberados].map((o, i) => (
              <OfferCard key={o.id} offer={o} index={i} owned={ownedIds.includes(o.id)} onUnlock={onUnlock} onOpen={() => onNavigate({ name: 'pdf', productId: o.id })} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
