/* Capturas do CU2 – Visualizar detalhes do evento */

async function rolarAte(page, seletor) {
  await page.evaluate((s) => {
    const el = document.querySelector(s);
    const topo = el.getBoundingClientRect().top + window.scrollY - 64; // desconta o cabeçalho fixo
    window.scrollTo(0, topo);
  }, seletor);
}

module.exports = [
  {
    arquivo: 'cu2-1-lista.png',
    rota: 'lista'
  },
  {
    arquivo: 'cu2-2-detalhes.png',
    rota: 'evento/1',
    paginaInteira: true
  },
  {
    // R2.1: meia-entrada esgotada sem esconder a inteira
    arquivo: 'cu2-3-esgotado.png',
    rota: 'evento/2',
    preparar: (page) => rolarAte(page, '#secao-ingressos')
  },
  {
    // R2.1: evento totalmente esgotado, com aviso no topo da seção
    arquivo: 'cu2-3b-todo-esgotado.png',
    rota: 'evento/5',
    preparar: (page) => rolarAte(page, '#secao-ingressos')
  },
  {
    // R2.3: falha de carregamento
    arquivo: 'cu2-4-erro.png',
    rota: 'evento/99'
  }
];
