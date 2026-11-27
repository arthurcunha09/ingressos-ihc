module.exports = [
  { arquivo: 'cu1-1-filtros.png', rota: 'lista', paginaInteira: true, preparar: async (p) => { await p.click('.cu1-filtros summary'); await p.selectOption('#cu1-categoria', 'Teatro'); await p.click('#cu1-busca [type="submit"]'); } },
  { arquivo: 'cu1-2-vazio.png', rota: 'lista', preparar: async (p) => { await p.fill('#campo-busca', 'Evento inexistente'); } },
  { arquivo: 'cu1-3-falha.png', rota: 'lista', preparar: async (p) => { await p.click('.ferramentas-teste summary'); await p.click('#cu1-falha'); await p.evaluate(() => scrollTo(0, 0)); } }
];
