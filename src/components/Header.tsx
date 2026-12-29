import React, { useLayoutEffect, useRef, useState } from 'react';
import { User } from 'lucide-react';
import type { AppRoute } from '../types';
import { Logo } from './Logo';
import { t } from '../i18n';

interface HeaderProps {
  brand: string;
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenAccount: () => void;
}

const NAV_ITEMS: Array<{ label: string; route: AppRoute; match: AppRoute['name'][] }> = [
  { label: t("Início", "Home"), route: { name: 'home' }, match: ['home'] },
  { label: t("Materiais", "Materials"), route: { name: 'library' }, match: ['library', 'pdf'] },
];

export const Header: React.FC<HeaderProps> = ({ brand, route, onNavigate, onOpenAccount }) => {
  const navRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
  const activeIndex = NAV_ITEMS.findIndex((item) => item.match.includes(route.name));

  // Pílula azul desliza até a aba ativa
  useLayoutEffect(() => {
    const measure = () => {
      const nav = navRef.current;
      const btn = nav?.querySelectorAll<HTMLButtonElement>('button[data-nav]')[activeIndex];
      if (!nav || !btn) return setIndicator(null);
      setIndicator({ left: btn.offsetLeft, width: btn.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeIndex]);

  return (
    <header className="am-header sticky top-0 z-30 w-full">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="group flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-[10px]"
          aria-label={`${brand} ${t('Início', 'Home')}`}
        >
          <Logo size={30} className="transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110" />
          <span className="font-serif text-[18px] sm:text-[19px] font-bold tracking-tight text-[#2F5468] whitespace-nowrap">
            {brand}
          </span>
        </button>

        <nav aria-label={t("Navegação principal", "Primary navigation")} className="hidden md:block">
          <div ref={navRef} className="relative flex items-center gap-1">
            {indicator && <span aria-hidden="true" className="am-nav-indicator" style={{ left: indicator.left, width: indicator.width }} />}
            {NAV_ITEMS.map((item, i) => {
              const isActive = i === activeIndex;
              return (
                <button
                  key={item.label}
                  data-nav
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative z-[1] h-9 px-4 rounded-full text-[14px] font-medium whitespace-nowrap transition-colors duration-300 cursor-pointer ${
                    isActive ? 'text-[#2F79B0]' : 'text-[#5C6C77] hover:text-[#2F5468]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={t("Conta", "Account")}
            className="am-btn-ghost h-9 w-9 inline-flex items-center justify-center rounded-full text-[#2F5468] cursor-pointer"
          >
            <User className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </header>
  );
};
