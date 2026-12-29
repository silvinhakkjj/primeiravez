import { useCallback, useEffect, useState } from 'react';
import { aoMudarLogin, carregarAcesso, type Acesso } from './acesso';

/** Estado de login + produtos liberados, atualizado sozinho quando loga ou desloga. */
export function useAcesso() {
  const [acesso, setAcesso] = useState<Acesso | null>(null);
  const [recuperandoSenha, setRecuperandoSenhaEstado] = useState(() => new URLSearchParams(window.location.search).has('recuperar'));
  const setRecuperandoSenha = useCallback((v: boolean) => {
    setRecuperandoSenhaEstado(v);
    // Ao terminar, tira o ?recuperar=1 da barra de endereço
    if (!v && window.location.search.includes('recuperar')) window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  }, []);

  const recarregar = useCallback(async () => {
    try {
      setAcesso(await carregarAcesso());
    } catch {
      setAcesso({ logado: false, email: null, isAdmin: false, bloqueado: false, ownedIds: [], produtos: [], demo: false });
    }
  }, []);

  useEffect(() => {
    recarregar();
    const parar = aoMudarLogin((evento) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperandoSenha(true);
      recarregar();
    });
    // Ao voltar para a aba (ex: depois de comprar no checkout), busca os produtos de novo
    const aoVoltar = () => document.visibilityState === 'visible' && recarregar();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      parar();
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [recarregar]);

  return { acesso, carregando: acesso === null, recarregar, recuperandoSenha, setRecuperandoSenha };
}
