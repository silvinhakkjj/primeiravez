// Painel admin (#/admin). Só aparece para members.role = 'admin'. Todas as ações passam por /api/admin.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi, type AcessoMembro, type EventoWebhook, type Membro, type ProdutoApp } from '../lib/acesso';

type Aba = 'membros' | 'produtos' | 'vendas' | 'emails';
const caixa = 'h-9 rounded-[8px] border border-[#D8E5EE] bg-white px-2.5 text-[14px] outline-none focus:border-[#2F79B0]';
const btn = 'h-9 px-3 rounded-[8px] text-[13px] font-medium cursor-pointer transition-colors disabled:opacity-50';
const btnAzul = `${btn} am-btn-primary bg-[#2F79B0] text-white`;
const btnLinha = `${btn} border border-[#D8E5EE] bg-white hover:border-[#2F79B0] text-[#2F5468]`;
const btnPerigo = `${btn} border border-[#FECDCA] bg-white hover:bg-[#FEF3F2] text-[#B42318]`;
const STATUS_COR: Record<string, string> = { active: '#05603A', revoked: '#5C6C77', blocked: '#B42318' };
const STATUS_PT: Record<string, string> = { active: 'liberado', revoked: 'sem acesso', blocked: 'travado' };

export const AdminView: React.FC<{ meuEmail: string }> = ({ meuEmail }) => {
  const [aba, setAba] = useState<Aba>('membros');
  const [rmk, setRmk] = useState<{ envios: { email: string; product_id: string; status: string; sent_at: string }[]; saidas: number; ativacao?: number } | null>(null);
  const [membros, setMembros] = useState<Membro[]>([]);
  const [acessos, setAcessos] = useState<AcessoMembro[]>([]);
  const [produtos, setProdutos] = useState<ProdutoApp[]>([]);
  const [eventos, setEventos] = useState<EventoWebhook[]>([]);
  const [eventoAberto, setEventoAberto] = useState<number | null>(null);
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    const v = await adminApi.visaoGeral();
    setMembros(v.members);
    setAcessos(v.entitlements);
    setProdutos(v.products);
  }, []);

  useEffect(() => {
    carregar().catch((e) => setMsg(e.message));
  }, [carregar]);

  useEffect(() => {
    if (aba === 'vendas') adminApi.eventos(200).then((r) => setEventos(r.events)).catch((e) => setMsg(e.message));
    if (aba === 'vendas') adminApi.remarketing().then(setRmk).catch(() => {});
  }, [aba]);

  const rodar = async (fn: () => Promise<unknown>, ok?: string) => {
    setOcupado(true);
    setMsg(null);
    try {
      await fn();
      await carregar();
      if (ok) setMsg(ok);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Erro');
    } finally {
      setOcupado(false);
    }
  };

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return membros.filter((m) => !t || m.email.includes(t) || (m.name || '').toLowerCase().includes(t));
  }, [membros, busca]);

  const acessosDe = (email: string) => acessos.filter((a) => a.email === email);

  // ----- Novo membro -----
  const [novoEmail, setNovoEmail] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novoProdutos, setNovoProdutos] = useState<string[]>([]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[28px] font-semibold text-[#2F5468]">Painel admin</h1>
          <p className="text-[13px] text-[#5C6C77]">
            {membros.length} membros · {acessos.filter((a) => a.status === 'active').length} acessos liberados · {produtos.length} produtos
          </p>
        </div>
        <div className="flex gap-1 am-card p-1">
          {(['membros', 'produtos', 'vendas', 'emails'] as Aba[]).map((a) => (
            <button key={a} type="button" onClick={() => setAba(a)} className={`${btn} ${aba === a ? 'bg-[#2F5468] text-white' : 'text-[#2F5468] hover:bg-[#EEF6FB]'}`}>
              {a === 'membros' ? 'Membros' : a === 'produtos' ? 'Produtos' : a === 'vendas' ? 'Vendas (webhook)' : 'E-mails'}
            </button>
          ))}
        </div>
      </div>

      {msg && <p className="am-card px-3 py-2 text-[13px] text-[#2F5468]">{msg}</p>}

      {aba === 'membros' && (
        <>
          <form
            className="am-card p-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              rodar(() => adminApi.adicionarMembro(novoEmail, novoProdutos, novoNome || undefined), `Membro ${novoEmail} adicionado. Ele cria a senha em "First access".`).then(() => {
                setNovoEmail('');
                setNovoNome('');
                setNovoProdutos([]);
              });
            }}
          >
            <p className="text-[14px] font-semibold text-[#2F5468]">Adicionar membro</p>
            <div className="flex flex-wrap gap-2">
              <input className={`${caixa} flex-1 min-w-[220px]`} type="email" placeholder="email@exemplo.com" required value={novoEmail} onChange={(e) => setNovoEmail(e.target.value)} />
              <input className={`${caixa} w-[200px]`} placeholder="Nome (opcional)" value={novoNome} onChange={(e) => setNovoNome(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-3">
              {produtos.filter((p) => p.funnel_step !== 'included').map((p) => (
                <label key={p.id} className="inline-flex items-center gap-1.5 text-[13px] text-[#2F5468]">
                  <input
                    type="checkbox"
                    checked={novoProdutos.includes(p.id)}
                    onChange={(e) => setNovoProdutos((l) => (e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id)))}
                  />
                  {p.title}
                </label>
              ))}
            </div>
            <button className={btnAzul} disabled={ocupado}>Adicionar</button>
          </form>

          <input className={`${caixa} w-full`} placeholder="Buscar por e-mail ou nome" value={busca} onChange={(e) => setBusca(e.target.value)} />

          <div className="am-card divide-y divide-[#EDF6FB]">
            {filtrados.length === 0 && <p className="p-4 text-[13px] text-[#5C6C77]">Nenhum membro.</p>}
            {filtrados.map((m) => {
              const meus = acessosDe(m.email);
              const eu = m.email === meuEmail;
              return (
                <div key={m.email} className="p-3 sm:p-4">
                  <button type="button" className="w-full flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer" onClick={() => setAberto(aberto === m.email ? null : m.email)}>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium text-[#2F5468] truncate">
                        {m.email} {m.role === 'admin' && <span className="ml-1 text-[11px] font-semibold text-[#2F79B0]">ADMIN</span>}
                        {m.blocked && <span className="ml-1 text-[11px] font-semibold text-[#B42318]">BLOQUEADO</span>}
                        <button
                          type="button"
                          title="Checkout que abre para este cliente (clique para trocar)"
                          disabled={ocupado}
                          onClick={() => rodar(() => adminApi.definirCheckout(m.email, m.checkout === 'zuptos' ? 'gg' : 'zuptos'))}
                          className="ml-1.5 rounded-full border border-[#D8E5EE] px-2 py-0.5 text-[11px] font-semibold text-[#2F79B0] cursor-pointer"
                        >
                          {m.checkout === 'zuptos' ? 'Zuptos' : m.checkout === 'gg' ? 'GG' : 'GG (padrão)'}
                        </button>
                      </span>
                      <span className="block text-[12px] text-[#5C6C77]">
                        {m.name || 'sem nome'} · {m.user_id ? 'já criou senha' : 'ainda não criou senha'} · {meus.filter((a) => a.status === 'active').length} produto(s)
                      </span>
                    </span>
                    <span className="text-[12px] text-[#5C6C77]">{aberto === m.email ? 'fechar' : 'gerenciar'}</span>
                  </button>

                  {aberto === m.email && (
                    <div className="mt-3 space-y-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        {produtos.filter((p) => p.funnel_step !== 'included').map((p) => {
                          const a = meus.find((x) => x.product_id === p.id);
                          const st = a?.status || 'revoked';
                          return (
                            <div key={p.id} className="flex items-center justify-between gap-2 rounded-[8px] border border-[#EDF6FB] px-2.5 py-2">
                              <span className="min-w-0">
                                <span className="block text-[13px] text-[#2F5468] truncate">{p.title}</span>
                                <span className="block text-[11px]" style={{ color: STATUS_COR[st] }}>
                                  {STATUS_PT[st]}{a ? ` · ${a.source}` : ''}
                                </span>
                              </span>
                              <select
                                className={`${caixa} h-8 text-[12px]`}
                                value={st}
                                disabled={ocupado}
                                onChange={(e) => rodar(() => adminApi.definirProdutoDoMembro(m.email, p.id, e.target.value as AcessoMembro['status']))}
                              >
                                <option value="active">Liberar</option>
                                <option value="revoked">Sem acesso</option>
                                <option value="blocked">Travar</option>
                              </select>
                            </div>
                          );
                        })}
                      </div>
                      {!eu && (
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className={btnLinha} disabled={ocupado} onClick={() => rodar(() => adminApi.bloquearMembro(m.email, !m.blocked))}>
                            {m.blocked ? 'Desbloquear membro' : 'Bloquear membro'}
                          </button>
                          <button type="button" className={btnLinha} disabled={ocupado} onClick={() => rodar(() => adminApi.definirCargo(m.email, m.role === 'admin' ? 'member' : 'admin'))}>
                            {m.role === 'admin' ? 'Tirar admin' : 'Tornar admin'}
                          </button>
                          <button
                            type="button"
                            className={btnPerigo}
                            disabled={ocupado}
                            onClick={() => window.confirm(`Remover ${m.email} de vez (cadastro, acessos e login)?`) && rodar(() => adminApi.removerMembro(m.email), 'Membro removido.')}
                          >
                            Remover membro
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {aba === 'produtos' && <Produtos produtos={produtos} ocupado={ocupado} rodar={rodar} />}

      {aba === 'emails' && <Emails membros={membros} />}

      {aba === 'vendas' && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button type="button" disabled={ocupado} className={`${btn} border border-[#D8E5EE] text-[#2F5468] hover:bg-[#EEF6FB]`}
            onClick={() => { const e = window.prompt('Mandar e-mail de acesso de teste para:'); if (e) rodar(() => adminApi.testarEmail(e), 'E-mail de teste enviado para ' + e + '. Confira a caixa de entrada e o spam.'); }}>
            Testar e-mail de acesso
          </button>
          <button type="button" disabled={ocupado} className={`${btn} border border-[#D8E5EE] text-[#2F5468] hover:bg-[#EEF6FB]`}
            onClick={() => { const e = window.prompt('Mandar 4 e-mails de remarketing de teste (1 por produto) para:'); if (e) rodar(() => adminApi.testarRemarketing(e), 'Remarketing de teste enviado para ' + e + '.'); }}>
            Testar remarketing
          </button>
          {rmk && (
            <span className="text-[12px] text-[#5C6C77]">
              Remarketing: {rmk.envios.filter((x) => x.status === 'enviado').length} enviados · {new Set(rmk.envios.map((x) => x.email)).size} pessoas · {rmk.envios.filter((x) => x.status === 'erro').length} erros · {rmk.saidas} pediram para sair · {rmk.ativacao || 0} lembretes de ativação
            </span>
          )}
        </div>
      )}
      {aba === 'vendas' && (
        <div className="am-card overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead className="bg-[#F3F9FD] text-left text-[#5C6C77]">
              <tr>
                <th className="p-2">Quando</th><th className="p-2">Evento</th><th className="p-2">E-mail</th><th className="p-2">IDs recebidos</th><th className="p-2">Resultado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF6FB]">
              {eventos.length === 0 && <tr><td colSpan={5} className="p-3 text-[#5C6C77]">Nenhum webhook recebido ainda.</td></tr>}
              {eventos.map((ev) => (
                <React.Fragment key={ev.id}>
                <tr className="cursor-pointer hover:bg-[#F5FAFD]" onClick={() => setEventoAberto(eventoAberto === ev.id ? null : ev.id)} title="Clique para ver o aviso completo">
                  <td className="p-2 whitespace-nowrap">{eventoAberto === ev.id ? '▾ ' : '▸ '}{new Date(ev.received_at).toLocaleString('pt-BR')}</td>
                  <td className="p-2">{ev.event}</td>
                  <td className="p-2">{ev.email}</td>
                  <td className="p-2 font-mono">{ev.hotmart_product_id}</td>
                  <td className="p-2">{ev.result}</td>
                </tr>
                {eventoAberto === ev.id && (
                  <tr>
                    <td colSpan={5} className="p-2 bg-[#F7FBFD]">
                      <div className="flex justify-end pb-2">
                        <button
                          type="button"
                          className={btnLinha}
                          onClick={() => navigator.clipboard.writeText(JSON.stringify(ev.payload, null, 2)).then(() => setMsg('Aviso copiado.'))}
                        >
                          Copiar JSON
                        </button>
                      </div>
                      <pre className="max-h-[420px] overflow-auto rounded-[8px] border border-[#E2EBF1] bg-white p-3 text-[11px] leading-[1.5] font-mono whitespace-pre-wrap break-all">{JSON.stringify(ev.payload, null, 2)}</pre>
                    </td>
                  </tr>
                )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};


const Produtos: React.FC<{ produtos: ProdutoApp[]; ocupado: boolean; rodar: (fn: () => Promise<unknown>, ok?: string) => Promise<void> }> = ({ produtos, ocupado, rodar }) => {
  const [edit, setEdit] = useState<Record<string, Partial<ProdutoApp> & { idsTexto?: string }>>({});
  const campo = (p: ProdutoApp) => edit[p.id] || {};
  const set = (id: string, k: string, v: unknown) => setEdit((e) => ({ ...e, [id]: { ...e[id], [k]: v } }));

  return (
    <div className="space-y-3">
      <p className="text-[13px] text-[#5C6C77]">
        Em "IDs na plataforma" coloque o ID do produto ou da oferta na Zuptos e/ou no GG Checkout que libera este item (pode colocar vários, separados por vírgula). O webhook usa isso para saber o que entregar
        em cada compra: principal, order bump, upsell ou downsell. "Checkout" é o link usado no botão de comprar dentro do app.
      </p>
      {produtos.filter((p) => p.funnel_step !== 'included').map((p) => {
        const c = campo(p);
        const valor = <K extends keyof ProdutoApp>(k: K) => (k in c ? (c as any)[k] : p[k]) ?? '';
        return (
          <div key={p.id} className="am-card p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[14px] font-semibold text-[#2F5468]">
                {p.title} <span className="font-mono text-[12px] text-[#5C6C77]">({p.id})</span>
                {p.locked && <span className="ml-2 text-[11px] font-semibold text-[#B42318]">BLOQUEADO PARA TODOS</span>}
              </p>
              {p.includes?.length > 0 && (
                <p className="w-full text-[12px] text-[#5C6C77]">Libera: {p.includes.map((id) => produtos.find((x) => x.id === id)?.title || id).join(', ')}</p>
              )}
              <button type="button" className={p.locked ? btnLinha : btnPerigo} disabled={ocupado} onClick={() => rodar(() => adminApi.travarProduto(p, !p.locked))}>
                {p.locked ? 'Desbloquear produto' : 'Bloquear produto para todos'}
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-[12px] text-[#5C6C77]">Nome
                <input className={`${caixa} w-full mt-0.5`} value={valor('title')} onChange={(e) => set(p.id, 'title', e.target.value)} />
              </label>
              <label className="text-[12px] text-[#5C6C77]">Etapa do funil
                <select className={`${caixa} w-full mt-0.5`} value={valor('funnel_step')} onChange={(e) => set(p.id, 'funnel_step', e.target.value)}>
                  <option value="front">Produto principal</option>
                  <option value="bump">Order bump</option>
                  <option value="upsell">Upsell</option>
                  <option value="downsell">Downsell</option>
                  <option value="backend">Back end (venda dentro do app)</option>
                  <option value="included">Incluído em pacote</option>
                </select>
              </label>
              <label className="text-[12px] text-[#5C6C77]">IDs na plataforma (Zuptos, GG)
                <input
                  className={`${caixa} w-full mt-0.5 font-mono`}
                  placeholder="1234567, 7654321"
                  value={c.idsTexto ?? p.hotmart_product_ids.join(', ')}
                  onChange={(e) => set(p.id, 'idsTexto', e.target.value)}
                />
              </label>
              <label className="text-[12px] text-[#5C6C77]">Checkout (link)
                <input className={`${caixa} w-full mt-0.5`} placeholder="https://..." value={valor('checkout_url')} onChange={(e) => set(p.id, 'checkout_url', e.target.value)} />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                className={btnAzul}
                disabled={ocupado || !edit[p.id]}
                onClick={() => {
                  const { idsTexto, ...resto } = c;
                  const product: any = { id: p.id, title: p.title, ...resto };
                  if (idsTexto !== undefined) product.hotmart_product_ids = idsTexto.split(/[\s,;]+/).filter(Boolean);
                  rodar(() => adminApi.salvarProduto(product), 'Produto salvo.').then(() => setEdit((e) => ({ ...e, [p.id]: undefined as any })));
                }}
              >
                Salvar
              </button>
              <label className={`${btnLinha} inline-flex items-center`}>
                {p.pdf_path ? 'Trocar PDF' : 'Enviar PDF'}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) rodar(() => adminApi.enviarPdf(p, f), `PDF enviado: ${f.name}`);
                    e.target.value = '';
                  }}
                />
              </label>
              <span className="text-[12px] text-[#5C6C77]">{p.pdf_path ? `PDF: ${p.pdf_path}` : 'Sem PDF'}</span>
            </div>
          </div>
        );
      })}
      <div className="am-card p-4 space-y-2">
        <p className="text-[14px] font-semibold text-[#2F5468]">Volumes do pacote (PDF de cada um)</p>
        <p className="text-[12px] text-[#5C6C77]">Não são vendidos sozinhos: chegam pelo produto principal. Aqui você só envia o PDF de cada volume.</p>
        {produtos.filter((p) => p.funnel_step === 'included').map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF6FB] pt-2">
            <span className="text-[13px] text-[#2F5468]">{p.title} <span className="text-[12px] text-[#5C6C77]">{p.pdf_path ? '· PDF ok' : '· sem PDF'}</span></span>
            <label className={`${btnLinha} inline-flex items-center`}>
              {p.pdf_path ? 'Trocar PDF' : 'Enviar PDF'}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) rodar(() => adminApi.enviarPdf(p, f), `PDF enviado: ${f.name}`);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        ))}
      </div>
    </div>
  );
};


// ---------- E-mails: enviar modelos prontos e ver tudo o que saiu ----------
type EnvioEmail = { quando: string; email: string; tipo: string; detalhe: string; status: string; erro: string | null };

function Emails({ membros }: { membros: Membro[] }) {
  const [modelos, setModelos] = useState<{ id: string; grupo: string; nome: string }[]>([]);
  const [modelo, setModelo] = useState('acesso');
  const [para, setPara] = useState('');
  const [previa, setPrevia] = useState<{ assunto: string; html: string } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [envios, setEnvios] = useState<EnvioEmail[]>([]);
  const [filtro, setFiltro] = useState('');
  const [aberto, setAberto] = useState<number | null>(null);

  const carregar = (f = filtro) => adminApi.historicoEmails(f).then((r) => setEnvios(r.envios)).catch((e) => setAviso(e.message));
  useEffect(() => {
    adminApi.modelosEmail().then((r) => setModelos(r.modelos)).catch((e) => setAviso(e.message));
    carregar('');
  }, []);

  const grupos = useMemo(() => {
    const g: Record<string, { id: string; nome: string }[]> = {};
    for (const m of modelos) (g[m.grupo] = g[m.grupo] || []).push(m);
    return g;
  }, [modelos]);
  const destino = para.trim().toLowerCase();

  const verPrevia = async () => {
    if (!destino) return setAviso('Escreva ou escolha o e-mail de destino.');
    setOcupado(true); setAviso(null);
    try { setPrevia(await adminApi.previaEmail(modelo, destino)); } catch (e: any) { setAviso(e.message); }
    setOcupado(false);
  };
  const mandar = async () => {
    if (!destino) return setAviso('Escreva ou escolha o e-mail de destino.');
    if (!window.confirm(`Enviar "${modelos.find((m) => m.id === modelo)?.nome || modelo}" para ${destino}?`)) return;
    setOcupado(true); setAviso(null);
    try {
      const r = await adminApi.enviarEmail(modelo, destino);
      setAviso(`Enviado para ${destino}: ${r.assunto}`);
      carregar();
    } catch (e: any) { setAviso(e.message); carregar(); }
    setOcupado(false);
  };

  const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const corStatus = (s: string) => (s === 'enviado' ? 'text-[#067647] bg-[#ECFDF3]' : s === 'erro' ? 'text-[#B42318] bg-[#FEF3F2]' : 'text-[#5C6C77] bg-[#EEF6FB]');

  return (
    <div className="space-y-4">
      <div className="am-card p-4 space-y-3">
        <p className="text-[15px] font-semibold text-[#2F5468]">Enviar e-mail pronto</p>
        <label className="block text-[12px] font-medium text-[#5C6C77]">
          Para
          <input list="am-membros-emails" value={para} onChange={(e) => { setPara(e.target.value); setPrevia(null); }} placeholder="Digite um e-mail ou escolha um membro"
            className="mt-1 h-10 w-full rounded-[8px] border border-[#D8E5EE] bg-white px-3 text-[14px] text-[#2F5468] outline-none focus:border-[#2F79B0]" />
          <datalist id="am-membros-emails">
            {membros.map((m) => <option key={m.email} value={m.email}>{m.name || ''}</option>)}
          </datalist>
        </label>
        <label className="block text-[12px] font-medium text-[#5C6C77]">
          Modelo
          <select value={modelo} onChange={(e) => { setModelo(e.target.value); setPrevia(null); }}
            className="mt-1 h-10 w-full rounded-[8px] border border-[#D8E5EE] bg-white px-2 text-[14px] text-[#2F5468] outline-none focus:border-[#2F79B0]">
            {Object.entries(grupos).map(([g, itens]) => (
              <optgroup key={g} label={g}>{itens.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</optgroup>
            ))}
          </select>
        </label>
        <p className="text-[12px] text-[#5C6C77]">O e-mail é montado com os dados da pessoa no banco: nome, o que ela comprou e se já criou a senha. Ofertas usam o checkout da plataforma dela (GG ou Zuptos).</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={ocupado} onClick={verPrevia} className={btnLinha}>Ver prévia</button>
          <button type="button" disabled={ocupado} onClick={mandar} className={btnAzul}>Enviar</button>
        </div>
        {aviso && <p className="text-[13px] text-[#2F5468]">{aviso}</p>}
        {previa && (
          <div className="rounded-[8px] border border-[#D8E5EE] overflow-hidden">
            <p className="px-3 py-2 text-[13px] bg-[#FFF9EF] text-[#2F5468]"><b>Assunto:</b> {previa.assunto}</p>
            <iframe title="Prévia do e-mail" srcDoc={previa.html} sandbox="" className="w-full h-[560px] bg-white" />
          </div>
        )}
      </div>

      <div className="am-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[15px] font-semibold text-[#2F5468] mr-auto">E-mails enviados</p>
          <input value={filtro} onChange={(e) => setFiltro(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') carregar(); }} placeholder="Filtrar por e-mail"
            className="h-9 w-48 rounded-[8px] border border-[#D8E5EE] bg-white px-3 text-[13px] outline-none focus:border-[#2F79B0]" />
          <button type="button" onClick={() => carregar()} className={btnLinha}>Atualizar</button>
        </div>
        <p className="text-[12px] text-[#5C6C77]">{envios.length} e-mails · {envios.filter((x) => x.status === 'enviado').length} enviados · {envios.filter((x) => x.status === 'erro').length} com erro</p>
        <div className="divide-y divide-[#EDF6FB]">
          {envios.map((x, i) => (
            <button key={i} type="button" onClick={() => setAberto(aberto === i ? null : i)} className="w-full text-left py-2.5 cursor-pointer">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                <span className="text-[#5C6C77] tabular-nums">{quando(x.quando)}</span>
                <span className="font-medium text-[#2F5468]">{x.email}</span>
                <span className={`rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold ${corStatus(x.status)}`}>{x.status}</span>
              </div>
              <p className="text-[12px] text-[#5C6C77]"><b className="text-[#2F79B0]">{x.tipo}</b> · {x.detalhe}</p>
              {aberto === i && x.erro && <p className="mt-1 text-[12px] text-[#B42318]">{x.erro}</p>}
            </button>
          ))}
          {!envios.length && <p className="py-3 text-[13px] text-[#5C6C77]">Nenhum e-mail ainda.</p>}
        </div>
      </div>
    </div>
  );
}
