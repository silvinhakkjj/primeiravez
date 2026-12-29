import React from 'react';
import { X, BookOpen, Check } from 'lucide-react';
import type { Product } from '../types';
import { t } from '../i18n';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  ownedIds: string[];
  email?: string | null;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  onSignOut?: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  products,
  ownedIds,
  email,
  isAdmin,
  onOpenAdmin,
  onSignOut,
}) => {
  if (!isOpen) return null;

  // TODO: Replace guest session view with real authentication (email/password or SSO)
  // TODO: Fetch purchased product entitlements from database synced via Hotmart webhook
  const ownedProducts = products.filter((p) => ownedIds.includes(p.id));

  return (
    <div
      className="am-fade fixed inset-0 z-50 flex items-center justify-center bg-[#2F5468]/45 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-dialog-title"
      onClick={onClose}
    >
      <div
        className="am-card am-pop w-full max-w-[440px] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2EBF1]">
          <div>
            <h2
              id="account-dialog-title"
              className="font-serif text-[22px] font-semibold text-[#2F5468] leading-tight"
            >
              {t("Minha conta", "Member Account")}
            </h2>
            <p className="mt-1 text-[13px] text-[#5C6C77]">
              {email || t("Sessão de demonstração", "Guest preview session")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Fechar", "Close account modal")}
            className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] text-[#5C6C77] hover:bg-[#EEF6FB] hover:text-[#2F5468] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="py-5 space-y-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-[#5C6C77]">{t("Idioma", "Edition language")}</span>
            <span className="font-mono text-[#2F5468] font-medium">{t("Português (BR)", "English (EN)")}</span>
          </div>
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-[#5C6C77]">{t("Volumes liberados", "Unlocked volumes")}</span>
            <span className="font-mono tabular-nums text-[#2F5468] font-medium">
              {ownedProducts.length} of {products.length}
            </span>
          </div>

          <div className="pt-2 border-t border-[#E2EBF1] space-y-2">
            <p className="text-[12px] font-medium text-[#5C6C77]">{t("Sua estante", "Your session shelf")}</p>
            {ownedProducts.length === 0 ? (
              <p className="text-[13px] text-[#5C6C77]">{t("Nenhum volume liberado ainda.", "No volumes unlocked yet.")}</p>
            ) : (
              <ul className="space-y-2">
                {ownedProducts.map((product) => (
                  <li
                    key={product.id}
                    className="flex items-center gap-2.5 text-[13px] text-[#2F5468]"
                  >
                    <Check className="h-3.5 w-3.5 text-[#2F79B0] shrink-0" strokeWidth={2.2} />
                    <span className="truncate">{product.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {(isAdmin || onSignOut) && (
          <div className="pb-4 flex flex-wrap items-center gap-2">
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="px-3 py-1.5 rounded-[12px] bg-[#2F5468] hover:bg-[#244353] text-white text-[13px] font-medium cursor-pointer"
              >
                {t("Painel admin", "Admin panel")}
              </button>
            )}
            {onSignOut && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignOut();
                }}
                className="px-3 py-1.5 rounded-[12px] border border-[#D8E5EE] text-[13px] font-medium text-[#2F5468] hover:border-[#2F79B0] cursor-pointer"
              >
                {t("Sair", "Sign out")}
              </button>
            )}
          </div>
        )}

        <div className="pt-4 border-t border-[#E2EBF1] flex items-center justify-between gap-3">
          <span />
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[12px] am-btn-primary bg-[#2F79B0] text-white text-[13px] font-medium transition-colors cursor-pointer"
          >
            {t("Pronto", "Done")}
          </button>
        </div>
      </div>
    </div>
  );
};
