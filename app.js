'use strict';
/* =====================================================================
   Connect+ · demonstração navegável
   Todos os nomes, valores e clientes são fictícios. Nada é gravado:
   ao recarregar a página, a demonstração volta ao início.
   ===================================================================== */

// ---------- utilidades ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mil = v => 'R$ ' + (v / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' mil';
const num = v => v.toLocaleString('pt-BR');
const pct = (v, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
const soma = (a, f) => a.reduce((s, x) => s + f(x), 0);
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
const FUSO = 'America/Fortaleza';
function agora() {
  const d = new Date();
  return {
    data: d.toLocaleDateString('pt-BR', { timeZone: FUSO }),
    curta: d.toLocaleDateString('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' }),
    hora: d.toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' }),
  };
}
const av = (p, s = 28) => `<span class="av" style="background:${p.cor};width:${s}px;height:${s}px;font-size:${Math.round(s * .37)}px">${p.ini}</span>`;
const ler = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ignora */ } };

// ---------- pessoas (fictícias) ----------
const P = {};
[
  ['ar', 'Ana Ribeiro', 'AR', '#0F8A5F', 'Norte'], ['bt', 'Bruno Tavares', 'BT', '#2563EB', 'Norte'], ['ep', 'Elisa Prado', 'EP', '#DB2777', 'Norte'],
  ['cn', 'Carla Nunes', 'CN', '#B7791F', 'Sul'], ['dm', 'Diego Moura', 'DM', '#7C3AED', 'Sul'], ['gr', 'Gabriela Rocha', 'GR', '#EA580C', 'Sul'],
  ['fl', 'Fábio Lins', 'FL', '#0891B2', 'Digital'], ['lv', 'Lucas Vieira', 'LV', '#4F46E5', 'Digital'],
  ['hs', 'Heitor Sales', 'HS', '#4D7C0F'], ['jp', 'João Paz', 'JP', '#0369A1'], ['rc', 'Renata Costa', 'RC', '#BE185D'], ['ic', 'Iara Campos', 'IC', '#9333EA'],
  ['ms', 'Marta Silveira', 'MS', '#0F8A5F'], ['ks', 'Karina Souza', 'KS', '#0891B2'], ['jm', 'Júlia Melo', 'JM', '#DB2777'],
].forEach(([id, nome, ini, cor, eq]) => { P[id] = { id, nome, ini, cor, eq }; });
const VEND = ['ar', 'bt', 'cn', 'dm', 'ep', 'fl', 'gr', 'lv'];
const BASE = [48, 41, 37, 33, 29, 24, 19, 15];

// ---------- perfis e menu ----------
const PERFIS = {
  admin: { rotulo: 'Admin', u: 'ms', papel: 'Administradora', desc: 'Vê todos os módulos, importa as planilhas comerciais e acompanha tudo.', pags: ['dash', 'metas', 'ret', 'leads', 'notas', 'conv', 'fila', 'plantao', 'plan', 'conf', 'imp'] },
  vendedor: { rotulo: 'Vendedor', u: 'bt', papel: 'Vendedor · Equipe Norte', desc: 'Vê as próprias metas e a própria retenção, pede notas fiscais e conversa com o financeiro.', pags: ['dash', 'metas', 'ret', 'notas', 'conv', 'plan', 'conf'] },
  gestor: { rotulo: 'Gestor', u: 'hs', papel: 'Gestor · Equipe Norte', desc: 'Acompanha metas por faixa, retenção e protocolos de plantão.', pags: ['dash', 'metas', 'ret', 'notas', 'conv', 'plantao', 'plan', 'conf'] },
  financeiro: { rotulo: 'Financeiro', u: 'ks', papel: 'Financeiro', desc: 'Trabalha a fila de emissão, responde às conversas e aos ajustes.', pags: ['notas', 'conv', 'fila', 'plan', 'conf'] },
  marketing: { rotulo: 'Marketing', u: 'jm', papel: 'Marketing', desc: 'Importa os leads do CRM e acompanha o funil de conversão.', pags: ['leads', 'plan', 'conf'] },
};
const ITENS = { dash: 'Dashboard e ranking', metas: 'Metas da equipe', ret: 'Retenção', leads: 'Leads', notas: 'Notas fiscais', conv: 'Conversas', fila: 'Fila de emissão', plantao: 'Protocolos de plantão', plan: 'Meu planejamento', conf: 'Configurações', imp: 'Importação comercial' };
// o vendedor vê só os próprios números
const rotuloItem = k => S.perfil === 'vendedor' && k === 'metas' ? 'Minhas metas' : S.perfil === 'vendedor' && k === 'ret' ? 'Minha retenção' : ITENS[k];
const SECOES = [['Geral', ['dash', 'metas', 'ret', 'leads']], ['Operação', ['notas', 'conv', 'fila', 'plantao']], ['Pessoal', ['plan', 'conf']], ['Administração', ['imp']]];

// ---------- estado ----------
const S = {
  perfil: null, pag: null, menu: false,
  mes: 2, unidade: 'Todas', tri: 4, retEq: 'Todas', leadsMes: 2,
  aba: 'pendentes', busca: '', urg: false, solic: '', notaSel: null,
  conv: null, convFiltro: 'todas', convBusca: '', vazias: false,
  prot: 'PL-0318', planFiltro: 'minhas', planVisto: {}, imp: {},
};
const U = () => P[PERFIS[S.perfil].u];
const pode = pag => PERFIS[S.perfil].pags.includes(pag);
const ehFin = () => S.perfil === 'financeiro' || S.perfil === 'admin';

// ---------- dados: vendas, metas, retenção, leads ----------
const MESES = ['Janeiro/2026', 'Fevereiro/2026', 'Março/2026'];
const MES_CURTO = ['01', '02', '03'];
const DIAS_MES = [31, 28, 31];
function vendas(m) {
  const f = [0.84, 0.9, 1][m], r = rng(101 + m * 7);
  return VEND.map((id, i) => {
    const q = Math.max(6, Math.round(BASE[i] * f * (0.9 + r() * 0.2)));
    const tk = 420 + Math.round(r() * 70);
    return { id, q, v: q * tk };
  }).sort((a, b) => b.q - a.q);
}
const daUnidade = x => S.unidade === 'Todas' || P[x.id].eq === S.unidade;
const PRODUTOS = [['Plano Família', .41, '#0F8A5F'], ['Plano Essencial', .31, '#19B57C'], ['Plano Pet', .17, '#7DD3B0'], ['Serviços avulsos', .11, '#C7EBDB']];

const EQUIPES = [
  { nome: 'Equipe Norte', g: 'hs', itens: [['Plano Família', 212, 180, 200, 230, ''], ['Plano Essencial', 143, 150, 170, 190, ''], ['Plano Pet', 61, 40, 50, 60, '']] },
  { nome: 'Equipe Sul', g: 'jp', itens: [['Plano Família', 236, 180, 200, 230, ''], ['Plano Essencial', 181, 150, 170, 190, ''], ['Plano Pet', 63, 40, 50, 60, '']] },
  { nome: 'Digital', g: 'rc', itens: [['Plano Família', 28, 30, 35, 40, ''], ['Plano Essencial', 22, 20, 25, 30, ''], ['Plano Pet', 2, 3, 4, 5, '']] },
  { nome: 'Corporativo', g: 'ic', itens: [['Contratos empresa', 18200, 20000, 22000, 24000, 'R$'], ['Serviços avulsos', 13400, 12000, 15000, 18000, 'R$'], ['Plano Pet', 27, 20, 25, 30, '']] },
];
function metasTri(t) {
  const f = { 4: 1, 3: .94, 2: .88 }[t], r = rng(300 + t);
  return EQUIPES.map(e => ({ ...e, itens: e.itens.map(([n, v, a, b, c, un]) => [n, Math.round(v * f * (t === 4 ? 1 : 0.95 + r() * 0.12)), a, b, c, un]) }));
}
const faixa = (v, a, b, c) => v >= c ? 3 : v >= b ? 2 : v >= a ? 1 : 0;

function retencao(m) {
  const r = rng(700 + m * 13);
  return vendas(m).map(x => { const c = Math.min(x.q - 1, Math.round(r() * 6)); return { id: x.id, vend: x.q, canc: c, ret: (x.q - c) / x.q * 100 }; });
}
function leadsMes(m) {
  const novos = [520, 588, 640][m], r = rng(900 + m);
  const contato = Math.round(novos * (.6 + r() * .06)), prop = Math.round(contato * (.44 + r() * .04)), fech = Math.round(prop * (.48 + r() * .05));
  return { novos, contato, prop, fech, valor: fech * (430 + Math.round(r() * 40)), tempo: [7.9, 7.5, 6.4][m] };
}

// ---------- dados: notas fiscais ----------
let NOTAS = [
  { id: 1, prot: 'NF-2026-0412', cli: 'Marina Albuquerque', idc: '58213', cpf: '***.482.***-**', prod: 'Plano Família', valor: 489.9, sol: 'bt', dias: 4, urg: true, status: 'Pendente', hist: [['07/03', 'Solicitada por Bruno Tavares', '#0F8A5F'], ['08/03', 'Financeiro pediu o endereço completo', '#2563EB']] },
  { id: 2, prot: 'NF-2026-0418', cli: 'Rafael Monteiro', idc: '58240', cpf: '***.117.***-**', prod: 'Plano Essencial', valor: 312, sol: 'ar', dias: 3, urg: false, status: 'Pendente', hist: [['08/03', 'Solicitada por Ana Ribeiro', '#0F8A5F']] },
  { id: 3, prot: 'NF-2026-0421', cli: 'Patrícia Gomes', idc: '58252', cpf: '***.903.***-**', prod: 'Plano Pet', valor: 129.9, sol: 'cn', dias: 2, urg: false, status: 'Pendente', hist: [['09/03', 'Solicitada por Carla Nunes', '#0F8A5F']] },
  { id: 4, prot: 'NF-2026-0425', cli: 'Otávio Lacerda', idc: '58266', cpf: '***.350.***-**', prod: 'Plano Família', valor: 489.9, sol: 'dm', dias: 1, urg: false, status: 'Pendente', hist: [['10/03', 'Solicitada por Diego Moura', '#0F8A5F']] },
  { id: 5, prot: 'NF-2026-0427', cli: 'Sílvia Barros', idc: '58271', cpf: '***.628.***-**', prod: 'Serviços avulsos', valor: 89.9, sol: 'ep', dias: 1, urg: true, status: 'Pendente', hist: [['10/03', 'Solicitada por Elisa Prado', '#0F8A5F']] },
  { id: 6, prot: 'NF-2026-0430', cli: 'Lucas Ferraz', idc: '58280', cpf: '***.774.***-**', prod: 'Plano Essencial', valor: 312, sol: 'bt', dias: 0, urg: false, status: 'Pendente', hist: [['11/03', 'Solicitada por Bruno Tavares', '#0F8A5F']] },
  { id: 7, prot: 'NF-2026-0398', cli: 'Helena Duarte', idc: '58170', cpf: '***.209.***-**', prod: 'Plano Família', valor: 489.9, sol: 'bt', dias: 0, urg: false, status: 'Emitida', num: '000.184.355', emissao: '06/03', hist: [['04/03', 'Solicitada por Bruno Tavares', '#0F8A5F'], ['06/03', 'Nota emitida por Karina Souza', '#0F8A5F']] },
  { id: 8, prot: 'NF-2026-0401', cli: 'Renato Carvalho', idc: '58177', cpf: '***.541.***-**', prod: 'Plano Pet', valor: 129.9, sol: 'gr', dias: 0, urg: false, status: 'Emitida', num: '000.184.361', emissao: '06/03', hist: [['05/03', 'Solicitada por Gabriela Rocha', '#0F8A5F'], ['06/03', 'Nota emitida por Karina Souza', '#0F8A5F']] },
  { id: 9, prot: 'NF-2026-0405', cli: 'Beatriz Fontes', idc: '58188', cpf: '***.066.***-**', prod: 'Plano Essencial', valor: 312, sol: 'cn', dias: 0, urg: false, status: 'Emitida', num: '000.184.370', emissao: '07/03', hist: [['05/03', 'Solicitada por Carla Nunes', '#0F8A5F'], ['07/03', 'Nota emitida por Karina Souza', '#0F8A5F']] },
  { id: 10, prot: 'NF-2026-0407', cli: 'Thiago Mendonça', idc: '58195', cpf: '***.812.***-**', prod: 'Serviços avulsos', valor: 89.9, sol: 'fl', dias: 0, urg: false, status: 'Emitida', num: '000.184.374', emissao: '07/03', hist: [['06/03', 'Solicitada por Fábio Lins', '#0F8A5F'], ['07/03', 'Nota emitida por Karina Souza', '#0F8A5F']] },
  { id: 11, prot: 'NF-2026-0409', cli: 'Camila Rezende', idc: '58201', cpf: '***.390.***-**', prod: 'Plano Família', valor: 489.9, sol: 'ar', dias: 0, urg: false, status: 'Emitida', num: '000.184.380', emissao: '08/03', hist: [['06/03', 'Solicitada por Ana Ribeiro', '#0F8A5F'], ['08/03', 'Nota emitida por Karina Souza', '#0F8A5F']] },
  { id: 12, prot: 'NF-2026-0410', cli: 'Vinícius Prates', idc: '58205', cpf: '***.157.***-**', prod: 'Plano Essencial', valor: 312, sol: 'lv', dias: 0, urg: false, status: 'Emitida', num: '000.184.386', emissao: '09/03', hist: [['07/03', 'Solicitada por Lucas Vieira', '#0F8A5F'], ['09/03', 'Nota emitida por Karina Souza', '#0F8A5F']] },
];
let proxNota = 431;
const pendentes = () => NOTAS.filter(n => n.status === 'Pendente' && !n.ajuste);
const emitidas = () => NOTAS.filter(n => n.status === 'Emitida' && !n.ajuste);

// ---------- dados: conversas ----------
let CONVS = [
  { id: 1, nota: 1, status: 'ativa', naoLidas: 2, part: ['bt', 'ks'], pedido: 'cn', msgs: [
    { de: 'bt', t: 'Bom dia! A cliente precisa da nota até sexta para o reembolso.', h: '08:41' },
    { de: 'ks', t: 'Bom dia, Bruno. Falta o endereço completo, com CEP. Consegue confirmar?', h: '09:02' },
    { de: 'bt', t: 'Rua das Acácias, 120, apto 302 · CEP 00000-000', h: '09:10' },
    { de: 'ks', t: 'Perfeito, emito ainda hoje e aviso por aqui.', h: '09:12' }] },
  { id: 2, nota: 7, status: 'ativa', naoLidas: 0, part: ['bt', 'ks'], msgs: [
    { de: 'bt', t: 'A Helena pediu a nota no e-mail dela também.', h: 'ontem' },
    { de: 'ks', t: 'Nota enviada ✅ O PDF já está em Downloads.', h: 'ontem' }] },
  { id: 3, nota: 3, status: 'ativa', naoLidas: 1, part: ['cn', 'ks'], msgs: [
    { de: 'cn', t: 'Oi, Karina! O plano Pet tem desconto no primeiro mês, a nota sai com o valor cheio?', h: '10:20' },
    { de: 'ks', t: 'Sai com o valor pago. Vou conferir o contrato e te respondo.', h: '10:34' }] },
  { id: 4, nota: 9, status: 'encerrada', naoLidas: 0, part: ['cn', 'ks'], msgs: [
    { de: 'cn', t: 'Nota da Beatriz recebida, obrigada!', h: '07/03' },
    { sis: 'Conversa encerrada pelo financeiro' }] },
  { id: 5, nota: 11, status: 'ativa', naoLidas: 0, part: ['ar', 'ks'], msgs: [] },
];
let proxConv = 6;
const notaDe = c => NOTAS.find(n => n.id === c.nota);

// ---------- dados: plantão ----------
let PROTS = [
  { id: 'PL-0318', un: 'Unidade Centro', resp: 'hs', turno: '12/03 · 19:00', status: 'Assinado', para: 'gr', ocorr: '2 atendimentos concluídos, 1 em andamento', mat: 'Conferidos · 1 item para reposição', vei: 'Abastecidos · km registrados', sel: { data: '12/03/2026', hora: '18:57' } },
  { id: 'PL-0317', un: 'Unidade Norte', resp: 'gr', turno: '12/03 · 07:00', status: 'Recebido', para: 'hs', ocorr: '1 atendimento concluído', mat: 'Conferidos', vei: 'Abastecidos', sel: { data: '12/03/2026', hora: '06:52' } },
  { id: 'PL-0316', un: 'Unidade Centro', resp: 'jp', turno: '11/03 · 19:00', status: 'Recebido', para: 'gr', ocorr: 'Sem ocorrências', mat: 'Conferidos', vei: 'Abastecidos', sel: { data: '11/03/2026', hora: '18:49' } },
  { id: 'PL-0315', un: 'Unidade Sul', resp: 'dm', turno: '11/03 · 07:00', status: 'Pendente', para: 'jp', ocorr: '3 atendimentos concluídos', mat: '2 itens para reposição', vei: '1 veículo na revisão', sel: null },
];
let proxProt = 319;

// ---------- dados: planejamento ----------
let TAREFAS = [
  { id: 1, t: 'Ligar para os leads de indicação da semana', tag: 'Vendas', col: 0, dono: 'bt', comp: [], data: 'hoje' },
  { id: 2, t: 'Enviar proposta do Plano Família para a Sra. Marina', tag: 'Proposta', col: 0, dono: 'bt', comp: ['ar'], data: 'amanhã' },
  { id: 3, t: 'Revisar contratos com pendência de documento', tag: 'Pendência', col: 0, dono: 'bt', comp: [], data: 'sex' },
  { id: 4, t: 'Preparar material do evento de sábado', tag: 'Evento', col: 0, dono: 'ar', comp: ['bt', 'ep'], data: 'sáb' },
  { id: 5, t: 'Pós-venda: clientes do mês passado', tag: 'Retenção', col: 1, dono: 'bt', comp: [], data: 'esta semana' },
  { id: 6, t: 'Atualizar a lista de contatos da região norte', tag: 'Vendas', col: 1, dono: 'ep', comp: ['bt'], data: 'qua' },
  { id: 7, t: 'Treinamento do novo plano', tag: 'Equipe', col: 2, dono: 'bt', comp: [], data: 'seg' },
  { id: 8, t: 'Pedir a nota fiscal do cliente Lucas', tag: 'Nota fiscal', col: 2, dono: 'bt', comp: [], data: 'ter' },
  { id: 9, t: 'Fechar o relatório de metas do trimestre', tag: 'Gestão', col: 0, dono: 'hs', comp: [], data: 'sex' },
  { id: 10, t: 'Reunião de alinhamento com a Equipe Norte', tag: 'Equipe', col: 1, dono: 'hs', comp: ['jp'], data: 'qui' },
  { id: 11, t: 'Conferir notas urgentes antes das 12h', tag: 'Nota fiscal', col: 0, dono: 'ks', comp: [], data: 'hoje' },
  { id: 12, t: 'Conciliar notas emitidas da semana', tag: 'Financeiro', col: 1, dono: 'ks', comp: [], data: 'sex' },
  { id: 13, t: 'Planejar campanha de indicação', tag: 'Campanha', col: 0, dono: 'jm', comp: [], data: 'seg' },
  { id: 14, t: 'Revisar a origem dos leads de março', tag: 'Leads', col: 1, dono: 'jm', comp: [], data: 'qua' },
  { id: 15, t: 'Importar vendas de março', tag: 'Dados', col: 2, dono: 'ms', comp: [], data: 'seg' },
  { id: 16, t: 'Revisar permissões dos novos usuários', tag: 'Acesso', col: 0, dono: 'ms', comp: [], data: 'qui' },
];
let proxTarefa = 17;
const TAGS = { 'Vendas': '#35D399', 'Proposta': '#60A5FA', 'Pendência': '#FBBF24', 'Evento': '#C084FC', 'Retenção': '#F472B6', 'Equipe': '#60A5FA', 'Nota fiscal': '#FBBF24', 'Gestão': '#34D399', 'Financeiro': '#22D3EE', 'Campanha': '#F472B6', 'Leads': '#C084FC', 'Dados': '#60A5FA', 'Acesso': '#FBBF24' };

// ---------- dados: importação ----------
let HIST_IMP = [['Vendas · fevereiro', 'ok'], ['Contratos', 'ok'], ['Vendas · janeiro', 'ok']];

/* =====================================================================
   Renderização
   ===================================================================== */
function render() {
  const raiz = $('#raiz');
  if (!S.perfil) { raiz.innerHTML = telaLogin(); return; }
  // guarda foco e rolagem para não "pular" ao redesenhar
  const ativo = document.activeElement, idFoco = ativo && ativo.id, pos = ativo && ativo.selectionStart;
  const corpoAntes = $('.body'), rolagem = corpoAntes ? corpoAntes.scrollTop : 0, pagAntes = raiz.dataset.pag;

  const pg = PAGINAS[S.pag]();
  raiz.innerHTML = `${barraDemo()}<div class="app ${pg.escuro ? 'escuro' : ''}">${menuLateral()}<div class="main">
    <header class="tb"><button class="menu-btn" data-a="menu" aria-label="Abrir menu">☰</button><div><h1>${pg.titulo}</h1>${pg.sub ? `<div class="sub">${pg.sub}</div>` : ''}</div><div class="r">${pg.dir || ''}</div></header>
    <main class="body">${pg.corpo}</main></div></div>`;
  raiz.dataset.pag = S.pag;

  if (pagAntes === S.pag) $('.body').scrollTop = rolagem;
  if (idFoco) { const el = document.getElementById(idFoco); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { /* ignora */ } } }
  if (pg.depois) pg.depois();
  if (TOUR.ativo) posicionarTour();
}

function barraDemo() {
  const ops = Object.entries(PERFIS).map(([k, v]) => `<option value="${k}" ${k === S.perfil ? 'selected' : ''}>${v.rotulo}</option>`).join('');
  return `<div class="demobar"><span><b>Connect+</b> <span class="esc">· demonstração com dados fictícios</span></span><span class="sp"></span>
  <label style="display:flex;align-items:center;gap:6px"><span class="esc">Ver como</span><select data-c="perfil" aria-label="Trocar de perfil">${ops}</select></label>
  ${pode('notas') ? '<button class="lnk" data-a="tour">✦ Novidades</button>' : ''}<button class="lnk" data-a="sair">Início</button></div>`;
}

function menuLateral() {
  const u = U(), libera = PERFIS[S.perfil].pags;
  const naoLidas = soma(CONVS, c => c.naoLidas);
  const filaN = pendentes().length;
  const temTarefa = TAREFAS.some(t => t.col === 0 && (t.dono === u.id || t.comp.includes(u.id))) && !S.planVisto[u.id];
  const extra = { conv: naoLidas ? `<span class="n">${naoLidas}</span>` : '', fila: filaN ? `<span class="n">${filaN}</span>` : '', plan: temTarefa ? '<span class="dot" title="Você tem tarefas anotadas"></span>' : '' };
  let h = `<aside class="side ${S.menu ? 'aberto' : ''}"><div class="logo"><span class="m">C</span><span>Connect<em>+</em></span></div>`;
  for (const [sec, itens] of SECOES) {
    const vis = itens.filter(k => libera.includes(k));
    if (!vis.length) continue;
    h += `<div class="sec">${sec}</div>`;
    for (const k of vis) h += `<button class="it ${k === S.pag ? 'on' : ''}" data-a="ir" data-v="${k}" data-tour="menu-${k}"><span class="ic"></span>${rotuloItem(k)}${extra[k] || ''}</button>`;
  }
  return h + `<div class="me">${av(u, 32)}<div><div style="color:#fff;font-weight:600">${u.nome}</div><div style="font-size:11px;color:#7F918A">${PERFIS[S.perfil].papel}</div></div></div></aside>`;
}

function telaLogin() {
  const cards = Object.entries(PERFIS).map(([k, v]) => `<button class="perfil" data-a="entrar" data-v="${k}">${av(P[v.u], 36)}<b>${v.rotulo}</b><span class="d">${v.desc}</span></button>`).join('');
  return `<div class="login"><div class="logo" style="font-size:26px"><span class="m" style="width:44px;height:44px;font-size:22px;border-radius:12px">C</span><span>Connect<em>+</em></span></div>
  <h1>Escolha um perfil para explorar</h1>
  <p class="lead">Cada perfil vê um menu diferente, como no sistema real. Todos os nomes, valores e clientes são fictícios, e nada do que você fizer aqui é gravado.</p>
  <div class="perfis">${cards}</div>
  <p style="margin-top:34px;font-size:12.5px;color:#7FA594;text-align:center">Demonstração do portfólio de <b style="color:#CFE3DA">Luana Mendes</b> · Analista de Auditoria</p></div>`;
}

/* =====================================================================
   Páginas
   ===================================================================== */
const selMes = (chave, val) => `<select class="sel" data-c="${chave}" aria-label="Mês">${MESES.map((m, i) => `<option value="${i}" ${i === val ? 'selected' : ''}>${m}</option>`).join('')}</select>`;
const kpi = (l, v, d = '', cls = 'mut') => `<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div>${d ? `<div class="d ${cls}">${d}</div>` : ''}</div>`;
const variacao = (a, b) => { if (!b) return ['sem mês anterior na demonstração', 'mut']; const v = (a - b) / b * 100; return [`${v >= 0 ? '▲' : '▼'} ${pct(Math.abs(v), 0)} vs. mês anterior`, v >= 0 ? 'up' : 'dn']; };

const PAGINAS = {
  // ----- Dashboard -----
  dash() {
    const vs = vendas(S.mes).filter(daUnidade), ant = S.mes > 0 ? vendas(S.mes - 1).filter(daUnidade) : null;
    const tot = soma(vs, x => x.q), fat = soma(vs, x => x.v), meta = 37 * vs.length;
    const [d1, c1] = variacao(tot, ant && soma(ant, x => x.q)), [d2, c2] = variacao(fat, ant && soma(ant, x => x.v));
    // vendas por dia
    const n = DIAS_MES[S.mes], r = rng(500 + S.mes * 31 + S.unidade.length), pesos = Array.from({ length: n }, (_, i) => (i % 7 === 5 || i % 7 === 6 ? .45 : 1) * (.5 + r()));
    const sp = soma(pesos, x => x), dias = pesos.map(p => Math.round(p / sp * tot)), mx = Math.max(...dias, 1);
    const W = 640, H = 150, bw = W / n;
    let svg = `<svg viewBox="0 0 ${W} ${H + 18}" style="width:100%;height:auto;display:block" role="img" aria-label="Vendas por dia">`;
    for (const y of [0, .5, 1]) svg += `<line x1="0" x2="${W}" y1="${H - y * H}" y2="${H - y * H}" stroke="#EEF1ED"/>`;
    dias.forEach((v, i) => { const h = v / mx * (H - 8); svg += `<rect x="${i * bw + 2}" y="${H - h}" width="${bw - 4}" height="${h}" rx="3" fill="${i >= n - 5 ? '#0F8A5F' : '#9ED9BF'}"><title>${String(i + 1).padStart(2, '0')}/${MES_CURTO[S.mes]}: ${v} contratos</title></rect>`; if (i % 5 === 0) svg += `<text x="${i * bw + bw / 2}" y="${H + 13}" font-size="9" fill="#9AA7A1" text-anchor="middle">${String(i + 1).padStart(2, '0')}/${MES_CURTO[S.mes]}</text>`; });
    svg += '</svg>';
    const med = ['🥇', '🥈', '🥉'];
    const eu = U().id;
    const rank = vs.map((x, i) => `<tr style="${x.id === eu ? 'background:#F0FAF5' : ''}"><td style="width:34px">${med[i] || (i + 1) + 'º'}</td><td><span style="display:flex;align-items:center;gap:8px">${av(P[x.id], 24)}${P[x.id].nome}${x.id === eu ? ' <span class="pill pg">você</span>' : ''}</span></td><td class="mut">${P[x.id].eq}</td><td class="r"><b>${x.q}</b></td><td class="r">${mil(x.v)}</td></tr>`).join('');
    const prods = PRODUTOS.map(([nome, p, cor]) => { const q = Math.round(tot * p); return `<div style="margin-bottom:11px"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px"><span>${nome}</span><b>${q}</b></div><div class="prog"><b style="width:${p / .41 * 100}%;background:${cor}"></b></div></div>`; }).join('');
    const unis = ['Todas', 'Norte', 'Sul', 'Digital'].map(u => `<option ${u === S.unidade ? 'selected' : ''} value="${u}">${u === 'Todas' ? 'Todas as equipes' : 'Equipe ' + u}</option>`).join('');
    return {
      titulo: 'Dashboard e ranking', sub: `Dados de ${MESES[S.mes].toLowerCase()} · atualizados pela importação comercial`,
      dir: `${selMes('mes', S.mes)}<select class="sel" data-c="unidade" aria-label="Equipe">${unis}</select>`,
      corpo: `<div class="kpis">${kpi('Contratos no mês', num(tot), d1, c1)}${kpi('Faturamento', mil(fat), d2, c2)}${kpi('Ticket médio', brl(fat / tot).replace(/,\d\d$/, ''), 'por contrato')}${kpi('Meta da equipe', pct(tot / meta * 100, 0), tot >= meta ? 'meta batida 🎉' : `faltam ${meta - tot} contratos`, tot >= meta ? 'up' : 'mut')}</div>
      <div class="card"><h3>Vendas por dia <small>passe o mouse nas barras · últimos 5 dias em destaque</small></h3>${svg}</div>
      <div class="row"><div class="card grow"><h3>Ranking de vendedores <small>supervisores ficam fora do ranking</small></h3><div class="tw"><table class="t"><thead><tr><th></th><th>Vendedor</th><th>Equipe</th><th class="r">Contratos</th><th class="r">Valor</th></tr></thead><tbody>${rank}</tbody></table></div></div>
      <div class="card painel" style="width:310px"><h3>Por produto</h3>${prods}</div></div>`,
    };
  },

  // ----- Metas -----
  metas() {
    if (S.perfil === 'vendedor') return metasVendedor();
    const eqs = metasTri(S.tri);
    if (S.perfil === 'gestor') eqs.sort((a, b) => (b.g === U().id) - (a.g === U().id));
    const fmt = un => v => un === 'R$' ? mil(v) : num(v);
    const bloco = e => {
      const rows = e.itens.map(([n, v, a, b, c, un]) => {
        const mx = c * 1.12, fx = faixa(v, a, b, c), f = fmt(un);
        const pill = ['<span class="pill pn">abaixo da F1</span>', '<span class="pill pb">faixa 1</span>', '<span class="pill pa">faixa 2</span>', '<span class="pill pg">faixa 3</span>'][fx];
        const falta = fx < 3 ? `<span class="mut" style="font-size:11px">faltam ${f([a, b, c][fx] - v)} para a F${fx + 1}</span>` : '<span class="up" style="font-size:11px;font-weight:600">faixa máxima</span>';
        return `<div style="margin:6px 0 12px"><div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:6px"><span><b>${n}</b> <span class="mut">· ${f(v)}</span></span>${pill}</div>
        <div class="prog"><b style="width:${Math.min(v / mx, 1) * 100}%"></b><i style="left:${a / mx * 100}%"></i><i style="left:${b / mx * 100}%"></i><i style="left:${c / mx * 100}%"></i></div>
        <div style="display:flex;justify-content:space-between;margin-top:5px">${falta}<span style="font-size:10.5px;color:#8A9690">F1 ${f(a)} · F2 ${f(b)} · F3 ${f(c)}</span></div></div>`;
      }).join('');
      const minha = e.g === U().id;
      return `<div class="card" style="${minha ? 'border-color:#9ED9BF' : ''}"><h3><span style="display:flex;align-items:center;gap:9px">${av(P[e.g], 28)}<span>${e.nome}${minha ? ' <span class="pill pg">sua equipe</span>' : ''}<div style="font-size:11.5px;font-weight:500;color:var(--mut)">Gestor: ${P[e.g].nome}</div></span></span></h3>${rows}</div>`;
    };
    const resumo = eqs.map(e => { const fx = e.itens.map(([, v, a, b, c]) => faixa(v, a, b, c)); const c = k => fx.filter(x => x === k).length; const sit = c(0) >= 2 ? ['pr', 'atenção'] : c(3) >= 2 ? ['pg', 'na meta'] : ['pa', 'em andamento']; return `<tr><td>${e.nome}</td><td>${P[e.g].nome}</td><td class="r">${c(3)}</td><td class="r">${c(2)}</td><td class="r">${c(1)}</td><td class="r">${c(0)}</td><td class="r"><span class="pill ${sit[0]}">${sit[1]}</span></td></tr>`; }).join('');
    const chips = [4, 3, 2].map(t => `<button class="fchip ${t === S.tri ? 'on' : ''}" data-a="tri" data-v="${t}">${t}º trimestre</button>`).join('');
    return {
      titulo: 'Metas da equipe', sub: 'Faixas F1, F2 e F3 definem o prêmio de cada gestor', dir: `<div class="chips">${chips}</div>`,
      corpo: `<div class="g2">${eqs.map(bloco).join('')}</div>
      <div class="card"><h3>Resumo dos gestores <small>${S.tri}º trimestre · indicadores por faixa atingida</small></h3><div class="tw"><table class="t"><thead><tr><th>Equipe</th><th>Gestor</th><th class="r">Na F3</th><th class="r">Na F2</th><th class="r">Na F1</th><th class="r">Abaixo</th><th class="r">Situação</th></tr></thead><tbody>${resumo}</tbody></table></div></div>`,
    };
  },

  // ----- Retenção -----
  ret() {
    if (S.perfil === 'vendedor') return retVendedor();
    let ds = retencao(S.mes).filter(x => S.retEq === 'Todas' || P[x.id].eq === S.retEq);
    const tv = soma(ds, x => x.vend), tc = soma(ds, x => x.canc), tr = (tv - tc) / tv * 100;
    const cor = r => r >= 90 ? ['pg', '#0F8A5F'] : r >= 85 ? ['pa', '#D69E2E'] : ['pr', '#C2413B'];
    const eu = U().id;
    const linhas = ds.sort((a, b) => b.ret - a.ret).map(x => { const [p, c] = cor(x.ret); return `<tr style="${x.id === eu ? 'background:#F0FAF5' : ''}"><td><span style="display:flex;align-items:center;gap:8px">${av(P[x.id], 24)}${P[x.id].nome}${x.id === eu ? ' <span class="pill pg">você</span>' : ''}</span></td><td class="mut">${P[x.id].eq}</td><td class="r">${x.vend}</td><td class="r">${x.vend - x.canc}</td><td class="r">${x.canc}</td><td style="width:170px"><div class="prog"><b style="width:${x.ret}%;background:${c}"></b></div></td><td class="r"><span class="pill ${p}">${pct(x.ret)}</span></td></tr>`; }).join('');
    const eqs = ['Todas', 'Norte', 'Sul', 'Digital'].map(u => `<option ${u === S.retEq ? 'selected' : ''} value="${u}">${u === 'Todas' ? 'Todas as equipes' : 'Equipe ' + u}</option>`).join('');
    return {
      titulo: 'Retenção de contratos', sub: 'Quantos clientes continuam ativos depois da venda',
      dir: `${selMes('mes', S.mes)}<select class="sel" data-c="retEq" aria-label="Equipe">${eqs}</select>`,
      corpo: `<div class="kpis">${kpi('Contratos vendidos', num(tv), 'em ' + MESES[S.mes].toLowerCase())}${kpi('Ativos', num(tv - tc), 'pagando normalmente', 'up')}${kpi('Cancelados', num(tc), 'depois da venda', 'dn')}${kpi('Taxa de retenção', pct(tr), 'meta: 90%', tr >= 90 ? 'up' : 'dn')}</div>
      <div class="card"><h3>Retenção por vendedor <small>conta só os contratos vendidos no mês escolhido</small></h3><div class="tw"><table class="t"><thead><tr><th>Vendedor</th><th>Equipe</th><th class="r">Vendidos</th><th class="r">Ativos</th><th class="r">Cancelados</th><th>Retenção</th><th></th></tr></thead><tbody>${linhas}</tbody></table></div></div>
      <div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px"><span class="pill pg">≥ 90%</span><span class="mut">dentro da meta</span><span class="pill pa">85 a 90%</span><span class="mut">atenção</span><span class="pill pr">&lt; 85%</span><span class="mut">abaixo</span><span class="mut" style="margin-left:auto">Vendedores sem nome e produtos adicionais ficam fora do cálculo.</span></div>`,
    };
  },

  // ----- Leads -----
  leads() {
    const L = leadsMes(S.leadsMes), A = S.leadsMes > 0 ? leadsMes(S.leadsMes - 1) : null;
    const fun = [['Novos', L.novos, '#0F8A5F'], ['Em contato', L.contato, '#19B57C'], ['Proposta enviada', L.prop, '#5FC79D'], ['Fechados', L.fech, '#9ED9BF']];
    const fb = fun.map(([n, q, c]) => `<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px"><span style="width:118px;font-size:12.5px">${n}</span><div style="flex:1"><div style="height:32px;width:${Math.max(q / L.novos * 100, 8)}%;background:${c};border-radius:7px;display:flex;align-items:center;padding-left:10px;color:#fff;font-weight:700;font-size:12.5px;transition:width .4s">${q}</div></div><span style="width:44px;text-align:right;font-size:12px" class="mut">${pct(q / L.novos * 100, 0)}</span></div>`).join('');
    const orig = [['Indicação', 31, '#0F8A5F'], ['Redes sociais', 27, '#2563EB'], ['Site', 22, '#B7791F'], ['Eventos', 12, '#7C3AED'], ['Outros', 8, '#9AA7A1']];
    let off = 25, donut = '<svg width="150" height="150" viewBox="0 0 42 42" role="img" aria-label="Origem dos leads"><circle cx="21" cy="21" r="15.9" fill="none" stroke="#EEF1ED" stroke-width="6"/>';
    for (const [n, p, c] of orig) { donut += `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${c}" stroke-width="6" stroke-dasharray="${p - .6} ${100 - p + .6}" stroke-dashoffset="${off}"><title>${n}: ${p}%</title></circle>`; off -= p; }
    donut += `<text x="21" y="21" text-anchor="middle" font-size="6" font-weight="700" fill="#13201B">${L.novos}</text><text x="21" y="26.5" text-anchor="middle" font-size="3" fill="#7A8781">leads</text></svg>`;
    const leg = orig.map(([n, p, c]) => `<div style="display:flex;align-items:center;gap:7px;font-size:12.5px;margin-bottom:7px"><span style="width:9px;height:9px;border-radius:2px;background:${c}"></span>${n}<b style="margin-left:auto">${p}%</b></div>`).join('');
    const r = rng(40 + S.leadsMes);
    const vend = ['bt', 'ar', 'ep', 'gr', 'dm', 'lv'].map(id => { const a = Math.round(L.novos / 7 * (.8 + r() * .4)), f = Math.round(a * (.11 + r() * .12)); return [id, a, f]; }).sort((x, y) => y[2] / y[1] - x[2] / x[1]);
    const vl = vend.map(([id, a, f]) => `<tr><td><span style="display:flex;align-items:center;gap:8px">${av(P[id], 22)}${P[id].nome}</span></td><td class="r">${a}</td><td class="r">${f}</td><td class="r"><b>${pct(f / a * 100, 0)}</b></td></tr>`).join('');
    const conv = L.fech / L.novos * 100, convA = A ? A.fech / A.novos * 100 : null;
    return {
      titulo: 'Leads', sub: 'Oportunidades importadas do CRM pelo marketing',
      dir: `${selMes('leadsMes', S.leadsMes)}<button class="btn p" data-a="impLeads">Importar planilha de leads</button>`,
      corpo: `${S.imp.leads ? S.imp.leads : ''}<div class="kpis">${kpi('Leads no período', num(L.novos), ...(A ? variacao(L.novos, A.novos) : ['primeiro mês da demonstração']))}${kpi('Conversão', pct(conv, 0), A ? `${conv >= convA ? '▲' : '▼'} ${pct(Math.abs(conv - convA), 1).replace('%', ' p.p.')}` : '', A && conv >= convA ? 'up' : 'dn')}${kpi('Tempo até fechar', L.tempo.toLocaleString('pt-BR') + ' dias', 'média do mês')}${kpi('Valor fechado', mil(L.valor), L.fech + ' contratos')}</div>
      <div class="row"><div class="card grow"><h3>Funil de oportunidades <small>${MESES[S.leadsMes].toLowerCase()}</small></h3>${fb}</div>
      <div class="card painel" style="width:340px"><h3>Origem dos leads</h3><div style="display:flex;gap:14px;align-items:center">${donut}<div class="grow">${leg}</div></div></div></div>
      <div class="card"><h3>Conversão por vendedor</h3><div class="tw"><table class="t"><thead><tr><th>Vendedor</th><th class="r">Leads atendidos</th><th class="r">Fechados</th><th class="r">Conversão</th></tr></thead><tbody>${vl}</tbody></table></div></div>`,
    };
  },

  // ----- Notas fiscais -----
  notas() {
    const base = S.aba === 'pendentes' ? pendentes() : emitidas();
    const q = S.busca.trim().toLowerCase();
    const lista = base.filter(n => (!q || [n.cli, n.prot, n.num, n.idc].some(x => String(x || '').toLowerCase().includes(q))) && (!S.urg || n.urg) && (!S.solic || n.sol === S.solic))
      .sort((a, b) => S.aba === 'pendentes' ? (b.urg - a.urg) || (b.dias - a.dias) : b.id - a.id);
    const sel = base.find(n => n.id === S.notaSel) || null;
    const solicits = [...new Set(base.map(n => n.sol))].map(id => `<option value="${id}" ${id === S.solic ? 'selected' : ''}>${P[id].nome}</option>`).join('');
    const itens = lista.length ? lista.map(n => `<button class="nota ${sel && sel.id === n.id ? 'on' : ''}" data-a="nota" data-v="${n.id}">${caixaDias(n)}
      <span class="grow"><span style="font-weight:600;display:flex;gap:7px;align-items:center;flex-wrap:wrap">${esc(n.cli)}${n.urg && n.status === 'Pendente' ? '<span class="pill pr">URGENTE</span>' : ''}</span><span class="mut" style="font-size:12px;display:block;margin-top:2px">${n.prot} · ${n.prod} · ${brl(n.valor)}${n.num ? ' · NF ' + n.num : ''}</span></span>
      <span class="mut" style="font-size:12px;text-align:right">${P[n.sol].nome}</span></button>`).join('<div style="height:7px"></div>')
      : `<div class="vazio">${S.aba === 'pendentes' ? 'Nenhuma solicitação pendente encontrada.' : 'Nenhuma nota emitida encontrada.'}</div>`;
    return {
      titulo: 'Notas fiscais', sub: 'Pendentes e emitidas de toda a equipe: se um colega faltar, outro atende o cliente',
      dir: `<button class="btn p" data-a="novaNota">+ Solicitar nota</button>`,
      corpo: `<div class="card" style="display:flex;flex-direction:column;gap:13px">
      <div class="tabs" data-tour="notas-abas"><button class="${S.aba === 'pendentes' ? 'on' : ''}" data-a="aba" data-v="pendentes">Pendentes <em>${pendentes().length}</em></button><button class="${S.aba === 'downloads' ? 'on' : ''}" data-a="aba" data-v="downloads">Downloads <em>${emitidas().length}</em></button></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input id="busca" class="inp" data-i="busca" style="max-width:320px" placeholder="Nome, protocolo, nº da nota ou ID do cliente" value="${esc(S.busca)}" data-tour="notas-busca">
      <div class="chips" data-tour="notas-filtros"><button class="fchip ${S.urg ? 'on' : ''}" data-a="urg">Urgentes</button><select class="sel" data-c="solic" style="height:30px;border-radius:20px"><option value="">Solicitante</option>${solicits}</select>${S.urg || S.solic || S.busca ? '<button class="btn s" data-a="limpar">Limpar</button>' : ''}</div></div>
      <div class="row" style="align-items:flex-start"><div class="grow" data-tour="notas-lista">${itens}</div>${sel ? painelNota(sel) : ''}</div></div>`,
    };
  },

  // ----- Conversas -----
  conv() {
    const q = S.convBusca.trim().toLowerCase();
    const todas = CONVS.filter(c => S.vazias || c.msgs.length);
    const lista = todas.filter(c => {
      const n = notaDe(c);
      const ok = S.convFiltro === 'todas' || (S.convFiltro === 'naolidas' && (c.naoLidas || c.pedido)) || (S.convFiltro === 'abertas' && c.status === 'ativa') || (S.convFiltro === 'encerradas' && c.status === 'encerrada');
      return ok && (!q || [n.cli, n.prot, ...c.part.map(p => P[p].nome)].some(x => x.toLowerCase().includes(q)));
    });
    const vaziasN = CONVS.filter(c => !c.msgs.length).length;
    const atual = CONVS.find(c => c.id === S.conv) || null;
    const nl = soma(CONVS, c => c.naoLidas);
    const filtros = [['todas', 'Todas'], ['naolidas', `Não lidas${nl ? ' ' + nl : ''}`], ['abertas', 'Abertas'], ['encerradas', 'Encerradas']].map(([k, r]) => `<button class="fchip ${S.convFiltro === k ? 'on' : ''}" style="height:26px;font-size:11.5px;padding:0 10px" data-a="convFiltro" data-v="${k}">${r}</button>`).join('');
    const itens = lista.map(c => { const n = notaDe(c), ult = c.msgs.filter(m => !m.sis).slice(-1)[0]; const st = c.status === 'encerrada' ? ['#9AA7A1', 'Encerrada'] : n.status === 'Emitida' ? ['#0F8A5F', 'Emitida'] : ['#C2413B', 'Pendente'];
      return `<button class="citem ${atual && atual.id === c.id ? 'on' : ''}" data-a="abrirConv" data-v="${c.id}"><span style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:13px">${esc(n.cli)}</b>${c.naoLidas ? `<span class="pill" style="background:#E5484D;color:#fff">${c.naoLidas}</span>` : `<span class="mut" style="font-size:11px">${ult ? ult.h : ''}</span>`}</span>
      <span style="display:block;font-size:11.5px;margin-top:2px"><span style="color:${st[0]};font-weight:700">● ${st[1]}</span> <span class="mut">· ${n.prot}</span></span><span class="mut" style="display:block;font-size:12px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${c.pedido ? '📢 ' + P[c.pedido].nome + ' pediu para participar' : ult ? esc(ult.t) : 'Sem mensagens'}</span></button>`; }).join('') || '<div class="vazio">Nenhuma conversa neste filtro.</div>';
    return {
      titulo: 'Conversas', sub: 'Cada nota fiscal tem a sua conversa com o financeiro',
      corpo: `<div class="card chatbox"><div class="clist"><div style="padding:12px 14px;border-bottom:1px solid #F0F2EF"><input id="convBusca" class="inp" data-i="convBusca" placeholder="Atendente, cliente ou protocolo" value="${esc(S.convBusca)}"><div class="chips" style="margin-top:9px;gap:4px" data-tour="conversas-filtros">${filtros}</div></div>${itens}
      ${vaziasN ? `<div style="padding:10px 14px"><button class="btn s" data-a="vazias">${S.vazias ? 'Esconder' : 'Mostrar'} conversas vazias (${vaziasN})</button></div>` : ''}</div>${atual ? painelChat(atual) : '<div class="chat"><div class="vazio" style="margin:auto">Escolha uma conversa à esquerda.</div></div>'}</div>`,
      depois() { const m = $('.msgs'); if (m) m.scrollTop = m.scrollHeight; },
    };
  },

  // ----- Fila de emissão -----
  fila() {
    const fila = pendentes().sort((a, b) => (b.urg - a.urg) || (b.dias - a.dias));
    const ajustes = NOTAS.filter(n => n.ajuste);
    const hoje = NOTAS.filter(n => n.emitidaHoje).length;
    const linhas = fila.map(n => `<tr><td style="width:58px">${caixaDias(n)}</td><td><b>${esc(n.cli)}</b> ${n.urg ? '<span class="pill pr">URGENTE</span>' : ''}<div class="mut" style="font-size:11.5px">${n.prot} · pedido por ${P[n.sol].nome}</div></td><td class="r" style="white-space:nowrap">${brl(n.valor)}</td><td class="r"><button class="btn s p" data-a="emitir" data-v="${n.id}">Emitir</button></td></tr>`).join('') || '<tr><td colspan="4"><div class="vazio">Fila zerada. Nenhuma nota esperando emissão. 🎉</div></td></tr>';
    const aj = ajustes.map(n => `<div style="border:1px solid #F3DDA8;background:#FFFBF0;border-radius:10px;padding:10px 12px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(n.cli)}</b><span class="pill pa">${n.status}</span></div><div class="mut" style="font-size:12px;margin:3px 0 8px">${n.prot} · ${P[n.ajusteDe].nome}: “${esc(n.ajuste)}”</div><button class="btn s" data-a="resolverAjuste" data-v="${n.id}">Marcar ajuste como respondido</button></div>`).join('') || '<div class="mut" style="font-size:12.5px">Nenhum pedido de ajuste aberto. Peça um ajuste na tela de Notas fiscais para ver como chega aqui.</div>';
    return {
      titulo: 'Fila de emissão', sub: 'Urgentes primeiro, depois as que esperam há mais tempo',
      corpo: `<div class="kpis">${kpi('Urgentes', fila.filter(n => n.urg).length, 'na fila agora', 'dn')}${kpi('Atrasadas (+3 dias)', fila.filter(n => n.dias > 3 && !n.urg).length, 'sem contar as urgentes')}${kpi('Na fila', fila.length, 'aguardando emissão')}${kpi('Emitidas nesta sessão', hoje, 'nesta demonstração', 'up')}</div>
      <div class="row" style="align-items:flex-start"><div class="card grow"><h3>Fila <small>clique em Emitir para lançar o número e anexar o PDF</small></h3><div class="tw"><table class="t"><tbody>${linhas}</tbody></table></div></div>
      <div class="card painel" style="width:340px"><h3>Pedidos de ajuste <small>${ajustes.length}</small></h3>${aj}</div></div>`,
    };
  },

  // ----- Protocolos de plantão -----
  plantao() {
    const p = PROTS.find(x => x.id === S.prot) || PROTS[0];
    const pill = s => ({ Assinado: 'pg', Recebido: 'pb', Pendente: 'pa' }[s]);
    const linhas = PROTS.map(x => `<tr style="cursor:pointer;${x.id === p.id ? 'background:#F0FAF5' : ''}" data-a="prot" data-v="${x.id}"><td><b>${x.id}</b><div class="mut" style="font-size:11.5px">${x.un}</div></td><td>${P[x.resp].nome}</td><td>${x.turno}</td><td class="r"><span class="pill ${pill(x.status)}">${x.status}</span></td></tr>`).join('');
    const podeReceber = p.status === 'Assinado' && (S.perfil === 'admin' || U().id === p.para || S.perfil === 'gestor');
    return {
      titulo: 'Protocolos de plantão', sub: 'Passagem de turno entre as equipes, com assinatura eletrônica',
      dir: '<button class="btn p" data-a="novoProt">+ Novo protocolo</button>',
      corpo: `<div class="card"><h3>Protocolos <small>clique para ver os detalhes</small></h3><div class="tw"><table class="t"><thead><tr><th>Protocolo</th><th>Responsável</th><th>Turno</th><th class="r">Status</th></tr></thead><tbody>${linhas}</tbody></table></div></div>
      <div class="card"><h3>${p.id} · Passagem de plantão <span class="pill ${pill(p.status)}">${p.status}</span></h3>
      <div class="tw"><table class="t"><tbody><tr><td class="mut" style="width:140px">Ocorrências</td><td>${esc(p.ocorr)}</td></tr><tr><td class="mut">Materiais</td><td>${esc(p.mat)}</td></tr><tr><td class="mut">Veículos</td><td>${esc(p.vei)}</td></tr><tr><td class="mut">Entregue para</td><td>${P[p.para].nome}</td></tr></tbody></table></div>
      <div style="display:flex;gap:16px;align-items:center;margin-top:14px;flex-wrap:wrap">${p.sel ? `<div style="width:180px"><div style="height:80px;border:1px solid var(--line);border-radius:10px;background:#FAFBFA;display:flex;align-items:center;justify-content:center;overflow:hidden">${p.ass ? `<img src="${p.ass}" alt="Assinatura" style="max-width:100%;max-height:76px">` : ASS_PADRAO}</div><div class="mut" style="font-size:11px;margin-top:5px;text-align:center">Assinatura desenhada na tela</div></div>${selo(P[p.resp].nome, p.un, p.sel.data, p.sel.hora)}` : '<div class="mut">Aguardando a assinatura de quem sai do turno.</div>'}</div>
      ${podeReceber ? `<div style="margin-top:14px"><button class="btn p" data-a="receber" data-v="${p.id}">Confirmar recebimento do plantão</button></div>` : ''}</div>`,
    };
  },

  // ----- Meu planejamento -----
  plan() {
    const u = U().id;
    S.planVisto[u] = true;
    const minhas = TAREFAS.filter(t => S.planFiltro === 'minhas' ? t.dono === u : t.comp.includes(u));
    const cols = ['A fazer', 'Fazendo', 'Feito'].map((nome, ci) => {
      const ts = minhas.filter(t => t.col === ci);
      const cards = ts.map(t => { const pessoas = [t.dono, ...t.comp].map(id => `<span style="margin-left:-6px;border:2px solid #1B2B25;border-radius:50%;display:inline-flex">${av(P[id], 22)}</span>`).join(''); const cor = TAGS[t.tag] || '#35D399';
        return `<div class="kcard ${ci === 2 ? 'feito' : ''}"><div class="t">${esc(t.t)}</div><div style="display:flex;align-items:center;gap:6px;margin-top:9px;flex-wrap:wrap"><span style="font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:10px;background:${cor}26;color:${cor}">${esc(t.tag)}</span><span style="font-size:11px;color:#7F918A">${esc(t.data)}</span><span style="margin-left:auto;display:flex;padding-left:6px">${pessoas}</span></div>
        <div style="margin-top:9px;display:flex;gap:6px">${ci < 2 ? `<button class="kmove" data-a="mover" data-v="${t.id}">${ci === 0 ? 'Começar →' : 'Concluir ✓'}</button>` : `<button class="kmove" data-a="reabrir" data-v="${t.id}">Reabrir</button>`}</div></div>`; }).join('') || '<div style="font-size:12px;color:#5F7169;padding:8px 2px">Nada por aqui.</div>';
      return `<div class="kcol"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><b style="font-size:13.5px">${nome}</b><span style="font-size:12px;color:#7F918A">${ts.length}</span></div>${cards}</div>`;
    }).join('');
    const chip = (k, r) => `<button class="fchip" style="${S.planFiltro === k ? 'background:#35D399;border-color:#35D399;color:#0E1A16' : 'background:transparent;color:#B9C6C0;border-color:#2C4038'}" data-a="planFiltro" data-v="${k}">${r}</button>`;
    return {
      escuro: true, titulo: 'Meu planejamento', sub: 'Espaço privado: gestores não veem as tarefas da equipe',
      dir: '<button class="btn p" data-a="novaTarefa">+ Nova tarefa</button>',
      corpo: `<div class="chips">${chip('minhas', 'Minhas')}${chip('comp', 'Compartilhadas comigo')}</div><div class="kan">${cols}</div>`,
    };
  },

  // ----- Importação comercial -----
  imp() {
    const card = (k, t, s, cor) => { const st = S.imp[k]; return `<div class="card grow"><div style="display:flex;gap:10px;align-items:center"><span style="width:38px;height:38px;border-radius:9px;background:${cor}22;color:${cor};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:10.5px">XLSX</span><div><b>${t}</b><div class="mut" style="font-size:12px">${s}</div></div></div>
      ${st && st.rodando ? `<div style="margin-top:14px"><div style="display:flex;justify-content:space-between;font-size:12px" class="mut"><span>Gravando em lotes de 500…</span><span>${st.feito} de ${st.total}</span></div><div class="prog" style="height:10px;margin-top:5px"><b style="width:${st.feito / st.total * 100}%"></b></div></div>`
        : `<button class="btn" style="width:100%;margin-top:14px;height:auto;padding:16px;border-style:dashed;flex-direction:column" data-a="simularImp" data-v="${k}"><span>Simular importação de ${t.toLowerCase()}</span><span class="mut" style="font-size:11px;font-weight:500">nenhum arquivo é enviado</span></button>`}</div>`; };
    const r = S.imp.resultado;
    const res = r ? `<div class="card"><h3>${r.titulo} <span class="pill ${r.avisos ? 'pa' : 'pg'}">${r.avisos ? r.avisos + ' avisos' : 'concluída'}</span></h3>
      <div class="kpis">${kpi('Linhas lidas', num(r.lidas))}${kpi('Gravadas', num(r.grav), '', 'up')}${kpi('Linhas vazias ignoradas', num(r.vazias))}${kpi('Contrato não encontrado', num(r.avisos), r.avisos ? 'ver lista ao lado' : 'nenhum', r.avisos ? 'dn' : 'up')}</div>
      <div class="row" style="margin-top:12px"><div class="grow"><table class="t"><tbody><tr><td><span class="pill pg">✓</span></td><td>Datas convertidas (dd/mm/aaaa, número do Excel ou texto)</td></tr><tr><td><span class="pill pg">✓</span></td><td>${r.tipo === 'vendas' ? 'Vendas do mês substituídas, sem duplicar o mês' : 'Base de contratos atualizada'}</td></tr><tr><td><span class="pill pg">✓</span></td><td>Valores com vírgula e ponto lidos corretamente</td></tr>${r.avisos ? `<tr><td><span class="pill pa">!</span></td><td>${r.avisos} vendas puladas: o contrato ainda não está na base</td></tr>` : ''}</tbody></table></div>
      ${r.avisos ? `<div class="painel" style="width:230px;font-family:ui-monospace,monospace;font-size:12px;line-height:1.9;color:#46534E">${r.lista.join(' · ')}</div>` : ''}</div></div>` : '';
    const hist = HIST_IMP.map(([t, s]) => `<tr><td>${t}</td><td class="r"><span class="pill ${s === 'ok' ? 'pg' : 'pa'}">${s}</span></td></tr>`).join('');
    return {
      titulo: 'Importação comercial', sub: 'Contratos e vendas que alimentam os painéis comerciais. Os leads têm importação própria.',
      corpo: `<div class="row">${card('contratos', 'Contratos', 'Base completa de contratos', '#0F8A5F')}${card('vendas', 'Vendas', 'Vendas do mês, por vendedor', '#2563EB')}<div class="card painel" style="width:280px"><h3>Últimas importações</h3><table class="t"><tbody>${hist}</tbody></table></div></div>${res}`,
    };
  },

  // ----- Configurações -----
  conf() {
    return {
      titulo: 'Configurações', sub: 'Senha pessoal e preferências',
      corpo: `<div class="row" style="align-items:flex-start"><div class="card grow" style="max-width:460px"><h3>Trocar senha</h3>
      <label class="lb" for="s1">Nova senha</label><input id="s1" class="inp" type="password" data-i="senha" autocomplete="new-password" placeholder="Digite uma senha de teste">
      <label class="lb" for="s2">Confirmar senha</label><input id="s2" class="inp" type="password" data-i="senha" autocomplete="new-password">
      <div id="regras" style="font-size:12.5px;margin-top:12px;line-height:1.9">${regrasSenha('', '')}</div>
      <button class="btn p" style="margin-top:12px;width:100%" data-a="salvarSenha">Salvar nova senha</button>
      <p class="mut" style="font-size:11.5px;margin-top:10px">Demonstração: nenhuma senha é enviada ou guardada.</p></div>
      <div class="card grow"><h3>Novidades</h3><p class="mut" style="font-size:13px;line-height:1.55">No sistema real, o tour de novidades aparece no primeiro acesso do dia depois de cada atualização e aponta, passo a passo, o que mudou.</p>
      ${pode('notas') ? '<button class="btn" style="margin-top:12px" data-a="tour">Ver o tour de novidades</button>' : '<p class="mut" style="font-size:12.5px;margin-top:10px">O tour atual fala do módulo de notas fiscais, que o perfil Marketing não acessa.</p>'}
      <h3 style="margin-top:20px">Sobre esta demonstração</h3><p class="mut" style="font-size:13px;line-height:1.55">O Connect+ real usa Supabase (PostgreSQL), com permissões por perfil aplicadas no próprio banco. Esta versão roda só no navegador, com dados fictícios, para mostrar as telas e os fluxos sem expor nenhuma informação.</p></div></div>`,
    };
  },
};

// ---------- telas do vendedor: só os próprios números ----------
const METAS_IND = [['Plano Família', .41, 16, 18, 21], ['Plano Essencial', .31, 12, 14, 16], ['Plano Pet', .17, 6, 7, 8], ['Serviços avulsos', .11, 4, 5, 6]];
function metasVendedor() {
  const eu = U().id, minhas = vendas(S.mes).find(x => x.id === eu), ant = S.mes > 0 ? vendas(S.mes - 1).find(x => x.id === eu) : null;
  const r = rng(60 + S.mes);
  const prods = METAS_IND.map(([n, p, a, b, c]) => { const v = Math.max(0, Math.round(minhas.q * p * (.92 + r() * .16))); return [n, v, a, b, c]; });
  const fx = prods.map(([, v, a, b, c]) => faixa(v, a, b, c));
  const [d1, c1] = variacao(minhas.q, ant && ant.q);
  const cards = prods.map(([n, v, a, b, c], i) => {
    const mx = c * 1.15, f = fx[i];
    const pill = ['<span class="pill pn">abaixo da F1</span>', '<span class="pill pb">faixa 1</span>', '<span class="pill pa">faixa 2</span>', '<span class="pill pg">faixa 3</span>'][f];
    const falta = f < 3 ? `faltam <b>${[a, b, c][f] - v}</b> para a F${f + 1}` : '<b class="up">faixa máxima atingida</b>';
    return `<div class="card"><h3>${n} ${pill}</h3><div style="font-size:28px;font-weight:700;letter-spacing:-.02em">${v} <span class="mut" style="font-size:13px;font-weight:500">contratos</span></div>
    <div class="prog" style="margin-top:12px"><b style="width:${Math.min(v / mx, 1) * 100}%"></b><i style="left:${a / mx * 100}%"></i><i style="left:${b / mx * 100}%"></i><i style="left:${c / mx * 100}%"></i></div>
    <div style="display:flex;justify-content:space-between;margin-top:7px;font-size:12px"><span class="mut">${falta}</span><span style="color:#8A9690;font-size:11px">F1 ${a} · F2 ${b} · F3 ${c}</span></div></div>`;
  }).join('');
  return {
    titulo: 'Minhas metas', sub: `Metas individuais de ${MESES[S.mes].toLowerCase()}, calculadas só com as suas vendas`, dir: selMes('mes', S.mes),
    corpo: `<div class="kpis">${kpi('Meus contratos no mês', minhas.q, d1, c1)}${kpi('Valor vendido', mil(minhas.v))}${kpi('Indicadores na F3', `${fx.filter(x => x === 3).length} de 4`, 'faixa máxima', 'up')}${kpi('Abaixo da F1', fx.filter(x => x === 0).length, fx.some(x => x === 0) ? 'precisam de atenção' : 'nenhum', fx.some(x => x === 0) ? 'dn' : 'up')}</div>
    <div class="g2">${cards}</div>
    <div class="card mut" style="font-size:12.5px">Cada vendedor vê só as próprias metas. As metas da equipe e as faixas de prêmio dos gestores ficam visíveis apenas para gestores e admin.</div>`,
  };
}
function retVendedor() {
  const eu = U().id, hist = [0, 1, 2].map(m => ({ m, ...retencao(m).find(x => x.id === eu) }));
  const atual = hist[S.mes], ant = S.mes > 0 ? hist[S.mes - 1] : null;
  const cor = r => r >= 90 ? ['pg', '#0F8A5F'] : r >= 85 ? ['pa', '#D69E2E'] : ['pr', '#C2413B'];
  const linhas = hist.slice().reverse().map(h => { const [p, c] = cor(h.ret); return `<tr style="${h.m === S.mes ? 'background:#F0FAF5' : ''}"><td><b>${MESES[h.m]}</b></td><td class="r">${h.vend}</td><td class="r">${h.vend - h.canc}</td><td class="r">${h.canc}</td><td style="width:170px"><div class="prog"><b style="width:${h.ret}%;background:${c}"></b></div></td><td class="r"><span class="pill ${p}">${pct(h.ret)}</span></td></tr>`; }).join('');
  const dif = ant ? atual.ret - ant.ret : null;
  return {
    titulo: 'Minha retenção', sub: 'Quantos dos seus clientes continuam ativos depois da venda', dir: selMes('mes', S.mes),
    corpo: `<div class="kpis">${kpi('Contratos que vendi', atual.vend, 'em ' + MESES[S.mes].toLowerCase())}${kpi('Ativos', atual.vend - atual.canc, 'pagando normalmente', 'up')}${kpi('Cancelados', atual.canc, 'depois da venda', 'dn')}${kpi('Minha retenção', pct(atual.ret), dif === null ? 'meta: 90%' : `${dif >= 0 ? '▲' : '▼'} ${pct(Math.abs(dif)).replace('%', ' p.p.')} vs. mês anterior · meta 90%`, atual.ret >= 90 ? 'up' : 'dn')}</div>
    <div class="card"><h3>Minha retenção mês a mês <small>conta só os contratos vendidos em cada mês</small></h3><div class="tw"><table class="t"><thead><tr><th>Mês da venda</th><th class="r">Vendidos</th><th class="r">Ativos</th><th class="r">Cancelados</th><th>Retenção</th><th></th></tr></thead><tbody>${linhas}</tbody></table></div></div>
    <div class="card mut" style="font-size:12.5px">Cada vendedor vê só a própria retenção. A retenção de toda a equipe fica visível para gestores e admin.</div>`,
  };
}

// ---------- pedaços reutilizados ----------
function caixaDias(n) {
  if (n.status === 'Emitida') return '<span class="dias" style="background:#E3F3EB;color:#0F8A5F">✓</span>';
  const [bg, c] = n.urg || n.dias > 3 ? ['#FBE6E4', '#C2413B'] : n.dias > 1 ? ['#FDF3DC', '#B7791F'] : ['#E3F3EB', '#0F8A5F'];
  return `<span class="dias" style="background:${bg};color:${c}">${n.dias}<small>${n.dias === 1 ? 'dia' : 'dias'}</small></span>`;
}
function painelNota(n) {
  const hist = [...n.hist, ...(n.status === 'Pendente' ? [['hoje', `Aguardando emissão há ${n.dias} ${n.dias === 1 ? 'dia' : 'dias'}`, '#C2413B']] : [])]
    .map(([d, t, c]) => `<div style="display:flex;gap:8px;margin-bottom:8px;font-size:12.5px"><span style="width:9px;height:9px;border-radius:50%;background:${c};margin-top:4px;flex:none"></span><b style="width:44px;flex:none">${d}</b><span class="mut">${esc(t)}</span></div>`).join('');
  return `<div class="card painel" style="width:340px;flex:none"><div style="display:flex;justify-content:space-between;gap:8px"><div><b style="font-size:14.5px">${esc(n.cli)}</b><div class="mut" style="font-size:12px">${n.prot} · cliente #${n.idc}</div></div><span class="pill ${n.status === 'Emitida' ? 'pg' : 'pa'}" style="align-self:flex-start">${n.status}</span></div>
  <table class="t" style="margin-top:8px"><tbody><tr><td class="mut">CPF</td><td class="r">${n.cpf}</td></tr><tr><td class="mut">Produto</td><td class="r">${n.prod}</td></tr><tr><td class="mut">Valor</td><td class="r">${brl(n.valor)}</td></tr><tr><td class="mut">Solicitante</td><td class="r">${P[n.sol].nome}</td></tr>${n.num ? `<tr><td class="mut">Nº da nota</td><td class="r">${n.num}</td></tr>` : ''}</tbody></table>
  <div style="font-size:10.5px;font-weight:700;letter-spacing:.07em;color:#7A8781;margin:13px 0 8px">HISTÓRICO</div>${hist}
  <button class="btn p" style="width:100%;margin-top:8px" data-a="falar" data-v="${n.id}">Falar com o financeiro</button>
  <div style="display:flex;gap:8px;margin-top:8px"><button class="btn grow" data-a="pdf" ${n.status !== 'Emitida' ? 'disabled title="Disponível depois da emissão"' : ''}>PDF</button><button class="btn grow" data-a="ajuste" data-v="${n.id}">Solicitar ajustes</button></div></div>`;
}
function painelChat(c) {
  const n = notaDe(c), u = U().id;
  const participa = c.part.includes(u) || ehFin();
  const quem = c.part.map(p => P[p].nome.split(' ')[0]).join(', ');
  let banner = '';
  if (c.pedido && ehFin()) banner = `<div style="margin:12px 16px 0;background:#FDF3DC;border:1px solid #F3DDA8;border-radius:10px;padding:10px 12px;display:flex;align-items:center;gap:10px;font-size:12.5px;flex-wrap:wrap"><span>📢 <b>${P[c.pedido].nome}</b> pediu para participar desta conversa.${c.status === 'encerrada' ? ' Aceitar reabre a conversa.' : ''}</span><span style="margin-left:auto;display:flex;gap:6px"><button class="btn s p" data-a="aceitar">${c.status === 'encerrada' ? 'Aceitar e reabrir' : 'Aceitar'}</button><button class="btn s" data-a="recusar">Recusar</button></span></div>`;
  else if (c.pedido) banner = `<div style="margin:12px 16px 0;background:#FDF3DC;border-radius:10px;padding:9px 12px;font-size:12.5px">📢 ${P[c.pedido].nome} pediu para participar. Aguardando o financeiro.</div>`;
  const msgs = c.msgs.map(m => m.sis ? `<div class="b-sis">${esc(m.sis)}</div>` : m.de === u ? `<div class="b-eu">${esc(m.t)}<div style="font-size:10px;opacity:.75;text-align:right;margin-top:3px">${m.h} ✓✓</div></div>`
    : `<div class="b-ou"><div class="mut" style="font-size:11px;margin:0 0 3px 4px">${P[m.de].nome}${m.de === 'ks' ? ' · Financeiro' : ''}</div><div class="bb">${esc(m.t)}<div class="mut" style="font-size:10px;margin-top:3px">${m.h}</div></div></div>`).join('') || '<div class="b-sis">Ainda não há mensagens nesta conversa.</div>';
  let rodape;
  if (c.status === 'encerrada') rodape = `<div class="mut" style="font-size:12.5px">Conversa encerrada.</div>${ehFin() ? '<button class="btn s" style="margin-left:auto" data-a="reabrirConv">Reabrir</button>' : ''}`;
  else if (!participa) rodape = c.pedido === u ? '<div class="mut" style="font-size:12.5px">Pedido enviado. Aguardando o financeiro aceitar.</div>' : `<div class="mut" style="font-size:12.5px">Esta conversa é de ${quem}.</div><button class="btn s p" style="margin-left:auto" data-a="pedirParticipar">Pedir para participar</button>`;
  else rodape = `<input id="msg" class="inp" style="border-radius:20px" placeholder="Digite sua mensagem..." autocomplete="off"><button class="btn p" style="border-radius:20px" data-a="enviar">Enviar</button>`;
  return `<div class="chat"><div style="background:#fff;border-bottom:1px solid var(--line);padding:12px 16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">${av(P['ks'], 34)}<div class="grow"><b>${esc(n.cli)}</b><div class="mut" style="font-size:12px">${n.prot} · <span style="color:${n.status === 'Emitida' ? '#0F8A5F' : '#C2413B'};font-weight:600">${n.status}</span> · participantes: ${quem}${c.part.includes('ks') ? '' : ', Karina'}</div></div><button class="btn s" data-a="verNota" data-v="${n.id}">Ver nota</button>${ehFin() && c.status === 'ativa' ? '<button class="btn s" data-a="encerrar">Encerrar</button>' : ''}</div>
  ${banner}<div class="msgs">${msgs}</div><div style="background:#fff;border-top:1px solid var(--line);padding:11px 16px;display:flex;gap:8px;align-items:center">${rodape}</div></div>`;
}
const ASS_PADRAO = '<svg width="150" height="56" viewBox="0 0 150 56"><path d="M6 40 C 14 12, 26 8, 28 30 C 30 46, 40 46, 46 26 C 50 14, 56 14, 58 30 C 60 42, 70 40, 76 24 L 80 40 C 86 20, 96 18, 98 34 C 100 44, 112 40, 118 28 C 122 20, 132 22, 144 18" fill="none" stroke="#1F2C27" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function idVerificacao(nome, un, data, hora) {
  const base = `${nome}|${un}|${data}|${hora}`; let h = 0;
  for (let i = 0; i < base.length; i++) { h = ((h << 5) - h) + base.charCodeAt(i); h |= 0; }
  const x = Math.abs(h).toString(16).toUpperCase().padStart(8, '0');
  return `${x.slice(0, 4)}-${x.slice(4, 8)}-${x.slice(0, 4)}-${x.slice(4, 8)}`;
}
function selo(nome, un, data, hora) {
  return `<div style="width:380px;max-width:100%;border:2px solid #16a34a;background:#fff;font-family:Arial,sans-serif"><div style="background:#16a34a;color:#fff;font-size:11px;font-weight:700;padding:6px 10px">✓&nbsp; ASSINATURA ELETRÔNICA</div>
  <div style="padding:10px 12px 12px;position:relative"><div style="display:flex;align-items:center;gap:7px;font-weight:800;font-size:15px"><span style="width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,#19B57C,#0B6B4A);color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px">C</span><span>Connect<span style="color:#16a34a">+</span></span></div>
  <div style="font-weight:700;font-size:15px;margin-top:8px">${esc(nome)}</div><div style="color:#16a34a;font-weight:700;font-size:11px">${esc(un)}</div><div style="color:#64748b;font-size:11px;margin-top:2px">Assinado em ${data} às ${hora}</div><div style="color:#94a3b8;font-size:10px;font-family:monospace;margin-top:3px">ID: ${idVerificacao(nome, un, data, hora)}</div>
  <div style="position:absolute;right:14px;top:20px;text-align:center"><div style="width:48px;height:48px;border-radius:50%;border:2px solid #16a34a;background:#f0fdf4;display:flex;align-items:center;justify-content:center;color:#16a34a;font-size:22px;font-weight:800">✓</div><div style="color:#16a34a;font-weight:700;font-size:10px;margin-top:3px">VÁLIDO</div></div></div></div>`;
}
function regrasSenha(a, b) {
  const r = [[a.length >= 8, 'Pelo menos 8 caracteres'], [/[a-zA-Z]/.test(a) && /\d/.test(a), 'Letras e números'], [a.length > 0 && a === b, 'As duas senhas iguais']];
  return r.map(([ok, t]) => `<div style="color:${ok ? '#0F8A5F' : '#8A9690'}">${ok ? '✓' : '○'} ${t}</div>`).join('');
}

/* =====================================================================
   Modais e avisos
   ===================================================================== */
function modal(html) { $('#modal').innerHTML = `<div class="modal-bg" data-a="fecharFundo"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`; const f = $('#modal input, #modal textarea, #modal select'); if (f) f.focus(); }
const fechar = () => { $('#modal').innerHTML = ''; };
const tituloModal = t => `<h2>${t}<button data-a="fechar" aria-label="Fechar" class="mut" style="font-size:18px;line-height:1">✕</button></h2>`;
let tToast;
function aviso(t) { const el = $('#toast'); el.innerHTML = `<div class="toast">${t}</div>`; clearTimeout(tToast); tToast = setTimeout(() => { el.innerHTML = ''; }, 3200); }

/* =====================================================================
   Ações
   ===================================================================== */
function ir(pag) {
  if (!pode(pag)) pag = PERFIS[S.perfil].pags[0];
  S.pag = pag; S.menu = false; render();
  const b = $('.body'); if (b) b.scrollTop = 0;
}
function entrar(perfil) {
  S.perfil = perfil; S.notaSel = null; S.conv = null; S.solic = ''; S.busca = '';
  const atual = S.pag && pode(S.pag) ? S.pag : PERFIS[perfil].pags[0];
  S.pag = atual; render();
  if (pode('notas') && !ler('tourVisto')) setTimeout(() => iniciarTour(), 700);
}

const ACOES = {
  entrar: el => entrar(el.dataset.v),
  sair: () => { pararTour(); S.perfil = null; S.pag = null; render(); },
  menu: () => { S.menu = !S.menu; render(); },
  ir: el => ir(el.dataset.v),
  tri: el => { S.tri = +el.dataset.v; render(); },
  aba: el => { S.aba = el.dataset.v; S.notaSel = null; S.solic = ''; render(); },
  urg: () => { S.urg = !S.urg; render(); },
  limpar: () => { S.urg = false; S.solic = ''; S.busca = ''; render(); },
  nota: el => { const id = +el.dataset.v; S.notaSel = S.notaSel === id ? null : id; render(); },
  pdf: () => aviso('Demonstração: aqui abriria o PDF da nota.'),
  falar: el => {
    const id = +el.dataset.v; let c = CONVS.find(x => x.nota === id);
    if (!c) { const n = NOTAS.find(x => x.id === id); c = { id: proxConv++, nota: id, status: 'ativa', naoLidas: 0, part: [n.sol, 'ks'], msgs: [] }; CONVS.unshift(c); S.vazias = true; }
    if (!pode('conv')) return aviso('Este perfil não acessa as conversas.');
    S.conv = c.id; c.naoLidas = 0; ir('conv');
  },
  verNota: el => { const n = NOTAS.find(x => x.id === +el.dataset.v); if (n.ajuste) return aviso('Esta nota está em ajuste e saiu da lista até o financeiro responder.'); S.aba = n.status === 'Emitida' ? 'downloads' : 'pendentes'; S.notaSel = n.id; S.busca = ''; S.urg = false; S.solic = ''; ir('notas'); },
  ajuste: el => {
    const n = NOTAS.find(x => x.id === +el.dataset.v);
    modal(`${tituloModal('Solicitar ajuste')}<p class="mut" style="font-size:12.5px;margin-top:4px">${esc(n.cli)} · ${n.prot} · <b style="color:${n.status === 'Emitida' ? '#0F8A5F' : '#B7791F'}">${n.status}</b></p>
    ${n.status !== 'Emitida' ? '<div style="margin-top:12px;background:#FDF3DC;color:#8A5A12;border-radius:8px;padding:8px 10px;font-size:12px">ℹ️ Esta nota ainda não foi emitida. O financeiro verá o ajuste antes de emitir.</div>' : ''}
    <label class="lb" for="motivo">Motivo da solicitação</label><textarea id="motivo" class="inp" rows="4" maxlength="500" placeholder="Descreva o que precisa ser ajustado..."></textarea>
    <p class="mut" style="font-size:11.5px;margin-top:8px">Depois de enviado, a nota sai da lista até o financeiro responder.</p>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="enviarAjuste" data-v="${n.id}">Enviar</button></div>`);
  },
  enviarAjuste: el => {
    const m = $('#motivo').value.trim(); if (!m) return aviso('Escreva o motivo do ajuste.');
    const n = NOTAS.find(x => x.id === +el.dataset.v), a = agora();
    n.ajuste = m; n.ajusteDe = U().id; n.hist.push([a.curta, `Ajuste pedido por ${U().nome}`, '#B7791F']);
    S.notaSel = null; fechar(); render();
    aviso(`Pedido de ajuste enviado. ${ehFin() ? 'Veja em Fila de emissão › Pedidos de ajuste.' : 'O financeiro vai analisar.'}`);
  },
  resolverAjuste: el => { const n = NOTAS.find(x => x.id === +el.dataset.v), a = agora(); n.ajuste = null; n.hist.push([a.curta, 'Ajuste respondido pelo financeiro', '#2563EB']); render(); aviso('Ajuste respondido. A nota voltou para a lista.'); },
  novaNota: () => modal(`${tituloModal('Solicitar nota fiscal')}<label class="lb" for="nn-cli">Nome do cliente</label><input id="nn-cli" class="inp" placeholder="Ex.: Maria Silva (fictício)">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="lb" for="nn-prod">Produto</label><select id="nn-prod" class="inp">${PRODUTOS.map(p => `<option>${p[0]}</option>`).join('')}</select></div><div><label class="lb" for="nn-val">Valor (R$)</label><input id="nn-val" class="inp" inputmode="decimal" value="489,90"></div></div>
    <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:13px"><input id="nn-urg" type="checkbox"> Atendimento presencial / urgente</label>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="criarNota">Enviar pedido</button></div>`),
  criarNota: () => {
    const cli = $('#nn-cli').value.trim(); if (!cli) return aviso('Informe o nome do cliente.');
    const valor = parseFloat($('#nn-val').value.replace(/\./g, '').replace(',', '.')) || 0, a = agora(), u = U();
    const sol = VEND.includes(u.id) ? u.id : 'bt';
    const n = { id: Date.now(), prot: `NF-2026-0${proxNota++}`, cli, idc: String(58300 + proxNota), cpf: '***.000.***-**', prod: $('#nn-prod').value, valor, sol, dias: 0, urg: $('#nn-urg').checked, status: 'Pendente', hist: [[a.curta, `Solicitada por ${u.nome}${sol !== u.id ? ' (em nome de ' + P[sol].nome + ')' : ''}`, '#0F8A5F']] };
    NOTAS.push(n); S.aba = 'pendentes'; S.notaSel = n.id; fechar(); render(); aviso('Pedido enviado. Ele já aparece na fila do financeiro.');
  },
  // conversas
  convFiltro: el => { S.convFiltro = el.dataset.v; render(); },
  vazias: () => { S.vazias = !S.vazias; render(); },
  abrirConv: el => { const c = CONVS.find(x => x.id === +el.dataset.v); S.conv = c.id; c.naoLidas = 0; render(); },
  enviar: () => { const i = $('#msg'), t = i && i.value.trim(); if (!t) return; const c = CONVS.find(x => x.id === S.conv); c.msgs.push({ de: U().id, t, h: agora().hora }); render(); const m = $('#msg'); if (m) m.focus(); respostaAuto(c); },
  aceitar: () => { const c = CONVS.find(x => x.id === S.conv), p = c.pedido; c.part.push(p); c.pedido = null; const reab = c.status === 'encerrada'; c.status = 'ativa'; c.msgs.push({ sis: `✅ ${P[p].nome} foi adicionada à conversa${reab ? ', que foi reaberta' : ''}` }); render(); },
  recusar: () => { const c = CONVS.find(x => x.id === S.conv); c.msgs.push({ sis: `❌ Pedido de ${P[c.pedido].nome} recusado` }); c.pedido = null; render(); },
  pedirParticipar: () => { const c = CONVS.find(x => x.id === S.conv); c.pedido = U().id; c.msgs.push({ sis: `📢 ${U().nome} solicitou participação nesta conversa` }); render(); aviso('Pedido enviado. Troque para o perfil Financeiro para aceitar.'); },
  encerrar: () => { const c = CONVS.find(x => x.id === S.conv); c.status = 'encerrada'; c.msgs.push({ sis: 'Conversa encerrada pelo financeiro' }); render(); },
  reabrirConv: () => { const c = CONVS.find(x => x.id === S.conv); c.status = 'ativa'; c.msgs.push({ sis: 'Conversa reaberta pelo financeiro' }); render(); },
  // fila
  emitir: el => { const n = NOTAS.find(x => x.id === +el.dataset.v), a = agora();
    modal(`${tituloModal('Emitir nota fiscal')}<p class="mut" style="font-size:12.5px;margin-top:4px">${esc(n.cli)} · ${n.prot} · ${brl(n.valor)}</p>
    <label class="lb" for="en-num">Número da nota</label><input id="en-num" class="inp" value="000.184.${400 + Math.floor(Math.random() * 99)}">
    <label class="lb" for="en-data">Data de emissão</label><input id="en-data" class="inp" value="${a.data}">
    <div style="display:flex;gap:8px;margin-top:12px"><button id="en-pdf" class="btn grow" style="height:58px;border-style:dashed;flex-direction:column" data-a="anexar"><b>Anexar PDF</b><span class="mut" style="font-size:11px">obrigatório</span></button><button class="btn grow" style="height:58px;border-style:dashed;flex-direction:column" data-a="anexar"><b>XML</b><span class="mut" style="font-size:11px">opcional</span></button></div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="confirmarEmissao" data-v="${n.id}">Confirmar emissão</button></div>`); },
  anexar: el => { el.style.borderColor = '#9ED9BF'; el.style.background = '#F0FAF5'; el.dataset.ok = '1'; el.querySelector('span').textContent = 'arquivo de exemplo anexado'; },
  confirmarEmissao: el => {
    if (!$('#en-pdf').dataset.ok) return aviso('Anexe o PDF da nota (clique em “Anexar PDF”).');
    const n = NOTAS.find(x => x.id === +el.dataset.v), a = agora();
    n.status = 'Emitida'; n.num = $('#en-num').value; n.emissao = a.curta; n.emitidaHoje = true; n.hist.push([a.curta, `Nota emitida por ${U().nome}`, '#0F8A5F']);
    const c = CONVS.find(x => x.nota === n.id); if (c) c.msgs.push({ sis: `✅ Nota emitida (nº ${n.num}). O PDF está em Downloads.` });
    fechar(); render(); aviso(`Nota emitida. ${P[n.sol].nome} já pode baixar o PDF em Downloads.`);
  },
  // plantão
  prot: el => { S.prot = el.dataset.v; render(); },
  receber: el => { const p = PROTS.find(x => x.id === el.dataset.v); p.status = 'Recebido'; render(); aviso('Recebimento confirmado. O protocolo fica registrado.'); },
  novoProt: () => {
    modal(`${tituloModal('Novo protocolo de plantão')}<label class="lb" for="np-oc">Ocorrências do turno</label><textarea id="np-oc" class="inp" rows="3">2 atendimentos concluídos, nenhuma pendência</textarea>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="lb" for="np-un">Unidade</label><select id="np-un" class="inp"><option>Unidade Centro</option><option>Unidade Norte</option><option>Unidade Sul</option></select></div><div><label class="lb" for="np-para">Entregar para</label><select id="np-para" class="inp">${['gr', 'jp', 'hs', 'dm'].filter(x => x !== U().id).map(x => `<option value="${x}">${P[x].nome}</option>`).join('')}</select></div></div>
    <label class="lb">Assine no quadro abaixo (mouse ou dedo)</label><canvas id="ass" width="400" height="130" style="width:100%;height:130px;border:1.5px dashed #CDD5CF;border-radius:10px;background:#FAFBFA;touch-action:none;cursor:crosshair"></canvas>
    <div style="display:flex;justify-content:space-between;margin-top:4px"><button class="btn s" data-a="limparAss">Limpar assinatura</button><span class="mut" style="font-size:11.5px">o horário usa o fuso de Fortaleza</span></div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="salvarProt">Assinar e gerar selo</button></div>`);
    prepararAssinatura();
  },
  limparAss: () => { const c = $('#ass'); c.getContext('2d').clearRect(0, 0, c.width, c.height); c.dataset.ok = ''; },
  salvarProt: () => {
    const c = $('#ass'); if (!c.dataset.ok) return aviso('Assine no quadro antes de salvar.');
    const a = agora(), u = U(), id = `PL-0${proxProt++}`;
    PROTS.unshift({ id, un: $('#np-un').value, resp: u.id, turno: `${a.curta} · ${a.hora}`, status: 'Assinado', para: $('#np-para').value, ocorr: $('#np-oc').value || '—', mat: 'Conferidos', vei: 'Conferidos', sel: { data: a.data, hora: a.hora }, ass: c.toDataURL('image/png') });
    S.prot = id; fechar(); render(); aviso('Protocolo assinado. O selo foi gerado com data, hora e código de verificação.');
  },
  // planejamento
  planFiltro: el => { S.planFiltro = el.dataset.v; render(); },
  mover: el => { const t = TAREFAS.find(x => x.id === +el.dataset.v); t.col = Math.min(2, t.col + 1); render(); },
  reabrir: el => { const t = TAREFAS.find(x => x.id === +el.dataset.v); t.col = 0; render(); },
  novaTarefa: () => {
    const colegas = ['ar', 'bt', 'cn', 'dm', 'ep', 'hs', 'jp', 'ks', 'jm'].filter(x => x !== U().id);
    modal(`${tituloModal('Nova tarefa')}<label class="lb" for="nt-t">O que precisa ser feito?</label><input id="nt-t" class="inp" placeholder="Ex.: Retornar a ligação da cliente">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="lb" for="nt-tag">Etiqueta</label><select id="nt-tag" class="inp">${Object.keys(TAGS).map(t => `<option>${t}</option>`).join('')}</select></div><div><label class="lb" for="nt-d">Quando</label><input id="nt-d" class="inp" value="hoje"></div></div>
    <label class="lb">Compartilhar com colegas (opcional)</label><div class="chips">${colegas.map(x => `<label class="fchip" style="gap:6px;cursor:pointer"><input type="checkbox" value="${x}" class="nt-c"> ${P[x].nome.split(' ')[0]}</label>`).join('')}</div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="criarTarefa">Adicionar</button></div>`);
  },
  criarTarefa: () => {
    const t = $('#nt-t').value.trim(); if (!t) return aviso('Escreva a tarefa.');
    const comp = [...document.querySelectorAll('.nt-c:checked')].map(x => x.value);
    TAREFAS.push({ id: proxTarefa++, t, tag: $('#nt-tag').value, col: 0, dono: U().id, comp, data: $('#nt-d').value || 'hoje' });
    S.planFiltro = 'minhas'; fechar(); render(); aviso(comp.length ? `Tarefa criada e compartilhada com ${comp.length} ${comp.length === 1 ? 'colega' : 'colegas'}.` : 'Tarefa criada.');
  },
  // importação
  simularImp: el => {
    const k = el.dataset.v, total = k === 'vendas' ? 1820 : 6340;
    S.imp[k] = { rodando: true, feito: 0, total }; render();
    const iv = setInterval(() => {
      const st = S.imp[k]; st.feito = Math.min(total, st.feito + 500);
      if (st.feito >= total) {
        clearInterval(iv); S.imp[k] = null;
        const avisos = k === 'vendas' ? 7 : 0;
        S.imp.resultado = { tipo: k, titulo: k === 'vendas' ? 'Importação de vendas · vendas_marco.xlsx' : 'Importação de contratos · contratos_base.xlsx', lidas: total + 22, grav: total, vazias: 15, avisos, lista: ['100482', '100497', '100503', '100511', '100516', '100520', '100527'] };
        HIST_IMP.unshift([k === 'vendas' ? 'Vendas · março' : 'Contratos', avisos ? avisos + ' avisos' : 'ok']); HIST_IMP = HIST_IMP.slice(0, 5);
      }
      if (S.pag === 'imp') render();
    }, 380);
  },
  impLeads: () => {
    S.imp.leads = '<div class="card" style="border-color:#9ED9BF;background:#F0FAF5;font-size:13px">✓ Importação simulada: <b>640 leads</b> gravados, <b>15 linhas sem cliente</b> ignoradas. O painel abriu no mês de referência da planilha (março), e não no mês do calendário.</div>';
    S.leadsMes = 2; render();
  },
  // configurações
  salvarSenha: () => { const a = $('#s1').value, b = $('#s2').value; if (!(a.length >= 8 && /[a-zA-Z]/.test(a) && /\d/.test(a) && a === b)) return aviso('A senha ainda não cumpre as regras.'); $('#s1').value = ''; $('#s2').value = ''; $('#regras').innerHTML = regrasSenha('', ''); aviso('Senha trocada (demonstração: nada foi enviado).'); },
  // modal
  fechar: () => fechar(),
  fecharFundo: (el, e) => { if (e.target === el) fechar(); },
  // tour
  tour: () => iniciarTour(),
  tourProx: () => passoTour(TOUR.i + 1),
  tourVolta: () => passoTour(TOUR.i - 1),
  tourFim: () => pararTour(),
};

// resposta automática do financeiro, para a conversa parecer viva
function respostaAuto(c) {
  if (ehFin() || c.status !== 'ativa') return;
  setTimeout(() => {
    c.msgs.push({ de: 'ks', t: 'Recebido! Vou verificar e te retorno por aqui. 👍', h: agora().hora });
    if (S.pag === 'conv' && S.conv === c.id) render(); else { c.naoLidas++; render(); }
  }, 1600);
}

function prepararAssinatura() {
  const c = $('#ass'), ctx = c.getContext('2d'); let des = false;
  ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1F2C27';
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.addEventListener('pointerdown', e => { des = true; c.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); });
  c.addEventListener('pointermove', e => { if (!des) return; ctx.lineTo(...pos(e)); ctx.stroke(); c.dataset.ok = '1'; });
  c.addEventListener('pointerup', () => { des = false; });
}

/* =====================================================================
   Tour "Veja o que há de novo" (mesma ideia do sistema real)
   ===================================================================== */
const PASSOS = [
  { alvo: 'menu-notas', pag: 'notas', t: 'Notas fiscais em uma tela só', x: 'Pendentes e Downloads agora ficam juntos neste item do menu.' },
  { alvo: 'notas-abas', pag: 'notas', t: 'Abas Pendentes e Downloads', x: 'Troque entre as notas que aguardam emissão e as já emitidas. O número mostra quantas há em cada aba.' },
  { alvo: 'notas-busca', pag: 'notas', t: 'Busca', x: 'Procure pelo nome do cliente, protocolo, número da nota ou ID do cliente.' },
  { alvo: 'notas-filtros', pag: 'notas', t: 'Filtros', x: 'Mostre só as urgentes ou escolha um solicitante. “Limpar” tira todos os filtros.' },
  { alvo: 'notas-lista', pag: 'notas', t: 'Clique numa nota', x: 'Abre o painel com os dados, o histórico, o PDF, “Falar com o financeiro” e “Solicitar ajustes”.' },
  { alvo: 'menu-conv', pag: 'notas', t: 'Conversas de cara nova', x: 'A tela de conversas ficou mais organizada. O número vermelho mostra as mensagens não lidas.' },
  { alvo: 'conversas-filtros', pag: 'conv', t: 'Filtros das conversas', x: 'Todas, Não lidas, Abertas e Encerradas. Se a conversa for de um colega, peça para participar: o financeiro aceita ou recusa.' },
];
const TOUR = { ativo: false, i: 0, volta: null };
function iniciarTour() { fechar(); TOUR.ativo = true; TOUR.volta = S.pag; passoTour(0); }
function pararTour() {
  if (!TOUR.ativo) return; TOUR.ativo = false; gravar('tourVisto', '1'); $('#tour').innerHTML = '';
  if (TOUR.volta && S.perfil && TOUR.volta !== S.pag) ir(TOUR.volta);
}
function passoTour(i) {
  if (i < 0) return; if (i >= PASSOS.length) return pararTour();
  TOUR.i = i; const p = PASSOS[i];
  if (p.pag !== S.pag || S.menu !== (innerWidth <= 860 && p.alvo.startsWith('menu'))) { S.pag = p.pag; S.menu = innerWidth <= 860 && p.alvo.startsWith('menu'); render(); }
  const el = document.querySelector(`[data-tour="${p.alvo}"]`);
  if (el) el.scrollIntoView({ block: 'center' });
  posicionarTour();
}
function posicionarTour() {
  const p = PASSOS[TOUR.i], el = document.querySelector(`[data-tour="${p.alvo}"]`);
  let r = el && el.getBoundingClientRect();
  if (r && r.height > innerHeight * .45 && el.firstElementChild) r = el.firstElementChild.getBoundingClientRect(); // lista alta: aponta o 1º item
  const ult = TOUR.i === PASSOS.length - 1, f = 6, W = Math.min(320, innerWidth - 24);
  let hole = '', box = 'left:50%;top:50%;transform:translate(-50%,-50%)', seta = '';
  if (r && r.width) {
    hole = `<div class="tour-hole" style="top:${r.top - f}px;left:${r.left - f}px;width:${r.width + f * 2}px;height:${r.height + f * 2}px"></div>`;
    const dir = r.right + f + 14;
    if (r.width < 300 && dir + W < innerWidth - 12) { const t = Math.max(12, Math.min(r.top + r.height / 2 - 34, innerHeight - 230)); box = `left:${dir}px;top:${t}px`; seta = `left:-7px;top:${r.top + r.height / 2 - t - 7}px`; }
    else { const L = Math.max(12, Math.min(r.left, innerWidth - W - 12)); const abaixo = r.bottom + f + 14 + 210 < innerHeight; const t = abaixo ? r.bottom + f + 14 : Math.max(12, r.top - f - 14 - 210); box = `left:${L}px;top:${t}px`; seta = abaixo ? `left:${Math.min(Math.max(r.left + 30 - L, 14), W - 28)}px;top:-7px` : ''; }
  }
  $('#tour').innerHTML = `<div class="tour-block"></div>${hole}<div class="tour-box" style="${box}">${seta ? `<span style="position:absolute;${seta};width:14px;height:14px;background:#fff;transform:rotate(45deg)"></span>` : ''}
  <div style="display:flex;justify-content:space-between;align-items:center;position:relative"><span class="tour-tag">✦ VEJA O QUE HÁ DE NOVO</span><button data-a="tourFim" aria-label="Fechar" class="mut">✕</button></div>
  <div style="font-weight:700;font-size:15px;margin-top:10px">${p.t}</div><div class="mut" style="font-size:13px;margin-top:5px;line-height:1.45">${p.x}</div>
  <div style="display:flex;align-items:center;gap:8px;margin-top:14px"><span class="mut" style="font-size:12px;font-weight:600">${TOUR.i + 1} de ${PASSOS.length}</span><span style="flex:1"></span>${!ult ? '<button class="mut" style="font-size:12px;font-weight:600" data-a="tourFim">Pular</button>' : ''}${TOUR.i > 0 ? '<button class="btn s" data-a="tourVolta">Voltar</button>' : ''}<button class="btn s p" data-a="tourProx">${ult ? 'Concluir' : 'Próximo'}</button></div></div>`;
}

/* =====================================================================
   Eventos (delegação)
   ===================================================================== */
document.addEventListener('click', e => {
  // celular: tocar fora do menu aberto fecha o menu
  if (S.menu && !e.target.closest('.side') && !e.target.closest('.menu-btn') && !TOUR.ativo) { S.menu = false; render(); return; }
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = ACOES[el.dataset.a];
  if (f) f(el, e);
});
document.addEventListener('change', e => {
  const k = e.target.dataset.c; if (!k) return;
  if (k === 'perfil') { pararTour(); return entrar(e.target.value); }
  S[k] = ['mes', 'leadsMes'].includes(k) ? +e.target.value : e.target.value;
  if (k === 'solic') S.notaSel = null;
  render();
});
document.addEventListener('input', e => {
  const k = e.target.dataset.i; if (!k) return;
  if (k === 'senha') { $('#regras').innerHTML = regrasSenha($('#s1').value, $('#s2').value); return; }
  S[k] = e.target.value; render();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'msg') { e.preventDefault(); ACOES.enviar(); }
  if (e.key === 'Escape') { if ($('#modal').innerHTML) fechar(); else if (TOUR.ativo) pararTour(); }
  if (TOUR.ativo && e.key === 'ArrowRight') passoTour(TOUR.i + 1);
  if (TOUR.ativo && e.key === 'ArrowLeft') passoTour(TOUR.i - 1);
});
addEventListener('resize', () => { if (TOUR.ativo) posicionarTour(); });
document.addEventListener('scroll', () => { if (TOUR.ativo) posicionarTour(); }, true);

render();
