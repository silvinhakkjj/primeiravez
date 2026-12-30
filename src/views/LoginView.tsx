// Tela funcional de login. O visual pode ser refeito no AI Studio, mantendo as chamadas de src/lib/acesso.ts.
import React, { useState } from 'react';
import { Logo } from '../components/Logo';
import { definirNovaSenha, entrar, esqueciSenha, primeiroAcesso } from '../lib/acesso';
import { t } from '../i18n';

type Modo = 'entrar' | 'primeiro' | 'esqueci' | 'nova-senha';

interface Props {
  brand: string;
  modoInicial?: Modo;
  onPronto?: () => void;
}

const input =
  'w-full h-11 rounded-[12px] border border-[#D8E5EE] bg-white px-3 text-[15px] text-[#2F5468] outline-none transition-all duration-200 focus:border-[#4A9BD4] focus:ring-4 focus:ring-[#4A9BD4]/15';
const botao =
  'am-btn-primary w-full h-11 rounded-[12px] bg-[#2F79B0] text-white text-[15px] font-medium transition-colors cursor-pointer disabled:opacity-60';
const link = 'text-[13px] font-medium text-[#2F79B0] hover:underline cursor-pointer';

export const LoginView: React.FC<Props> = ({ brand, modoInicial = 'entrar', onPronto }) => {
  // Link do e-mail de acesso: ?primeiro=1&email=... abre o primeiro acesso com o e-mail preenchido
  const params = new URLSearchParams(window.location.search);
  const [modo, setModo] = useState<Modo>(params.get('primeiro') && modoInicial === 'entrar' ? 'primeiro' : modoInicial);
  const [email, setEmail] = useState(params.get('email') || '');
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [senha2, setSenha2] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const trocar = (m: Modo) => {
    setModo(m);
    setErro(null);
    setAviso(null);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setAviso(null);
    if ((modo === 'primeiro' || modo === 'nova-senha') && senha !== senha2) {
      setErro(t("As senhas não conferem.", "Passwords do not match."));
      return;
    }
    setEnviando(true);
    try {
      if (modo === 'entrar') await entrar(email, senha);
      if (modo === 'primeiro') await primeiroAcesso(email, senha);
      if (modo === 'esqueci') {
        await esqueciSenha(email);
        setAviso(t("Se esse e-mail tiver conta, o link para criar nova senha está a caminho. Confira a caixa de entrada e o spam.", "If this email has an account, a reset link is on its way. Check your inbox and spam folder."));
      }
      if (modo === 'nova-senha') {
        await definirNovaSenha(senha);
        window.location.hash = '#/';
      }
      if (modo !== 'esqueci') onPronto?.();
    } catch (err) {
      setErro(err instanceof Error ? err.message : t("Algo deu errado. Tente de novo.", "Something went wrong. Please try again."));
    } finally {
      setEnviando(false);
    }
  };

  const titulos: Record<Modo, [string, string]> = {
    entrar: ['Sign in', 'Use the email from your purchase.'],
    primeiro: ['First access', 'Enter the email you used at checkout and create your password.'],
    esqueci: ['Reset password', 'We will email you a link to create a new password.'],
    'nova-senha': ['Create a new password', 'Choose a password with at least 8 characters.'],
  };

  return (
    <div className="am-canvas relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden">
      <span aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#4A9BD4]/15 blur-3xl" />
      <div className="am-page relative w-full max-w-[400px]">
        <div className="flex flex-col items-center gap-3">
          <Logo size={64} className="am-float" />
          <p className="text-center font-serif text-[24px] font-bold text-[#2F5468]">{brand}</p>
        </div>
        <form key={modo} onSubmit={enviar} className="am-card am-pop mt-6 p-6 sm:p-7 space-y-4">
          <div>
            <h1 className="font-serif text-[24px] font-semibold text-[#2F5468] leading-tight">{titulos[modo][0]}</h1>
            <p className="mt-1 text-[14px] text-[#5C6C77]">{titulos[modo][1]}</p>
          </div>

          {modo !== 'nova-senha' && (
            <label className="block">
              <span className="text-[13px] font-medium text-[#2F5468]">{t("E-mail", "Email")}</span>
              <input className={`${input} mt-1`} type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          )}

          {modo !== 'esqueci' && (
            <label className="block">
              <span className="text-[13px] font-medium text-[#2F5468]">{modo === 'entrar' ? t("Senha", "Password") : t("Nova senha", "New password")}</span>
              <div className="relative mt-1">
                <input
                  className={`${input} pr-20`}
                  type={verSenha ? 'text' : 'password'}
                  autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  minLength={modo === 'entrar' ? undefined : 8}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
                <button type="button" onClick={() => setVerSenha((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-[12px] font-semibold text-[#2F79B0] cursor-pointer">
                  {verSenha ? t('Ocultar', 'Hide') : t('Mostrar', 'Show')}
                </button>
              </div>
            </label>
          )}

          {(modo === 'primeiro' || modo === 'nova-senha') && (
            <label className="block">
              <span className="text-[13px] font-medium text-[#2F5468]">{t("Confirmar senha", "Confirm password")}</span>
              <input className={`${input} mt-1`} type={verSenha ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={8} value={senha2} onChange={(e) => setSenha2(e.target.value)} />
            </label>
          )}

          {erro && <p role="alert" className="text-[13px] text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-[12px] px-3 py-2">{erro}</p>}
          {aviso && <p role="status" className="text-[13px] text-[#05603A] bg-[#ECFDF3] border border-[#ABEFC6] rounded-[12px] px-3 py-2">{aviso}</p>}

          <button type="submit" className={botao} disabled={enviando}>
            {enviando ? t("Aguarde...", "Please wait...") : modo === 'entrar' ? t("Entrar", "Sign in") : modo === 'primeiro' ? t("Criar senha e entrar", "Create password and enter") : modo === 'esqueci' ? t("Enviar link", "Send reset link") : t("Salvar senha", "Save password")}
          </button>

          <div className="flex flex-col items-center gap-2 pt-1">
            {modo === 'entrar' && (
              <>
                <button type="button" className={link} onClick={() => trocar('primeiro')}>{t("Primeiro acesso? Crie sua senha", "First access? Create your password")}</button>
                <button type="button" className={link} onClick={() => trocar('esqueci')}>{t("Esqueci minha senha", "Forgot password")}</button>
              </>
            )}
            {(modo === 'primeiro' || modo === 'esqueci') && (
              <button type="button" className={link} onClick={() => trocar('entrar')}>{t("Voltar para entrar", "Back to sign in")}</button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
