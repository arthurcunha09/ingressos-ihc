/* Preparação compartilhada das capturas; percorre o mesmo fluxo da interface. */
async function reservar(page, ctx, id = 3) {
  await page.evaluate((id) => { location.hash = 'compra/' + id; }, id);
  await page.waitForSelector('#cu3-reservar');
  await page.click('[data-mais="inteira"]');
  await page.click('[data-mais="meia"]');
  await page.click('#cu3-reservar');
  await page.waitForSelector('[data-tempo]');
}
async function identificar(page, ctx) {
  await reservar(page, ctx);
  await page.click('a[href*="compra/identificacao/"]');
  await page.fill('#cu4-nome', 'Marina Silva');
  await page.fill('#cu4-cpf', '11144477735');
  await page.click('#cu4-identificacao [type="submit"]');
  await page.waitForSelector('#cu4-pagamento');
}
async function revisar(page, ctx, cartao = false, simulacao = 'aprovado') {
  await identificar(page, ctx);
  if (cartao) {
    await page.check('[name="forma"][value="cartao"]');
    await page.fill('#cu4-numero', '4111111111111111');
    await page.fill('#cu4-validade', '12/39');
    await page.fill('#cu4-cvv', '123');
    await page.click('.ferramentas-teste summary');
    await page.selectOption('#cu5-simulacao', simulacao);
  }
  await page.click('#cu4-pagamento [type="submit"]');
  await page.waitForSelector('#cu4-confirmar');
}
async function pagar(page, ctx, cartao = false, simulacao = 'aprovado') {
  await revisar(page, ctx, cartao, simulacao);
  await page.click('#cu4-confirmar');
  await page.waitForURL(/#pedido\//);
  await page.waitForSelector('#cu5-consultar, a[href*="#ingresso/"]');
}
async function cancelamento(page, ctx) {
  await pagar(page, ctx, true);
  await page.waitForSelector('a[href*="#compras/pedido/"]');
  await page.click('a[href*="#compras/pedido/"]');
  await page.click('a[href*="#cancelamento/"]');
  await page.fill('#cu7-motivo', 'Não poderei comparecer ao evento.');
  await page.click('.cu7-formulario [type="submit"]');
  await page.waitForSelector('#cu7-confirmar');
}
module.exports = { reservar, identificar, revisar, pagar, cancelamento };
