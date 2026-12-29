// Ofertas dentro do app: tela de bloqueio, cards de upgrade e faixa de demonstração.
import React from 'react';
import { ArrowLeft, ArrowRight, Check, FileText, Gift, Lock, X } from 'lucide-react';
import type { Offer } from '../data/offers';
import { t } from '../i18n';

const iconeDe = (o: Offer) => (o.step === 'upsell' ? Gift : FileText);

interface LockedOfferProps {
  offer: Offer;
  onUnlock: (id: string) => void;
  onBack: () => void;
}

/** Tela de material ainda não liberado. */
export const LockedOffer: React.FC<LockedOfferProps> = ({ offer, onUnlock, onBack }) => {
  const Icon = iconeDe(offer);
  return (
    <div className="mx-auto max-w-[620px] py-2 sm:py-6">
      <div className="am-card am-pop overflow-hidden">
        <div className="relative px-6 pt-8 pb-6 sm:px-10 text-center bg-gradient-to-b from-[#EAF5FC] to-transparent">
          <span aria-hidden="true" className="absolute left-1/2 top-0 h-40 w-72 -translate-x-1/2 rounded-full bg-[#4A9BD4]/15 blur-3xl" />
          <span className="relative mx-auto block w-fit rounded-[14px] bg-white p-2 shadow-sm"><img src={offer.image} alt={offer.title} width={640} height={640} decoding="async" className="h-44 sm:h-52 w-auto object-contain" /></span>
          <span className="relative mt-4 mx-auto flex w-fit items-center gap-1.5 rounded-full border border-[#CFE6F4] bg-white px-3 py-1 text-[12px] font-semibold text-[#2F79B0]">
            <Icon className="h-3.5 w-3.5" strokeWidth={2} /> {t("Ainda não liberado", "Locked")}
          </span>
          <h1 className="relative mt-3 font-serif text-[26px] sm:text-[30px] font-bold leading-tight text-[#2F5468]">
            {offer.title} <span className="text-[#2F79B0]">({offer.short})</span>
          </h1>
          <p className="relative mt-2 text-[15px] leading-relaxed text-[#5C6C77]">{offer.description}</p>
        </div>

        <div className="px-6 pb-7 sm:px-10">
          <div className="rounded-[14px] border border-[#E2EBF1] bg-[#F7FBFD] p-4 sm:p-5">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#5C6C77]">{t("O que você vai desbloquear", "What you unlock")}</p>
            <ul className="mt-3 space-y-2.5">
              {offer.bullets.map((b, i) => (
                <li key={b} style={{ ['--i' as string]: i }} className="am-rise flex items-start gap-2.5 text-[14px] text-[#2F5468]">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F79B0] text-white">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2.5">
            <button type="button" onClick={() => onUnlock(offer.id)} className="am-btn-primary h-11 w-full sm:flex-[1.4] inline-flex items-center justify-center gap-2 rounded-[12px] text-[14px] font-semibold text-white cursor-pointer">
              {t("Liberar meu acesso agora", "Unlock full access")} <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-[#5C6C77] hover:text-[#2F79B0] cursor-pointer">
              <ArrowLeft className="h-3.5 w-3.5" /> {t("Voltar ao painel", "Back to dashboard")}
            </button>
            <span className="text-[12px] text-[#86949D]">{t("Acesso liberado na hora após o pagamento", "Instant access after payment")}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OfferCardProps {
  offer: Offer;
  owned: boolean;
  index?: number;
  onUnlock: (id: string) => void;
  onOpen: () => void;
}

/** Card compacto de upgrade (Home e Biblioteca). */
export const OfferCard: React.FC<OfferCardProps> = ({ offer, owned, index = 0, onUnlock, onOpen }) => {
  const Icon = iconeDe(offer);
  return (
    <article style={{ ['--i' as string]: index }} className="am-card am-hover am-rise group flex flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="-mx-1 -mt-1 mb-4 flex aspect-[4/3] items-center justify-center rounded-[12px] border border-[#E2EBF1] bg-white">
          <img src={offer.image} alt={offer.title} width={640} height={640} loading="lazy" decoding="async" className="h-full w-auto max-w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]" />
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="am-icon-tile h-11 w-11 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
            <Icon className="h-5 w-5" strokeWidth={1.8} />
          </span>
          {owned ? (
            <span className="rounded-full bg-[#E8F6EE] px-2.5 py-1 text-[11px] font-semibold text-[#1C7A47]">{t("Liberado", "Unlocked")}</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5FC] px-2.5 py-1 text-[11px] font-semibold text-[#2F79B0]">
              <Lock className="h-3 w-3" strokeWidth={2.2} /> {offer.step === 'upsell' ? t("Recomendado", "Recommended") : t("Extra", "Extra")}
            </span>
          )}
        </div>
        <h3 className="mt-4 font-serif text-[20px] font-semibold leading-snug text-[#2F5468]">{offer.title}</h3>
        <p className="mt-1 font-mono text-[12px] text-[#2F79B0]">{offer.short}</p>
        <p className="mt-2 text-[14px] leading-[1.6] text-[#5C6C77]">{offer.description}</p>
      </div>
      <div className="mt-6 flex gap-2">
        {owned ? (
          <button type="button" onClick={onOpen} className="am-btn-primary h-10 flex-1 inline-flex items-center justify-center gap-2 rounded-[10px] text-[14px] font-medium text-white cursor-pointer">
            <ArrowRight className="h-4 w-4" />
            {t('Abrir', 'Open')}
          </button>
        ) : (
          <>
            <button type="button" onClick={() => onUnlock(offer.id)} className="am-btn-primary h-10 flex-1 inline-flex items-center justify-center gap-1.5 rounded-[10px] text-[13px] font-semibold text-white cursor-pointer">
              {t("Liberar", "Unlock")} <ArrowRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </article>
  );
};

/** Pop-up de oferta (chamada sorteada). */
export const OfferPopup: React.FC<{ offer: Offer; variante: number; banner?: boolean; onUnlock: (id: string) => void; onClose: () => void }> = ({ offer, variante, banner, onUnlock, onClose }) => {
  const Icon = iconeDe(offer);
  const c = offer.popups[variante % offer.popups.length];
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={offer.title}>
      <button type="button" aria-label={t('Fechar', 'Close')} onClick={onClose} className="am-fade absolute inset-0 bg-[#2F5468]/45 cursor-default" />
      <div className="am-pop relative w-full max-w-[440px] rounded-[18px] bg-white shadow-2xl overflow-hidden">
        <button type="button" onClick={onClose} aria-label={t('Fechar', 'Close')} className={`absolute right-3 top-3 z-10 h-8 w-8 inline-flex items-center justify-center rounded-full cursor-pointer ${banner ? 'bg-white/90 text-[#2F5468] hover:bg-white' : 'text-[#5C6C77] hover:bg-[#EEF6FB]'}`}>
          <X className="h-4 w-4" />
        </button>
        {banner && (
          <button type="button" onClick={() => onUnlock(offer.id)} className="block w-full cursor-pointer" aria-label={c.botao}>
            <img src={`/img/email/banner-${offer.id}-v1.jpg`} alt={offer.title} width={1200} height={640} decoding="async" className="block w-full h-auto" />
          </button>
        )}
        <div className={`px-6 pb-6 ${banner ? 'pt-5' : 'pt-7 bg-gradient-to-b from-[#EAF5FC] to-white'}`}>
          {!banner && <span className="mx-auto block w-fit rounded-[12px] bg-white p-1.5 shadow-sm"><img src={offer.image} alt={offer.title} width={640} height={640} decoding="async" className="h-40 w-auto object-contain" /></span>}
          <p className={`${banner ? '' : 'mt-3 '}text-[12px] font-semibold uppercase tracking-[0.12em] text-[#2F79B0]`}>{offer.title} · {offer.short}</p>
          <h3 className="mt-1.5 font-serif text-[23px] font-bold leading-tight text-[#2F5468]">{c.titulo}</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5C6C77]">{c.texto}</p>
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" onClick={() => onUnlock(offer.id)} className="am-btn-primary h-11 inline-flex items-center justify-center gap-2 rounded-[12px] text-[14px] font-semibold text-white cursor-pointer">
              {c.botao} <ArrowRight className="h-4 w-4" />
            </button>
            <button type="button" onClick={onClose} className="h-9 text-[13px] font-medium text-[#5C6C77] hover:text-[#2F79B0] cursor-pointer">{t('Agora não', 'Not now')}</button>
          </div>
        </div>
      </div>
    </div>
  );
};
