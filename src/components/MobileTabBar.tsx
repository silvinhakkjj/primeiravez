import React from 'react';
import { Home, BookOpen } from 'lucide-react';
import type { AppRoute } from '../types';
import { t } from '../i18n';

interface MobileTabBarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const MOBILE_TABS: Array<{
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  route: AppRoute;
  match: AppRoute['name'][];
}> = [
  { label: t("Início", "Home"), icon: Home, route: { name: 'home' }, match: ['home'] },
  { label: t("Materiais", "Materials"), icon: BookOpen, route: { name: 'library' }, match: ['library', 'pdf'] },
];

export const MobileTabBar: React.FC<MobileTabBarProps> = ({ route, onNavigate }) => {
  return (
    <nav
      aria-label={t("Navegação", "Mobile navigation")}
      className="am-tabbar md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe"
    >
      <div className="grid grid-cols-2 h-[62px] items-stretch">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.match.includes(route.name);
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => onNavigate(tab.route)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors duration-300 cursor-pointer ${
                isActive ? 'text-[#2F79B0]' : 'text-[#5C6C77]'
              }`}
            >
              <span
                className={`am-tab-dot inline-flex h-8 w-12 items-center justify-center rounded-full ${
                  isActive ? 'bg-[#E3F1FA] scale-100' : 'bg-transparent scale-90'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.1 : 1.7} />
              </span>
              <span className={`text-[10px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
