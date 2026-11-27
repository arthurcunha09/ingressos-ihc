const f = require('./fluxo');
module.exports = [
  { arquivo: 'cu4-1-identificacao.png', rota: 'lista', paginaInteira: true, preparar: async (p, c) => { await f.reservar(p, c); await p.click('a[href*="compra/identificacao/"]'); } },
  { arquivo: 'cu4-2-campos-invalidos.png', rota: 'lista', paginaInteira: true, preparar: async (p, c) => { await f.reservar(p, c); await p.click('a[href*="compra/identificacao/"]'); await p.fill('#cu4-cpf', '12345678900'); await p.click('#cu4-identificacao [type="submit"]'); } },
  { arquivo: 'cu4-3-pagamento.png', rota: 'lista', preparar: f.identificar },
  { arquivo: 'cu4-4-revisao.png', rota: 'lista', paginaInteira: true, preparar: f.revisar },
  { arquivo: 'cu4-5-cartao-escuro.png', rota: 'lista', esquemaDeCor: 'dark', paginaInteira: true, preparar: async (p, c) => { await f.identificar(p, c); await p.check('[value="cartao"]'); } }
];
