import React from 'react';
import type { AppRoute, KitContent } from '../types';
import { ProductCard } from '../components/ProductCard';
import { OfferCard } from '../components/Offers';
import { OFFERS } from '../data/offers';
import { t } from '../i18n';

interface LibraryViewProps {
  content: KitContent;
  ownedIds: string[];
  onNavigate: (route: AppRoute) => void;
  onUnlock: (productId: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({ content, ownedIds, onNavigate, onUnlock }) => {
  const { products } = content;
  const faltam = OFFERS.filter((o) => !ownedIds.includes(o.id));
  const liberados = OFFERS.filter((o) => ownedIds.includes(o.id));
  const cards = (lista: typeof OFFERS) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
      {lista.map((o, i) => (
        <OfferCard key={o.id} offer={o} index={i} owned={ownedIds.includes(o.id)} onUnlock={onUnlock} onOpen={() => onNavigate({ name: 'pdf', productId: o.id })} />
      ))}
    </div>
  );

  return (
    <div className="space-y-10">
      <div className="am-rise space-y-2">
        <h1 className="font-serif text-[34px] sm:text-[42px] font-bold leading-[1.1] text-[#2F5468]">{t('Materiais', 'Materials')}</h1>
        <p className="text-[15px] text-[#5C6C77] max-w-2xl">{t('Leia online ou baixe o PDF para imprimir. Use o mesmo material em casa e na escola.', 'Read online or download the PDF to print.')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {products.map((product, i) => (
          <ProductCard key={product.id} index={i} product={product} isOwned={ownedIds.includes(product.id)} onRead={(id) => onNavigate({ name: 'pdf', productId: id })} onUnlock={onUnlock} />
        ))}
      </div>

      {liberados.length > 0 && (
        <section>
          <h2 className="pb-5 font-serif text-[26px] sm:text-[30px] leading-tight font-bold text-[#2F5468]">{t('Seus extras', 'Your extras')}</h2>
          {cards(liberados)}
        </section>
      )}

      {faltam.length > 0 && (
        <section className="am-rise rounded-[8px] border border-[#CFE6F4] bg-[#EAF5FC] p-5 sm:p-7">
          <div className="pb-5">
            <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#2F79B0]">{t('Complete o seu kit', 'Complete your kit')}</span>
            <h2 className="mt-1 font-serif text-[24px] sm:text-[28px] leading-tight font-bold text-[#2F5468]">{t('Materiais extras', 'Extra materials')}</h2>
            <p className="mt-1 text-[14px] text-[#5C6C77]">{t('Ainda não estão na sua conta. Liberou, aparece aqui na hora.', 'Not yet on your account.')}</p>
          </div>
          {cards(faltam)}
        </section>
      )}
    </div>
  );
};
