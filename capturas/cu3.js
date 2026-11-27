const f = require('./fluxo');
module.exports = [
  { arquivo: 'cu3-1-selecao.png', rota: 'compra/3', paginaInteira: true, preparar: async (p) => { for (let i = 0; i < 3; i++) await p.click('[data-mais="inteira"]'); await p.click('[data-mais="meia"]'); } },
  { arquivo: 'cu3-2-reserva.png', rota: 'lista', preparar: f.reservar },
  { arquivo: 'cu3-3-esgotado.png', rota: 'compra/2', paginaInteira: true },
  { arquivo: 'cu3-4-indisponibilidade.png', rota: 'compra/3', paginaInteira: true, preparar: async (p) => { await p.click('[data-mais="inteira"]'); await p.click('.ferramentas-teste summary'); await p.click('#cu3-falta'); await p.click('#cu3-reservar'); await p.waitForSelector('[data-erro] [role="alert"]'); await p.waitForSelector('#toast', { state: 'hidden' }); } },
  { arquivo: 'cu3-5-aviso-tempo.png', rota: 'lista', preparar: async (p, c) => { await f.reservar(p, c); await p.click('.ferramentas-teste summary'); await p.click('#cu3-alertar'); await p.waitForSelector('[data-alerta-tempo]:not(:empty)'); await p.evaluate(() => scrollTo(0, 0)); } },
  { arquivo: 'cu3-6-expirada.png', rota: 'lista', preparar: async (p, c) => { await f.reservar(p, c); await p.click('.ferramentas-teste summary'); await p.click('#cu3-expirar'); await p.waitForSelector('#cu3-refazer'); } }
];
