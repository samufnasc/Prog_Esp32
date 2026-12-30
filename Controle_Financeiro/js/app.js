
const fmt = v => v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const hojeISO = () => new Date().toISOString().slice(0,10);
const mesAtual = () => hojeISO().slice(0,7);

// --- Dados (com migração da versão anterior) ---
let dados = JSON.parse(localStorage.getItem('controleFinanceiroV3') || 'null');
if(!dados){
  const v2 = JSON.parse(localStorage.getItem('controleFinanceiroV2') || 'null') || {};
  dados = {
    lancamentos: (v2.lancamentos || JSON.parse(localStorage.getItem('controleFinanceiro') || '[]')).map(l => ({
      descricao:l.descricao, valor:l.valor, tipo:l.tipo, categoria:l.categoria,
      data:l.data || hojeISO(), forma:l.forma || 'Pix', status:l.status || 'pago',
      natureza:l.natureza || 'variavel', recorrencia:l.recorrencia || 'unica', observacao:l.observacao || ''
    })),
    dividas: v2.dividas || [], metas: v2.metas || [],
    categorias: v2.categorias || ['Salário','Mercado','Transporte','Moradia','Saúde','Lazer','Igreja','Estudos','Outros'],
    limites: {}
  };
}
let modo = localStorage.getItem('controleFinanceiroModo') || 'essencial';
let formaFiltro = '';
let descricaoFiltro = '';
let detalheGrafico = ''; // '' | 'receita' | 'despesa' — coluna expandida em detalhes
let usuarioNuvem = null, aplicandoNuvem = false, timerNuvem = null;
function salvar(){
  localStorage.setItem('controleFinanceiroV3', JSON.stringify(dados));
  if(usuarioNuvem && !aplicandoNuvem){
    clearTimeout(timerNuvem);
    timerNuvem = setTimeout(() => {
      firebase.firestore().collection('usuarios').doc(usuarioNuvem.uid)
        .set({dados: dados, atualizadoEm: Date.now()})
        .catch(e => console.warn('Sincronização pendente', e));
    }, 600);
  }
}

// --- Tema claro / escuro ---
function aplicarTema(tema){
  document.documentElement.dataset.tema = tema;
  localStorage.setItem('controleFinanceiroTema', tema);
  document.getElementById('btnTema').textContent = tema === 'escuro' ? 'Tema claro' : 'Tema escuro';
  if(!document.getElementById('app').classList.contains('oculto')) renderizar();
}
function alternarTema(){ aplicarTema(document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro'); }

// --- Modo Essencial / Avançado (calculadora padrão × científica) ---
function definirModo(novo){
  modo = novo; localStorage.setItem('controleFinanceiroModo', modo);
  document.getElementById('btnEssencial').classList.toggle('ativo', modo === 'essencial');
  document.getElementById('btnAvancado').classList.toggle('ativo', modo === 'avancado');
  document.getElementById('rodapeModo').textContent = modo === 'essencial' ? 'Essencial' : 'Avançado';
  const av = modo === 'avancado';
  ['blocoFiltros','cartaoSaldoAcumulado','cartaoScore','blocoAvancado','camposAvancadosLancamento']
    .forEach(id => document.getElementById(id).classList.toggle('oculto', !av));
  if(!document.getElementById('app').classList.contains('oculto')) renderizar();
}

// --- Login local ---
async function hash(texto){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
const firebaseConfig = {
  apiKey: "AIzaSyAtV9SvPbGGYolC3AOg7KRf3mC6Be0mDDE",
  authDomain: "controle-financeiro-55f4d.firebaseapp.com",
  projectId: "controle-financeiro-55f4d",
  storageBucket: "controle-financeiro-55f4d.firebasestorage.app",
  messagingSenderId: "209556623090",
  appId: "1:209556623090:web:eb92bf764b428c0a678a6b"
};
const usaNuvem = typeof firebase !== 'undefined' && location.protocol !== 'file:';
if(usaNuvem) firebase.initializeApp(firebaseConfig);
function prepararLogin(){
  document.getElementById('tituloLogin').textContent = 'Entrar';
  document.getElementById('textoLogin').textContent = usaNuvem
    ? 'Entre com seu e-mail e senha. Os mesmos dados aparecem no celular e no computador.'
    : 'Modo local (arquivo no computador): os dados ficam só neste navegador.';
  if(usaNuvem){
    firebase.auth().onAuthStateChanged(user => {
      usuarioNuvem = user;
      if(user){ sincronizar(); mostrarApp(); }
    });
  } else if(sessionStorage.getItem('controleFinanceiroSessao') === 'ok') mostrarApp();
}
function sincronizar(){
  const ref = firebase.firestore().collection('usuarios').doc(usuarioNuvem.uid);
  ref.onSnapshot(doc => {
    if(doc.exists && doc.data().dados){
      aplicandoNuvem = true;
      dados = doc.data().dados;
      localStorage.setItem('controleFinanceiroV3', JSON.stringify(dados));
      aplicandoNuvem = false;
      if(!document.getElementById('app').classList.contains('oculto')) renderizar();
    } else {
      ref.set({dados: dados, atualizadoEm: Date.now()}).catch(e => console.warn(e));
    }
  }, e => console.warn('Sincronização', e));
}
function credenciais(){
  const email = document.getElementById('usuario').value.trim();
  const senha = document.getElementById('senha').value;
  if(!email.includes('@') || !senha){ alert('Preencha e-mail e senha.'); return null; }
  return {email, senha};
}
function erroAuth(e){
  const msgs = {
    'auth/invalid-credential':'E-mail ou senha incorretos. Se é o primeiro acesso, toque em criar conta.',
    'auth/user-not-found':'Conta não encontrada. Toque em criar conta para o primeiro acesso.',
    'auth/email-already-in-use':'Este e-mail já tem conta. Use o botão Entrar.',
    'auth/weak-password':'Senha muito curta: use pelo menos 6 caracteres.',
    'auth/invalid-email':'E-mail inválido. Confira e tente de novo.'
  };
  document.getElementById('erroLogin').textContent = msgs[e.code] || 'Não foi possível entrar agora. Confira a internet e tente de novo.';
}
async function entrar(){
  if(!usaNuvem) return entrarLocal();
  const c = credenciais(); if(!c) return;
  try{ await firebase.auth().signInWithEmailAndPassword(c.email, c.senha); }
  catch(e){ erroAuth(e); }
}
async function criarConta(){
  if(!usaNuvem){ alert('Abra pelo endereço da Vercel para criar a conta na nuvem.'); return; }
  const c = credenciais(); if(!c) return;
  try{ await firebase.auth().createUserWithEmailAndPassword(c.email, c.senha); }
  catch(e){ erroAuth(e); }
}
async function esqueciSenha(){
  if(!usaNuvem) return;
  const email = document.getElementById('usuario').value.trim();
  if(!email.includes('@')){ alert('Digite seu e-mail acima primeiro.'); return; }
  try{
    await firebase.auth().sendPasswordResetEmail(email);
    document.getElementById('erroLogin').textContent = 'Enviamos um link para redefinir a senha para o seu e-mail.';
  }catch(e){ erroAuth(e); }
}
async function entrarLocal(){
  const usuario = document.getElementById('usuario').value.trim();
  const senha = document.getElementById('senha').value;
  if(!usuario || !senha){ alert('Preencha usuário e senha.'); return; }
  const registro = localStorage.getItem('controleFinanceiroLogin');
  const resumo = await hash(usuario + ':' + senha);
  if(!registro){ localStorage.setItem('controleFinanceiroLogin', JSON.stringify({usuario, resumo})); }
  else{
    const salvo = JSON.parse(registro);
    if(salvo.usuario !== usuario || salvo.resumo !== resumo){ alert('Usuário ou senha incorretos.'); return; }
  }
  sessionStorage.setItem('controleFinanceiroSessao','ok'); mostrarApp();
}
function abrirApagar(){
  const caixa = document.getElementById('apagarCategorias');
  caixa.innerHTML = dados.categorias.map(c =>
    `<label class="check-linha"><input type="checkbox" class="apagar-opcao apagar-categoria" value="${c}"> ${c}</label>`).join('');
  document.querySelectorAll('#gavetaApagar input[type=checkbox]').forEach(i => i.checked = false);
  document.getElementById('veuApagar').classList.add('aberto');
  document.getElementById('gavetaApagar').classList.add('aberta');
}
function fecharApagar(){
  document.getElementById('veuApagar').classList.remove('aberto');
  document.getElementById('gavetaApagar').classList.remove('aberta');
}
function alternarApagarTudo(origem){
  document.querySelectorAll('#gavetaApagar .apagar-opcao').forEach(i => i.checked = origem.checked);
}
function executarApagar(){
  const entradas = document.getElementById('apagarEntradas').checked;
  const saidas = document.getElementById('apagarSaidas').checked;
  const dividas = document.getElementById('apagarDividas').checked;
  const metas = document.getElementById('apagarMetas').checked;
  const limites = document.getElementById('apagarLimites').checked;
  const cats = [...document.querySelectorAll('.apagar-categoria:checked')].map(i => i.value);
  if(!entradas && !saidas && !dividas && !metas && !limites && !cats.length){
    alert('Marque pelo menos uma caixinha do que será apagado.'); return;
  }
  const antes = dados.lancamentos.length;
  const partes = [];
  if(entradas) partes.push('todas as entradas');
  if(saidas) partes.push('todas as saídas');
  if(cats.length) partes.push('lançamentos das categorias: ' + cats.join(', '));
  if(dividas) partes.push('dívidas');
  if(metas) partes.push('metas');
  if(limites) partes.push('limites por categoria');
  if(!confirm('Apagar ' + partes.join('; ') + '? Vale para o computador e o celular, sem volta.')) return;
  dados.lancamentos = dados.lancamentos.filter(l =>
    !(entradas && l.tipo === 'receita') &&
    !(saidas && l.tipo === 'despesa') &&
    !cats.includes(l.categoria));
  if(dividas) dados.dividas = [];
  if(metas) dados.metas = [];
  if(limites) dados.limites = {};
  salvar(); renderizar(); fecharApagar();
  alert('Pronto: ' + (antes - dados.lancamentos.length) + ' lançamento(s) apagado(s), nos dois aparelhos.');
}
async function sair(){
  sessionStorage.removeItem('controleFinanceiroSessao');
  if(usaNuvem) await firebase.auth().signOut().catch(()=>{});
  location.reload();
}
function mostrarApp(){
  document.getElementById('telaLogin').classList.add('oculto');
  document.getElementById('app').classList.remove('oculto');
  document.getElementById('btnSair').classList.remove('oculto');
  document.getElementById('btnNovoTopo').classList.remove('oculto');
  document.getElementById('btnMenu').classList.remove('oculto');
  document.getElementById('data').value = hojeISO();
  ['filtroMes','filtroCategoria','filtroTipo','filtroStatus','filtroBusca'].forEach(id => {
    const el = document.getElementById(id); if(el) el.value = '';
  });
  formaFiltro = ''; descricaoFiltro = ''; detalheGrafico = '';
  definirModo(modo);
  renderizar();
}

// --- Menu lateral retrátil (coluna à esquerda, nos dois modos) ---
function abrirMenu(){
  document.getElementById('menuLateral').classList.add('aberto');
  document.getElementById('veuMenu').classList.add('aberto');
}
function fecharMenu(){
  document.getElementById('menuLateral').classList.remove('aberto');
  document.getElementById('veuMenu').classList.remove('aberto');
  const b=document.getElementById('btnMenu'); b.textContent='☰'; b.classList.remove('menu-aberto');
}
function alternarMenu(){
  const aberto = document.getElementById('menuLateral').classList.contains('aberto');
  if(aberto) fecharMenu();
  else { abrirMenu(); const b=document.getElementById('btnMenu'); b.textContent='✕'; b.classList.add('menu-aberto'); }
}
function irPara(id){
  fecharMenu();
  const el = document.getElementById(id);
  if(el){ if(el.classList.contains('acordeao')){el.classList.add('aberto');var c=el.querySelector('.acordeao-corpo');if(c)c.classList.remove('oculto');} el.scrollIntoView({behavior:'smooth', block:'start'}); }
}
function irAvancado(id){ definirModo('avancado'); setTimeout(()=>irPara(id), 60); }

// --- Gaveta de novo lançamento (coluna vertical à direita) ---
function abrirLancamento(){
  document.getElementById('gavetaLancamento').classList.add('aberta');
  document.getElementById('veu').classList.add('aberto');
  document.getElementById('data').value = document.getElementById('data').value || hojeISO();
  setTimeout(()=>document.getElementById('descricao').focus(), 120);
}
function fecharLancamento(){
  document.getElementById('gavetaLancamento').classList.remove('aberta');
  document.getElementById('veu').classList.remove('aberto');
}
document.addEventListener('keydown', e => { if(e.key === 'Escape'){ fecharLancamento(); fecharMenu(); } });

// --- Categorias e lançamentos ---
function adicionarCategoria(){
  const nome = document.getElementById('novaCategoria').value.trim();
  if(!nome) return;
  if(!dados.categorias.includes(nome)) dados.categorias.push(nome);
  document.getElementById('novaCategoria').value = '';
  salvar(); renderizar(); document.getElementById('categoria').value = nome;
}
function ajustarCamposTipo(){ /* natureza só faz sentido para saída; mantemos visível no Avançado */ }
function adicionar(){
  const descricao = document.getElementById('descricao').value.trim();
  const valor = parseFloat(document.getElementById('valor').value);
  if(!descricao || !(valor > 0)){ alert('Preencha descrição e valor.'); return; }
  const registro={
    descricao, valor,
    tipo: document.getElementById('tipo').value,
    categoria: document.getElementById('categoria').value,
    data: document.getElementById('data').value || hojeISO(),
    forma: document.getElementById('forma').value,
    status: document.getElementById('status').value,
    natureza: document.getElementById('natureza').value,
    recorrencia: document.getElementById('recorrencia').value,
    observacao: document.getElementById('observacao').value.trim()
  };
  if(editandoIndice>=0){ dados.lancamentos[editandoIndice]=Object.assign({},dados.lancamentos[editandoIndice],registro); editandoIndice=-1; }
  else dados.lancamentos.unshift(registro);
  salvar(); renderizar();
  document.getElementById('descricao').value = '';
  document.getElementById('valor').value = '';
  document.getElementById('observacao').value = '';
  fecharLancamento();
}

function editar(i){
  const l=dados.lancamentos[i]; if(!l)return; editandoIndice=i;
  document.getElementById('descricao').value=l.descricao||'';
  document.getElementById('valor').value=l.valor||'';
  document.getElementById('tipo').value=l.tipo||'despesa';
  document.getElementById('data').value=l.data||hojeISO();
  document.getElementById('forma').value=l.forma||'Pix';
  document.getElementById('status').value=l.status||'pago';
  document.getElementById('observacao').value=l.observacao||l.obs||'';
  renderizar(); document.getElementById('categoria').value=l.categoria||'Outros';
  abrirLancamento();
}
function excluir(i){ if(confirm('Excluir este lançamento?')){ dados.lancamentos.splice(i,1); salvar(); renderizar(); } }
function alternarStatus(i){
  dados.lancamentos[i].status = dados.lancamentos[i].status === 'pago' ? 'pendente' : 'pago';
  salvar(); renderizar();
}

// --- Dívidas, metas e limites (Avançado) ---
function adicionarDivida(){
  const descricao = document.getElementById('dividaDescricao').value.trim();
  const valor = parseFloat(document.getElementById('dividaValor').value);
  if(!descricao || !(valor > 0)){ alert('Preencha descrição e valor da dívida.'); return; }
  dados.dividas.unshift({descricao, valor, vencimento: document.getElementById('dividaVencimento').value, paga:false});
  salvar(); renderizar();
}
function pagarDivida(i){ dados.dividas[i].paga = !dados.dividas[i].paga; salvar(); renderizar(); }
function adicionarMeta(){
  const descricao = document.getElementById('metaDescricao').value.trim();
  const valor = parseFloat(document.getElementById('metaValor').value);
  const guardado = parseFloat(document.getElementById('metaGuardado').value) || 0;
  if(!descricao || !(valor > 0)){ alert('Preencha objetivo e valor da meta.'); return; }
  dados.metas.unshift({descricao, valor, guardado, dataAlvo: document.getElementById('metaData').value || ''});
  salvar(); renderizar();
}
function guardarMeta(i){
  const v = parseFloat(prompt('Quanto você guardou para esta meta? (R$)'));
  if(v > 0){ dados.metas[i].guardado += v; salvar(); renderizar(); }
}
function definirLimite(){
  const cat = document.getElementById('limiteCategoria').value;
  const valor = parseFloat(document.getElementById('limiteValor').value);
  if(!cat || !(valor > 0)){ alert('Escolha a categoria e o limite.'); return; }
  dados.limites[cat] = valor; salvar(); renderizar();
}

// --- Exportação ---
function baixar(nome, conteudo, tipo){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([conteudo], {type: tipo}));
  a.download = nome; a.click(); URL.revokeObjectURL(a.href);
}
function exportarCSV(){
  const linhas = [['data','descricao','tipo','categoria','valor','forma','status','natureza','recorrencia','observacao']];
  dados.lancamentos.forEach(l => linhas.push([l.data,l.descricao,l.tipo,l.categoria,String(l.valor).replace('.',','),l.forma,l.status,l.natureza,l.recorrencia,l.observacao]));
  baixar('controle-financeiro.csv', '\uFEFF' + linhas.map(r => r.map(c => '"'+String(c ?? '').replaceAll('"','""')+'"').join(';')).join('\n'), 'text/csv;charset=utf-8');
}
function exportarJSON(){ baixar('controle-financeiro-reserva.json', JSON.stringify(dados, null, 2), 'application/json'); }
function exportarPDF(){
  const entradas = dados.lancamentos.filter(l=>l.tipo==='receita').reduce((a,l)=>a+l.valor,0);
  const saidas = dados.lancamentos.filter(l=>l.tipo==='despesa').reduce((a,l)=>a+l.valor,0);
  const gerar=()=>{
    const {jsPDF}=window.jspdf; const doc=new jsPDF({unit:'mm',format:'a4'});
    doc.setFillColor(14,45,99); doc.rect(0,0,210,24,'F');
    doc.setTextColor(255,255,255); doc.setFontSize(16); doc.text('Controle Financeiro',14,11);
    doc.setFontSize(10); doc.text('Relatorio gerado em '+new Date().toLocaleDateString('pt-BR'),14,18);
    doc.setTextColor(15,45,99); doc.setFontSize(11);
    doc.text('Entradas: '+fmt(entradas),14,32); doc.text('Saidas: '+fmt(saidas),80,32); doc.text('Saldo: '+fmt(entradas-saidas),140,32);
    let y=42; doc.setFontSize(9); doc.setFillColor(14,45,99); doc.rect(12,y-5,186,7,'F'); doc.setTextColor(255,255,255);
    doc.text('Data',14,y);doc.text('Descricao',36,y);doc.text('Categoria',96,y);doc.text('Forma',128,y);doc.text('Status',152,y);doc.text('Valor',182,y); y+=7;
    doc.setTextColor(30,41,59);
    dados.lancamentos.slice().sort((a,b)=>a.data.localeCompare(b.data)).forEach(l=>{
      if(y>282){doc.addPage();y=16;}
      const sinal=l.tipo==='receita'?'+ ':'- ';
      doc.text(String(l.data||''),14,y);
      doc.text(doc.splitTextToSize(String(l.descricao||''),56)[0],36,y);
      doc.text(doc.splitTextToSize(String(l.categoria||''),28)[0],96,y);
      doc.text(doc.splitTextToSize(String(l.forma||''),20)[0],128,y);
      doc.text(String(l.status||''),152,y);
      if(l.tipo==='receita')doc.setTextColor(21,128,61);else doc.setTextColor(220,38,38);
      doc.text(sinal+fmt(l.valor),182,y); doc.setTextColor(30,41,59);
      doc.setDrawColor(226,232,240); doc.line(12,y+2,198,y+2); y+=7;
    });
    doc.save('controle-financeiro-relatorio.pdf');
  };
  if(window.jspdf){gerar();return;}
  const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
  s.onload=gerar; s.onerror=()=>alert('Nao foi possivel gerar o PDF agora. Verifique a internet e tente de novo.');
  document.head.appendChild(s);
}

// --- Menus que retraem ao clicar fora ---
function alternarAcordeao(botao){
  const cartao = botao.closest('.cartao');
  const corpo = cartao.querySelector('.acordeao-corpo');
  const abrir = corpo.classList.contains('oculto');
  document.querySelectorAll('.acordeao').forEach(c => {
    c.classList.remove('aberto');
    c.querySelector('.acordeao-corpo').classList.add('oculto');
  });
  if(abrir){ cartao.classList.add('aberto'); corpo.classList.remove('oculto'); }
}
document.addEventListener('click', e => {
  const menu = document.getElementById('menuExportar');
  if(menu && !e.target.closest('.dropdown')) menu.classList.add('oculto');
  if(!e.target.closest('.acordeao')){
    document.querySelectorAll('.acordeao').forEach(c => {
      c.classList.remove('aberto');
      c.querySelector('.acordeao-corpo').classList.add('oculto');
    });
  }
});

// --- Cross-filter estilo Power BI (clicar filtra, clicar de novo limpa) ---
function filtrarPorKpi(tipo){
  const sel = document.getElementById('filtroTipo');
  sel.value = sel.value === tipo ? '' : tipo;
  renderizar();
}
function filtrarContasPendentes(){
  const tipo = document.getElementById('filtroTipo');
  const status = document.getElementById('filtroStatus');
  const ativo = tipo.value === 'despesa' && status.value === 'pendente';
  tipo.value = ativo ? '' : 'despesa';
  status.value = ativo ? '' : 'pendente';
  renderizar();
}
function limparFiltrosPowerBI(){
  document.getElementById('filtroCategoria').value = '';
  document.getElementById('filtroTipo').value = '';
  document.getElementById('filtroStatus').value = '';
  document.getElementById('filtroMes').value = '';
  document.getElementById('filtroBusca').value = '';
  formaFiltro = ''; descricaoFiltro = ''; detalheGrafico = '';
  renderizar();
}
function alternarForma(forma){ formaFiltro = formaFiltro === forma ? '' : forma; renderizar(); }
function alternarDescricao(desc){ descricaoFiltro = descricaoFiltro === desc ? '' : desc; renderizar(); }
function expandirColuna(mes, rotulo){
  detalheGrafico = rotulo === 'Entradas' ? 'receita' : 'despesa';
  document.getElementById('filtroMes').value = mes;
  renderizar();
}
function voltarGraficoMeses(){
  detalheGrafico = ''; descricaoFiltro = '';
  document.getElementById('filtroCategoria').value = '';
  document.getElementById('filtroMes').value = '';
  renderizar();
}
function alternarMes(mes){
  const sel = document.getElementById('filtroMes');
  sel.value = sel.value === mes ? '' : mes;
  renderizar();
}
function alternarCategoria(cat){
  const sel = document.getElementById('filtroCategoria');
  sel.value = sel.value === cat ? '' : cat;
  renderizar();
}

// --- Gráficos ---
let graficos = {};
const CORES = ['#EF5E31','#1A4B9F','#15803D','#F59E0B','#7C3AED','#0891B2','#DC2626','#65A30D'];
const titulosGraficos={};
function desenhar(id, tipo, rotulos, conjuntos, aoClicar, titulos){ if(titulos)titulosGraficos[id]=titulos; else delete titulosGraficos[id];
  if(typeof Chart === 'undefined') return;
  if(graficos[id]) graficos[id].destroy();
  const escuro = document.documentElement.dataset.tema === 'escuro';
  Chart.defaults.color = escuro ? '#94A3B8' : '#64748B';
  graficos[id] = new Chart(document.getElementById(id), {
    type: tipo, data: { labels: rotulos, datasets: conjuntos },
    options: { responsive:true, animation:{duration:500},
      interaction:{ mode:'nearest', intersect:true },
      onClick: aoClicar ? (e, els) => { if(els.length) aoClicar(rotulos[els[0].index], conjuntos[els[0].datasetIndex].label); } : undefined,
      plugins:{ legend:{ position:'bottom' },
        tooltip:{ callbacks:{ title: itens => {const t=titulosGraficos[id]; return t? t[itens[0].dataIndex] : itens[0].label;}, label: c => ' ' + fmt(c.parsed.y ?? c.parsed) } } } }
  });
}


function mostrarLegendaDetalhe(pares){
  const el=document.getElementById('legendaDetalhe'); if(!el)return;
  el.innerHTML=(pares.length?'<p class="dica">Passe o mouse ou toque numa coluna para ver a descrição completa. Todos os itens, do maior para o menor (role para ver):</p><div style="max-height:220px;overflow-y:auto;padding-right:6px">':'')+pares.slice().sort((a,b)=>b[1]-a[1]).map((p,i)=>'<div style="display:flex;gap:8px;padding:5px 0;border-bottom:1px solid rgba(148,163,184,.25)"><b>'+(i+1)+'.</b><span style="flex:1">'+p[0]+'</span><b>'+fmt(p[1])+'</b></div>').join('');
}
let _reclassificado=false;

let resumoModo='saidas';
function alternarResumo(modo){resumoModo=modo;desenharResumo();}
function desenharResumo(){
  const resumoCat=window._resumoCat||{}; const entradas=resumoModo==='entradas';
  const be=document.getElementById('btnResumoEntradas'),bs=document.getElementById('btnResumoSaidas');
  if(be){be.style.opacity=entradas?'1':'.55';bs.style.opacity=entradas?'.55':'1';}
  document.getElementById('resumoColunaValor').textContent=entradas?'Entradas':'Saídas';
  const cats=Object.keys(resumoCat).filter(c=>(entradas?resumoCat[c].e:resumoCat[c].s)>0)
    .sort((a,b)=>(entradas?resumoCat[b].e-resumoCat[a].e:resumoCat[b].s-resumoCat[a].s));
  const maxV=Math.max(1,...cats.map(c=>entradas?resumoCat[c].e:resumoCat[c].s));
  const maxQ=Math.max(1,...cats.map(c=>entradas?resumoCat[c].qe:resumoCat[c].qs));
  const cor=entradas?'#22C55E':'#EF5E31';
  document.getElementById('resumoCategorias').innerHTML=cats.map(c=>{const r=resumoCat[c];const v=entradas?r.e:r.s;const q=entradas?r.qe:r.qs;
    return '<tr style="cursor:pointer" onclick="alternarCategoria(\''+c.replaceAll("'","")+'\')"><td style="padding:6px"><b>'+c+'</b></td>'
    +'<td style="position:relative;text-align:right;padding:6px"><span style="position:absolute;right:0;top:2px;bottom:2px;width:'+Math.round(v/maxV*100)+'%;background:'+cor+';opacity:.35;border-radius:4px"></span><span style="position:relative">'+fmt(v)+'</span></td>'
    +'<td style="position:relative;text-align:right;padding:6px"><span style="position:absolute;right:0;top:2px;bottom:2px;width:'+Math.round(q/maxQ*100)+'%;background:#3B82F6;opacity:.35;border-radius:4px"></span><span style="position:relative">'+q+'</span></td></tr>';}).join('')
    || '<tr><td colspan="3" style="padding:8px">Nenhum valor aqui neste filtro.</td></tr>';
}
function renderizar(){
  if(!_reclassificado){_reclassificado=true;let mudou=false;dados.lancamentos.forEach(l=>{if(l.categoria==='Outros'){const c=categorizar(l.descricao,l.tipo);if(c!=='Outros'){l.categoria=c;mudou=true;}}});if(mudou)salvar();}
  // selects de categoria
  const opcoes = dados.categorias.map(c => '<option>'+c+'</option>').join('');
  const sel = document.getElementById('categoria'); const catSel = sel.value;
  sel.innerHTML = opcoes; if(catSel) sel.value = catSel;
  const filtroCat = document.getElementById('filtroCategoria'); const catAtual = filtroCat.value;
  filtroCat.innerHTML = '<option value="">Todas</option>' + opcoes; filtroCat.value = catAtual;
  document.getElementById('limiteCategoria').innerHTML = opcoes;

  const av = modo === 'avancado';
  const mesFiltro = document.getElementById('filtroMes').value;
  const tipoFiltro = document.getElementById('filtroTipo').value;
  const statusFiltro = document.getElementById('filtroStatus').value;
  const busca = document.getElementById('filtroBusca').value.trim().toLowerCase();
  const visiveis = dados.lancamentos.filter(l =>
    (!mesFiltro || (l.data||'').startsWith(mesFiltro)) &&
    (!catAtual || l.categoria === catAtual) &&
    (!tipoFiltro || l.tipo === tipoFiltro) &&
    (!statusFiltro || l.status === statusFiltro) &&
    (!formaFiltro || l.forma === formaFiltro) &&
    (!descricaoFiltro || l.descricao === descricaoFiltro) &&
    (!busca || (l.descricao+' '+l.categoria+' '+l.forma+' '+(l.observacao||'')).toLowerCase().includes(busca)));

  // KPIs do mês atual (sempre, nos dois modos)
  const doMes = dados.lancamentos.filter(l => (l.data||'').startsWith(mesFiltro || mesAtual()));
  const entradasMes = doMes.filter(l=>l.tipo==='receita').reduce((s,l)=>s+l.valor,0);
  const saidasMes = doMes.filter(l=>l.tipo==='despesa').reduce((s,l)=>s+l.valor,0);
  const pendentes = dados.lancamentos.filter(l=>l.tipo==='despesa' && l.status==='pendente');
  const dividasAbertas = dados.dividas.filter(d=>!d.paga).reduce((s,d)=>s+d.valor,0);
  document.getElementById('kpiEntradas').textContent = fmt(entradasMes);
  document.getElementById('kpiEntradasDetalhe').textContent = doMes.filter(l=>l.tipo==='receita').length + ' lançamento(s) no mês';
  document.getElementById('kpiSaidas').textContent = fmt(saidasMes);
  document.getElementById('kpiSaidasDetalhe').textContent = doMes.filter(l=>l.tipo==='despesa').length + ' lançamento(s) no mês';
  document.getElementById('kpiSaldo').textContent = fmt(entradasMes - saidasMes);
  document.getElementById('kpiSaldoDetalhe').textContent = entradasMes > 0 ? Math.round((entradasMes-saidasMes)/entradasMes*100) + '% da entrada sobrou' : 'sem entradas no mês ainda';
  document.getElementById('kpiContas').textContent = fmt(pendentes.reduce((s,l)=>s+l.valor,0) + dividasAbertas);
  document.getElementById('kpiContasDetalhe').textContent = pendentes.length + ' conta(s) pendente(s) • dívidas ' + fmt(dividasAbertas);

  const chips = [];
  if(catAtual) chips.push(['Categoria: '+catAtual, "alternarCategoria('"+catAtual.replaceAll("'","")+"')"]);
  if(tipoFiltro) chips.push([tipoFiltro==='receita'?'Só entradas':'Só saídas', "filtrarPorKpi('"+tipoFiltro+"')"]);
  if(statusFiltro) chips.push([statusFiltro==='pago'?'Pagos/recebidos':'Pendentes', "document.getElementById('filtroStatus').value='';renderizar()"]);
  if(mesFiltro) chips.push(['Mês: '+mesFiltro, "alternarMes('"+mesFiltro+"')"]);
  if(formaFiltro) chips.push(['Forma: '+formaFiltro, "alternarForma('"+formaFiltro+"')"]);
  if(descricaoFiltro) chips.push(['Item: '+descricaoFiltro, "alternarDescricao('"+descricaoFiltro.replaceAll("'","")+"')"]);
  const caixaChips = document.getElementById('chipsFiltros');
  caixaChips.classList.toggle('oculto', chips.length === 0);
  caixaChips.innerHTML = chips.length
    ? '<b>Filtros ativos:</b>' + chips.map(c => '<button class="chip" onclick="'+c[1]+'">'+c[0]+' ✕</button>').join('')
      + '<button class="chip limpar" onclick="limparFiltrosPowerBI()">Limpar todos</button>'
    : '';
  document.getElementById('kpiCardEntradas').classList.toggle('ativo', tipoFiltro === 'receita');
  document.getElementById('kpiCardSaidas').classList.toggle('ativo', tipoFiltro === 'despesa' && statusFiltro !== 'pendente');
  document.getElementById('kpiCardContas').classList.toggle('ativo', tipoFiltro === 'despesa' && statusFiltro === 'pendente');
  document.getElementById('kpiCardSaldo').classList.remove('ativo');

  // Próximas contas
  const lp = document.getElementById('listaPendencias'); lp.innerHTML = '';
  const ordenadas = [...pendentes].sort((a,b)=>(a.data||'').localeCompare(b.data||''));
  ordenadas.slice(0,8).forEach(l => {
    const i = dados.lancamentos.indexOf(l);
    const vencido = l.data && l.data < hojeISO();
    const li = document.createElement('li');
    li.innerHTML = '<span>'+l.descricao+' <span class="etiqueta '+(vencido?'vencido':'pendente')+'">'+(vencido?'vencida':'pendente')+' • '+l.data+'</span></span>'+
      '<span class="despesa">'+fmt(l.valor)+'<button class="mini" onclick="alternarStatus('+i+')">pagar</button></span>';
    lp.appendChild(li);
  });
  document.getElementById('semPendencias').classList.toggle('oculto', ordenadas.length > 0);

  // Lista principal
  const lista = document.getElementById('lista'); lista.innerHTML = '';
  visiveis.forEach(l => {
    const i = dados.lancamentos.indexOf(l);
    const li = document.createElement('li');
    li.innerHTML = '<span>'+l.data+' • '+l.descricao+' <button class="etiqueta" style="cursor:pointer" onclick="alternarCategoria(\''+l.categoria+'\')">'+l.categoria+'</button> <button class="etiqueta" style="cursor:pointer" onclick="alternarForma(\''+l.forma+'\')">'+l.forma+'</button> '+
      '<span class="etiqueta '+(l.status==='pago'?'pago':'pendente')+'">'+(l.status==='pago'?(l.tipo==='receita'?'recebido':'pago'):'pendente')+'</span></span>'+
      '<span class="'+l.tipo+'">'+(l.tipo==='receita'?'+':'−')+' '+fmt(l.valor)+
      '<button class="mini" onclick="alternarStatus('+i+')">'+(l.status==='pago'?'reabrir':'baixar')+'</button>'+
      '<button class="mini" onclick="editar('+i+')">editar</button> <button class="mini excluir" onclick="excluir('+i+')">excluir</button></span>';
    lista.appendChild(li);
  });
  document.getElementById('semLancamentos').classList.toggle('oculto', visiveis.length > 0);

  // Gráficos
  const porCategoria = {}, porMes = {};
  visiveis.forEach(l => {
    const mes = (l.data||'').slice(0,7);
    porMes[mes] = porMes[mes] || {entradas:0, saidas:0};
    if(l.tipo==='receita') porMes[mes].entradas += l.valor;
    else { porMes[mes].saidas += l.valor; porCategoria[l.categoria] = (porCategoria[l.categoria]||0) + l.valor; }
  });
  desenhar('graficoCategorias','doughnut', Object.keys(porCategoria),
    [{ data:Object.values(porCategoria), backgroundColor:CORES }],
    cat => alternarCategoria(cat));

  // Resumo por categoria com barras dentro das células (ideia Power BI)
  const resumoCat={};
  visiveis.forEach(l=>{const r=resumoCat[l.categoria]=resumoCat[l.categoria]||{e:0,s:0,qe:0,qs:0};if(l.tipo==='receita'){r.e+=l.valor;r.qe++;}else{r.s+=l.valor;r.qs++;}});
  window._resumoCat=resumoCat; desenharResumo();
  const meses = Object.keys(porMes).sort();
  document.getElementById('btnVoltarGrafico').classList.toggle('oculto', !detalheGrafico && !catAtual);
  if(detalheGrafico){
    const nomeTipo = detalheGrafico === 'receita' ? 'entradas' : 'saídas';
    document.getElementById('tituloGraficoMeses').textContent =
      'Detalhe das ' + nomeTipo + (mesFiltro ? ' de ' + mesFiltro : '') + ' — cada item separado';
    const porItem = {};
    visiveis.filter(l => l.tipo === detalheGrafico).forEach(l => {
      porItem[l.descricao] = (porItem[l.descricao] || 0) + l.valor;
    });
    const itens = Object.keys(porItem).sort((a,b) => porItem[b] - porItem[a]);
    desenhar('graficoMeses','bar', itens.map((_,i)=>String(i+1)), [
      { label: detalheGrafico === 'receita' ? 'Entradas' : 'Saídas',
        data: itens.map(i => porItem[i]),
        backgroundColor: detalheGrafico === 'receita' ? '#15803D' : '#EF5E31' }],
      num => alternarDescricao(itens[+num-1]), itens);
    mostrarLegendaDetalhe(itens.map(i=>[i,porItem[i]]));
  } else if(catAtual){
    // Zoom na categoria: cada sub-lançamento aparece separado
    document.getElementById('tituloGraficoMeses').textContent = 'Detalhe da categoria ' + catAtual + ' (clique nela de novo para voltar)';
    const porDescricao = {};
    visiveis.forEach(l => {
      porDescricao[l.descricao] = porDescricao[l.descricao] || {entradas:0, saidas:0};
      if(l.tipo==='receita') porDescricao[l.descricao].entradas += l.valor;
      else porDescricao[l.descricao].saidas += l.valor;
    });
    const descricoes = Object.keys(porDescricao);
    desenhar('graficoMeses','bar', descricoes.map((_,i)=>String(i+1)), [
      { label:'Entradas', data:descricoes.map(d=>porDescricao[d].entradas), backgroundColor:'#15803D' },
      { label:'Saídas', data:descricoes.map(d=>porDescricao[d].saidas), backgroundColor:'#EF5E31' }],
      num => alternarDescricao(descricoes[+num-1]), descricoes);
    mostrarLegendaDetalhe(descricoes.map(d=>[d,porDescricao[d].entradas+porDescricao[d].saidas]));
  } else {
    document.getElementById('tituloGraficoMeses').textContent = 'Entradas × saídas por mês';
    mostrarLegendaDetalhe([]);
    desenhar('graficoMeses','bar', meses, [
      { label:'Entradas', data:meses.map(m=>porMes[m].entradas), backgroundColor:'#15803D' },
      { label:'Saídas', data:meses.map(m=>porMes[m].saidas), backgroundColor:'#EF5E31' }],
      (mes, rotulo) => expandirColuna(mes, rotulo));
  }
  if(av){
    let acumulado = 0;
    desenhar('graficoSaldo','line', meses, [
      { label:'Saldo acumulado', borderColor:'#1A4B9F', backgroundColor:'rgba(239,94,49,.18)', fill:true, tension:.3,
        data:meses.map(m => acumulado += porMes[m].entradas - porMes[m].saidas) }]);

    // Score simples de saúde financeira (ideia do ProsperFin)
    const taxaPoupanca = entradasMes > 0 ? Math.max(0,(entradasMes-saidasMes)/entradasMes) : 0;
    const fixas = doMes.filter(l=>l.tipo==='despesa' && l.natureza==='fixa').reduce((s,l)=>s+l.valor,0);
    const pesoFixo = entradasMes > 0 ? fixas/entradasMes : 1;
    let score = Math.round(Math.min(60, taxaPoupanca*200) + Math.max(0, 40 - Math.max(0,pesoFixo-0.5)*80));
    score = Math.max(0, Math.min(100, score));
    document.getElementById('scoreValor').textContent = entradasMes > 0 ? score + ' / 100' : '—';
    document.getElementById('scoreTexto').textContent = entradasMes === 0 ? 'Lance uma entrada neste mês para calcular.'
      : score >= 80 ? 'Excelente: você está guardando bem.' : score >= 60 ? 'Bom: caminho certo, dá para apertar um pouco.'
      : score >= 40 ? 'Atenção: saídas pesadas neste mês.' : 'Crítico: revise as saídas fixas e pendências.';
    document.getElementById('scoreDetalhes').textContent = entradasMes > 0
      ? 'Poupança do mês: ' + Math.round(taxaPoupanca*100) + '% • custos fixos: ' + Math.round(pesoFixo*100) + '% da entrada (ideal abaixo de 50%).' : '';

    // Dívidas
    const ld = document.getElementById('listaDividas'); ld.innerHTML = '';
    dados.dividas.forEach((d,i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span style="'+(d.paga?'text-decoration:line-through':'')+'">'+d.descricao+(d.vencimento?' • vence '+d.vencimento:'')+'</span>'+
        '<span>'+fmt(d.valor)+'<button class="mini" onclick="pagarDivida('+i+')">'+(d.paga?'reabrir':'pagar')+'</button></span>';
      ld.appendChild(li);
    });

    // Metas com aporte mensal sugerido
    const lm = document.getElementById('listaMetas'); lm.innerHTML = '';
    dados.metas.forEach((m,i) => {
      const pct = Math.min(100, Math.round(m.guardado/m.valor*100));
      let aporte = '';
      if(m.dataAlvo && m.guardado < m.valor){
        const mesesRestantes = Math.max(1, Math.ceil((new Date(m.dataAlvo) - new Date()) / (1000*60*60*24*30)));
        aporte = ' • guarde ' + fmt((m.valor-m.guardado)/mesesRestantes) + '/mês';
      }
      const div = document.createElement('div');
      div.innerHTML = '<p><b>'+m.descricao+'</b>: '+fmt(m.guardado)+' de '+fmt(m.valor)+' ('+pct+'%)'+aporte+
        '<button class="mini" onclick="guardarMeta('+i+')">+ guardar</button></p>'+
        '<div class="barra"><div style="width:'+pct+'%"></div></div>';
      lm.appendChild(div);
    });

    // Limites por categoria
    const ll = document.getElementById('listaLimites'); ll.innerHTML = '';
    Object.entries(dados.limites).forEach(([cat, limite]) => {
      const gasto = doMes.filter(l=>l.tipo==='despesa' && l.categoria===cat).reduce((s,l)=>s+l.valor,0);
      const pct = Math.min(100, Math.round(gasto/limite*100));
      const cor = pct >= 100 ? 'var(--vermelho)' : pct >= 80 ? 'var(--amarelo)' : 'var(--verde)';
      const div = document.createElement('div');
      div.innerHTML = '<p><b>'+cat+'</b>: '+fmt(gasto)+' de '+fmt(limite)+' ('+pct+'%)</p>'+
        '<div class="barra"><div style="width:'+pct+'%;background:'+cor+'"></div></div>';
      ll.appendChild(div);
    });
  }
}

aplicarTema(localStorage.getItem('controleFinanceiroTema') || 'claro');
['usuario','senha'].forEach(id => document.getElementById(id).addEventListener('keydown', e => { if(e.key === 'Enter') entrar(); }));
prepararLogin();
function alternarTelaCheia(){var el=document.documentElement;if(document.fullscreenElement){document.exitFullscreen()}else if(el.requestFullscreen){el.requestFullscreen()}else if(el.webkitRequestFullscreen){el.webkitRequestFullscreen()}}
document.body.appendChild(document.getElementById('btnMenu'));document.body.appendChild(document.getElementById('menuLateral'));
function irExportar(){definirModo('avancado');var sec=document.getElementById('secaoExportar');sec.classList.add('aberto');sec.querySelector('.acordeao-corpo').classList.remove('oculto');sec.scrollIntoView({behavior:'smooth',block:'start'});}


function categorizar(desc,tipo){
  const d=(desc||'').toLowerCase();
  const regras=[
    [/igreja|dízimo|dizimo|oferta|assembleia|evangelica|evangélica/,'Igreja'],
    [/posto|combust|gasolina|etanol|pacheco|oficina|pneu|óleo|oleo|carro|moto|uber|99|ônibus|onibus/,'Carro e transporte'],
    [/mercado|supermercado|atacad|açaí|acai|padaria|açougue|acougue/,'Supermercado'],
    [/cartão|cartao|fatura/,'Cartão'],
    [/farmácia|farmacia|drogaria|hospital|clínica|clinica|médico|medico|plano de saúde/,'Saúde'],
    [/escola|curso|faculdade|livro|senai|educa/,'Estudos'],
    [/aluguel|condomínio|condominio|energia|água|agua|internet|telefone|tim|vivo|claro|oi\b/,'Moradia e contas'],
    [/restaurante|lanchonete|pizza|ifood|delivery|cinema|lazer/,'Lazer'],
    [/salário|salario|proventos|pagamento de salário/,'Salário'],
    [/iof|tarifa|juros|anuidade|seguro/,'Tarifas e juros'],
    [/equatorial|boleto|água|agua|energia/,'Moradia e contas'],
    [/pix - enviado|transferência|transferencia/,'Transferências'],
    [/rende fácil|rende facil|aplicação|aplicacao|resgate/,'Aplicações'], 
  ];
  for(const [re,nome] of regras){ if(re.test(d)){ if(!dados.categorias.includes(nome))dados.categorias.push(nome); return nome; } }
  return tipo==='receita'?'Outros':'Outros';
}
function reclassificarOutros(){
  let n=0; dados.lancamentos.forEach(l=>{ if(l.categoria==='Outros'){const c=categorizar(l.descricao,l.tipo); if(c!=='Outros'){l.categoria=c;n++;}} });
  salvar(); renderizar(); alert(n+' lançamento(s) reclassificados automaticamente. Os demais continuam em Outros para você editar.');
}

// ===== Importar extrato bancário (PDF/CSV) =====
let extratoPendente=[]; let editandoIndice=-1;
function abrirImportarExtrato(){document.getElementById('arquivoExtrato').click();}
async function lerArquivoExtrato(input){
  const arq=input.files[0]; if(!arq)return;
  try{
    let texto='';
    if(/\.pdf$/i.test(arq.name)){
      if(!window.pdfjsLib){await new Promise((ok,err)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';s.onload=ok;s.onerror=err;document.head.appendChild(s);});}
      pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      const buf=await arq.arrayBuffer(); const pdf=await pdfjsLib.getDocument({data:buf}).promise;
      for(let p=1;p<=pdf.numPages;p++){const pg=await pdf.getPage(p);const tc=await pg.getTextContent();
        let linha='',ultY=null;
        tc.items.forEach(it=>{const y=Math.round(it.transform[5]);if(ultY!==null&&Math.abs(y-ultY)>2){texto+=linha+'\n';linha='';}linha+=it.str+' ';ultY=y;});
        texto+=linha+'\n';}
    }else{texto=await arq.text();}
    extratoPendente=analisarExtrato(texto);
    mostrarPreviaExtrato();
  }catch(e){alert('Não consegui ler esse extrato. Confira se é o PDF do banco e tente de novo.');}
  input.value='';
}
function analisarExtrato(texto){
  const linhas=texto.split(/\n/).map(l=>l.trim()).filter(Boolean);
  const itens=[];
  for(let i=0;i<linhas.length;i++){
    const m=linhas[i].match(/(\d{2})\/(\d{2})\/(\d{4}).*?([\d.]+,\d{2})\s*\(([+-])\)/);
    if(!m)continue;
    if(/saldo anterior/i.test(linhas[i]))continue;
    const valor=parseFloat(m[4].replace(/\./g,'').replace(',','.'));
    let desc='';
    for(let j=i-1;j>=Math.max(0,i-3)&&!desc;j--){if(!/\d{2}\/\d{2}\/\d{4}/.test(linhas[j])&&!/^(dia|lote|documento|histórico|valor|lançamentos)/i.test(linhas[j]))desc=linhas[j];}
    const depois=linhas[i+1]||'';
    if(depois&&!/\d{2}\/\d{2}\/\d{4}/.test(depois)&&!/saldo/i.test(depois))desc=(desc?desc+' — ':'')+depois.replace(/^\d{2}\/\d{2}\s+\d{2}:\d{2}\s*/,'');
    desc=desc.replace(/\s+/g,' ').trim()||'Lançamento do extrato';
    itens.push({data:m[3]+'-'+m[2]+'-'+m[1],descricao:desc.slice(0,90),valor,tipo:m[5]==='+'?'receita':'despesa',categoria:categorizar(desc,m[5]==='+'?'receita':'despesa'),forma:'Conta corrente',status:'pago',obs:'Importado do extrato'});
  }
  return itens;
}
function mostrarPreviaExtrato(){
  const gav=document.getElementById('gavetaExtrato'),lista=document.getElementById('listaExtrato');
  if(!extratoPendente.length){alert('Nenhum lançamento encontrado nesse extrato.');return;}
  const entradas=extratoPendente.filter(l=>l.tipo==='receita').reduce((a,l)=>a+l.valor,0);
  const saidas=extratoPendente.filter(l=>l.tipo==='despesa').reduce((a,l)=>a+l.valor,0);
  document.getElementById('resumoExtrato').textContent=extratoPendente.length+' lançamentos encontrados · Entradas '+fmt(entradas)+' · Saídas '+fmt(saidas)+'. Confira e confirme para inserir. Lançamentos repetidos (mesma data, descrição e valor) são ignorados.';
  lista.innerHTML=extratoPendente.map((l,i)=>'<label style="display:flex;gap:8px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--borda,#e2e8f0)"><input type="checkbox" checked data-extrato="'+i+'" style="margin-top:3px"><span style="flex:1"><b>'+l.data.split('-').reverse().join('/')+'</b> · '+l.descricao+'</span><b style="color:'+(l.tipo==='receita'?'#15803D':'#DC2626')+'">'+(l.tipo==='receita'?'+':'-')+' '+fmt(l.valor)+'</b></label>').join('');
  gav.classList.add('aberta');
}
function fecharExtrato(){document.getElementById('gavetaExtrato').classList.remove('aberta');}
function confirmarExtrato(){
  const marcados=[...document.querySelectorAll('[data-extrato]:checked')].map(c=>extratoPendente[+c.dataset.extrato]);
  let inseridos=0,ignorados=0;
  marcados.forEach(l=>{
    const dup=dados.lancamentos.some(x=>x.data===l.data&&x.valor===l.valor&&x.descricao===l.descricao);
    if(dup){ignorados++;return;}
    dados.lancamentos.push(Object.assign({id:Date.now()+Math.random()},l));inseridos++;
  });
  salvar();renderizar();fecharExtrato();
  alert(inseridos+' lançamentos inseridos'+(ignorados?' · '+ignorados+' repetidos ignorados':'')+'.');
}
