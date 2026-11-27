const f = require('./fluxo');
module.exports = [
  { arquivo: 'cu5-1-pix-pendente.png', rota: 'lista', paginaInteira: true, preparar: f.pagar },
  { arquivo: 'cu5-2-aprovado.png', rota: 'lista', paginaInteira: true, preparar: async (p, c) => { await f.pagar(p, c, true); await p.waitForSelector('a[href*="#ingresso/"]'); } },
  { arquivo: 'cu5-3-recusado.png', rota: 'lista', preparar: async (p, c) => { await f.pagar(p, c, true, 'recusado'); await p.waitForSelector('a[href*="compra/pagamento/"]'); await p.evaluate(() => scrollTo(0, 0)); } },
  { arquivo: 'cu5-4-falha-comunicacao.png', rota: 'lista', preparar: async (p, c) => { await f.pagar(p, c, true, 'falha'); await p.evaluate(() => scrollTo(0, 0)); } },
  { arquivo: 'cu5-5-pix-expirado.png', rota: 'lista', preparar: async (p, c) => { await f.pagar(p, c); await p.click('.ferramentas-teste summary'); await p.click('#cu5-expirar'); await p.waitForSelector('a[href*="compra/resumo/"]'); await p.evaluate(() => scrollTo(0, 0)); } }
];
