/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import contentJson from './data/content.json';
import type { AppRoute, KitContent } from './types';
import { Header } from './components/Header';
import { MobileTabBar } from './components/MobileTabBar';
import { Footer } from './components/Footer';
import { AccountModal } from './components/AccountModal';
import { LockedOffer, OfferPopup } from './components/Offers';
import { OFFERS, ORDEM_OFERTAS, getOffer } from './data/offers';
const PdfReaderView = lazy(() => import('./views/PdfReaderView'));
import { HomeView } from './views/HomeView';
import { LibraryView } from './views/LibraryView';
import { LoginView } from './views/LoginView';
import { AdminView } from './views/AdminView';
import { useAcesso } from './lib/useAcesso';
import { baixarPdf, linkCompra, sair } from './lib/acesso';
import { registrarDownloadReal } from './utils/download';
import { t } from './i18n';

const content = contentJson as KitContent;

function parseRouteFromHash(): AppRoute {
  const hash = window.location.hash.replace(/^#/, '');
  const [path, query] = hash.split('?');
  void query;

  if (path === '/library') return { name: 'library' };
  if (path.startsWith('/pdf/')) {
    const [id, pg] = path.slice(5).split('/');
    return { name: 'pdf', productId: decodeURIComponent(id), page: pg ? Number(pg) || undefined : undefined };
  }
  if (path === '/admin') return { name: 'admin' };
  if (path === '/nova-senha') return { name: 'nova-senha' };
  return { name: 'home' };
}

function routeToHash(route: AppRoute): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'library':
      return '#/library';
    case 'pdf':
      return `#/pdf/${encodeURIComponent(route.productId)}${route.page ? `/${route.page}` : ''}`;
    case 'admin':
      return '#/admin';
    case 'nova-senha':
      return '#/nova-senha';
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());
  // Login + produtos liberados (entitlements gravados pelo webhook da Hotmart)
  const { acesso, carregando, recarregar, recuperandoSenha, setRecuperandoSenha } = useAcesso();
  const ownedIds = acesso?.ownedIds ?? [];
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    registrarDownloadReal(acesso && !acesso.demo ? baixarPdf : null);
  }, [acesso]);

  const toast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const nextHash = routeToHash(nextRoute);
    if (window.location.hash !== nextHash) window.location.hash = nextHash;
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Comprar dentro do app: abre o checkout Hotmart com o e-mail preenchido.
  // Quando a compra aprova, o webhook libera e o app recarrega ao voltar para a aba.
  const rotaAtual = useRef(route);
  rotaAtual.current = route;
  const handleUnlock = useCallback(
    (productId: string, origem?: string) => {
      if (!acesso) return;
      const r = rotaAtual.current;
      const ponto = origem || r.name;
      const url = linkCompra(acesso, productId, ponto);
      if (url) window.open(url, '_blank', 'noopener');
      else toast(t("Checkout ainda não disponível. Tente de novo em breve.", "Checkout not available yet. Please try again soon."));
    },
    [acesso, toast]
  );

  // Pop-ups de oferta: aparecem só nas telas de navegação (nunca no meio da leitura ou do treino),
  // trocam de oferta e de chamada a cada vez e param sozinhos quando tudo foi comprado.
  const [popup, setPopup] = useState<{ id: string; variante: number; banner?: boolean } | null>(null);
  // Só entram nos pop-ups as ofertas que já têm checkout cadastrado (sem link, o botão não teria para onde ir)
  const ofertasEmAberto = acesso ? OFFERS.filter((o) => !ownedIds.includes(o.id) && linkCompra(acesso, o.id)).map((o) => o.id).join(',') : '';
  useEffect(() => {
    if (!acesso?.logado || acesso.isAdmin || !ofertasEmAberto) {
      setPopup(null);
      return;
    }
    const PRIMEIRO = 45_000; // 45s depois de abrir o app
    const INTERVALO = 4 * 60_000; // no máximo um a cada 4 minutos
    const inicio = Date.now();
    const timer = window.setInterval(() => {
      const r = rotaAtual.current;
      if (!['home', 'library'].includes(r.name) || document.hidden) return;
      let est = { ultimo: 0, n: 0 };
      try { est = { ...est, ...JSON.parse(localStorage.getItem('am-popup') || '{}') }; } catch { /* sem storage */ }
      if (Date.now() - inicio < PRIMEIRO || Date.now() - est.ultimo < INTERVALO) return;
      const lista = ofertasEmAberto.split(',');
      setPopup((atual) => atual || { id: lista[est.n % lista.length], variante: Math.floor(est.n / lista.length) });
      try { localStorage.setItem('am-popup', JSON.stringify({ ultimo: Date.now(), n: est.n + 1 })); } catch { /* sem storage */ }
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [acesso?.logado, acesso?.isAdmin, ofertasEmAberto]);

  // Pop-up diário: uma vez por dia, logo que a pessoa entra, com banner. Rodízio começando pelo upsell;
  // o que ela já comprou sai da fila, e quando tem tudo, para.
  useEffect(() => {
    if (!acesso?.logado || acesso.isAdmin || !ofertasEmAberto) return;
    const lista = ORDEM_OFERTAS.filter((id) => ofertasEmAberto.split(',').includes(id));
    if (!lista.length) return;
    const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const chave = 'am-popup-diario:' + (acesso.email || '');
    let est = { dia: '', n: 0 };
    try { est = { ...est, ...JSON.parse(localStorage.getItem(chave) || '{}') }; } catch { /* sem storage */ }
    if (est.dia === hoje) return;
    const timer = window.setTimeout(() => {
      const r = rotaAtual.current;
      if (r.name === 'pdf') return;
      setPopup({ id: lista[est.n % lista.length], variante: Math.floor(est.n / lista.length), banner: true });
      try {
        localStorage.setItem(chave, JSON.stringify({ dia: hoje, n: est.n + 1 }));
        const p = JSON.parse(localStorage.getItem('am-popup') || '{}');
        localStorage.setItem('am-popup', JSON.stringify({ ...p, ultimo: Date.now() })); // segura o pop-up de tempo
      } catch { /* sem storage */ }
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [acesso?.logado, acesso?.isAdmin, acesso?.email, ofertasEmAberto]);
  const ofertaPopup = popup && !ownedIds.includes(popup.id) ? getOffer(popup.id) : undefined;

  const handleDownloadPdf = useCallback(
    (productId: string) => {
      if (!acesso || acesso.demo) return toast(t("Os downloads ficam disponíveis depois de entrar.", "Downloads are available after sign in."));
      baixarPdf(productId).catch((err) => toast(err instanceof Error ? err.message : t("Falha no download", "Download failed")));
    },
    [acesso, toast]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setIsAccountOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);


  if (carregando) {
    return (
      <div className="am-canvas min-h-screen flex flex-col items-center justify-center gap-4 text-[14px] text-[#5C6C77]">
        <img src="/brand/pvs-symbol-160.webp" width={56} height={56} alt="" className="am-float" />
        <span className="am-fade">{t("Carregando o seu kit...", "Loading your kit...")}</span>
      </div>
    );
  }

  if (recuperandoSenha || route.name === 'nova-senha') {
    return (
      <LoginView
        brand={content.brand}
        modoInicial="nova-senha"
        onPronto={() => {
          setRecuperandoSenha(false);
          navigate({ name: 'home' });
          recarregar();
        }}
      />
    );
  }

  if (!acesso?.logado) {
    return <LoginView brand={content.brand} onPronto={recarregar} />;
  }

  const pageKey = route.name === 'pdf' ? `pdf-${route.productId}` : route.name;

  return (
    <div className="am-canvas min-h-screen flex flex-col text-[#2F5468]">
      <Header brand={content.brand} route={route} onNavigate={navigate} onOpenAccount={() => setIsAccountOpen(true)} />

      <main className="flex-1 mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-9 pb-8 md:pb-12">
        <div key={pageKey} className="am-page">
          {route.name === 'home' && (
            <HomeView content={content} ownedIds={ownedIds} onNavigate={navigate} onUnlock={handleUnlock} />
          )}

          {route.name === 'library' && (
            <LibraryView content={content} ownedIds={ownedIds} onNavigate={navigate} onUnlock={handleUnlock} />
          )}

          {route.name === 'admin' &&
            (acesso.isAdmin ? <AdminView meuEmail={acesso.email || ''} /> : <p className="text-[14px] text-[#5C6C77]">{t("Somente para admins.", "Admins only.")}</p>)}

          {route.name === 'pdf' &&
            (ownedIds.includes(route.productId) || acesso.isAdmin ? (
              <Suspense fallback={<p className="py-20 text-center text-[14px] text-[#5C6C77]">{t('Abrindo o leitor...', 'Opening the reader...')}</p>}>
                <PdfReaderView
                  key={`${route.productId}-${route.page || ''}`}
                  productId={route.productId}
                  initialPage={route.page}
                  title={content.products.find((p) => p.id === route.productId)?.title || getOffer(route.productId)?.title || ''}
                  onBack={() => navigate({ name: 'library' })}
                  onDownload={() => handleDownloadPdf(route.productId)}
                />
              </Suspense>
            ) : getOffer(route.productId) ? (
              <LockedOffer offer={getOffer(route.productId)!} onUnlock={handleUnlock} onBack={() => navigate({ name: 'home' })} />
            ) : (
              <div className="am-card am-pop mx-auto max-w-[520px] p-7 text-center space-y-4">
                <p className="text-[15px] text-[#2F5468]">{t('Este material ainda não está liberado na sua conta.', 'This content is not unlocked on your account yet.')}</p>
                <button type="button" onClick={() => navigate({ name: 'home' })} className="am-btn-primary px-5 h-10 rounded-[10px] text-white text-[14px] font-medium cursor-pointer">
                  {t('Voltar ao início', 'Back home')}
                </button>
              </div>
            ))}
        </div>
      </main>

      <div className="pb-[62px] md:pb-0">
        <Footer brand={content.brand} tagline={content.tagline} onNavigate={navigate} />
      </div>

      <MobileTabBar route={route} onNavigate={navigate} />

      {ofertaPopup && popup && (
        <OfferPopup
          offer={ofertaPopup}
          variante={popup.variante}
          banner={popup.banner}
          onClose={() => setPopup(null)}
          onUnlock={(id) => {
            setPopup(null);
            handleUnlock(id, popup.banner ? 'popup-diario' : 'popup');
          }}
        />
      )}

      <AccountModal
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        products={content.products}
        ownedIds={ownedIds}
        email={acesso.demo ? null : acesso.email}
        isAdmin={acesso.isAdmin}
        onOpenAdmin={() => navigate({ name: 'admin' })}
        onSignOut={acesso.demo ? undefined : () => sair().then(recarregar)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="am-pop fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-50 rounded-[12px] bg-[#2F5468] text-white px-4 py-3 text-[13px] font-medium shadow-[0_16px_40px_-16px_rgba(47,84,104,0.8)]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
