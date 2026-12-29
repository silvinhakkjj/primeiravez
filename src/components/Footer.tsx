import React from 'react';
import type { AppRoute } from '../types';
import { t } from '../i18n';

interface FooterProps {
  brand: string;
  tagline: string;
  onNavigate: (route: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ brand, tagline, onNavigate }) => {
  return (
    <footer className="mt-20 border-t border-[#E2EBF1] bg-white/70 backdrop-blur">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#5C6C77]">
          <span className="font-serif font-semibold text-[#2F5468]">{brand}</span>
          <span aria-hidden="true">·</span>
          <span>{tagline}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'library' })}
            className="text-[#5C6C77] hover:text-[#2F5468] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t("Materiais", "Materials")}
          </button>
        </div>
      </div>
    </footer>
  );
};
