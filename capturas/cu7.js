const f = require('./fluxo');
module.exports = [
  { arquivo: 'cu7-1-consulta.png', rota: 'compras', paginaInteira: true, preparar: async (p) => { await p.fill('#cu7-cpf', '12345678909'); await p.click('#cu7-consulta [type="submit"]'); await p.waitForSelector('.cu7-pedido'); } },
  { arquivo: 'cu7-2-revisao.png', rota: 'lista', paginaInteira: true, preparar: f.cancelamento },
  { arquivo: 'cu7-3-confirmado.png', rota: 'lista', paginaInteira: true, preparar: async (p, c) => { await f.cancelamento(p, c); await p.click('#cu7-confirmar'); await p.waitForSelector('.aviso--sucesso'); } },
  { arquivo: 'cu7-4-inelegivel.png', rota: 'compras', preparar: async (p) => { await p.fill('#cu7-cpf', '12345678909'); await p.click('#cu7-consulta [type="submit"]'); await p.waitForSelector('.cu7-pedido'); await p.click('a[href="#compras/pedido/47102"]'); } }
];
