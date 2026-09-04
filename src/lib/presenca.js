// Store compartilhado de presença: liga o heartbeat da sidebar (IndicadorOnline)
// às páginas que mostram quem está visualizando a mesma folha.

let contextoVisualizacao = '';
let usuariosOnline = [];
const ouvintes = new Set();

// Contexto do que o usuário logado está vendo agora (ex: 'acabamento:<folhaId>')
export function setContextoVisualizacao(valor) {
  contextoVisualizacao = valor || '';
}

export function getContextoVisualizacao() {
  return contextoVisualizacao;
}

// Lista de usuários online, publicada a cada heartbeat
export function setUsuariosOnline(lista) {
  usuariosOnline = lista || [];
  ouvintes.forEach(fn => fn(usuariosOnline));
}

export function inscreverUsuariosOnline(fn) {
  ouvintes.add(fn);
  fn(usuariosOnline);
  return () => ouvintes.delete(fn);
}