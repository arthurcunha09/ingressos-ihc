/* Testes de comportamento do protótipo em file://, sem servidor. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs/promises');
const { PDFDocument, PDFName, PDFArray, PDFRawStream, decodePDFRawStream } = require('../js/vendor/pdf-lib.min.js');
const f = require('../capturas/fluxo');
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
let browser;
const erros = [];
const inicioReal = Date.now();
before(async () => {
  for (const opt of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try { browser = await chromium.launch(opt); break; } catch (e) { /* próximo navegador */ }
  }
  assert.ok(browser, 'Chromium, Chrome ou Edge necessário');
});
after(async () => { if (browser) await browser.close(); assert.deepEqual(erros, [], 'Nenhum erro JavaScript no navegador'); });
async function abrir(rota = 'lista', options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', ...options });
  await ctx.addInitScript(({ real }) => {
    const Original = Date;
    const deslocamento = new Original('2026-11-26T12:00:00-03:00').getTime() - real;
    window.Date = class extends Original {
      constructor(...args) { super(...(args.length ? args : [Original.now() + deslocamento])); }
      static now() { return Original.now() + deslocamento; }
    };
  }, { real: inicioReal });
  const page = await ctx.newPage();
  page.on('pageerror', e => erros.push(e.message));
  await page.goto(url + '#' + rota);
  await page.waitForSelector('h1');
  return { page, ctx };
}
async function ir(page, rota, seletor = 'h1') {
  await page.evaluate(rota => App.ir(rota), rota);
  await page.waitForURL(url + '#' + rota);
  await page.waitForSelector(seletor);
}
async function estado(page) { return page.evaluate(() => App.compras.atualizar()); }
async function pedidoNovo(page) { return (await estado(page)).pedidos.find(p => !p.exemplo); }
async function aprovarPix(page) {
  await page.click('.ferramentas-teste summary');
  await page.click('#cu5-aprovar');
  await page.waitForSelector('a[href*="#ingresso/"]');
}

async function baixarPdf(page, nome) {
  const aguardar = page.waitForEvent('download');
  await page.click('#baixar-pdf');
  const download = await aguardar;
  assert.equal(await download.failure(), null);
  assert.equal(download.suggestedFilename(), nome);
  const pasta = path.resolve(__dirname, '../tmp/pdfs/ingressos');
  await fs.mkdir(pasta, { recursive: true });
  const arquivo = path.join(pasta, nome);
  await download.saveAs(arquivo);
  const bytes = await fs.readFile(arquivo);
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  const doc = await PDFDocument.load(bytes);
  // Inspeciona os operadores reais do PDF: texto, QR vetorial e máscaras.
  const streams = doc.getPages().flatMap(p => {
    const conteudo = p.node.lookup(PDFName.of('Contents'));
    const partes = conteudo instanceof PDFArray ? conteudo.asArray() : [conteudo];
    return partes.map(r => Buffer.from(decodePDFRawStream(doc.context.lookup(r, PDFRawStream)).decode()).toString('latin1'));
  }).join('\n');
  return { doc, streams };
}

test('CU6 PDF: download válido em file://, recarga offline e QR vetorial', async () => {
  const { page, ctx } = await abrir('ingresso/ENT-9M2D-7HXA');
  await ctx.setOffline(true); await page.reload(); await page.waitForSelector('#baixar-pdf');
  const { doc, streams } = await baixarPdf(page, 'ingresso-ENT-9M2D-7HXA.pdf');
  assert.equal(doc.getPageCount(), 1);
  assert.match(doc.getTitle(), /Válido/);
  assert.ok((streams.match(/\nh\nf\n/g) || []).length > 300, 'QR desenhado com módulos vetoriais');
  assert.ok(!streams.includes(Buffer.from('12345678909').toString('hex').toUpperCase()), 'CPF completo ausente');
  await page.waitForFunction(() => document.querySelector('#cu6-pdf-status').textContent.includes('PDF preparado'));
  assert.ok(await page.isEnabled('#baixar-pdf'));
  await ctx.close();
});

test('CU6 PDF: utilizados, cancelados e datas passadas não exportam QR de entrada', async () => {
  const { page, ctx } = await abrir();
  for (const [codigo, status] of [['ENT-4C8B-1LZT', 'Utilizado'], ['ENT-2R6W-5NQE', 'Cancelado'], ['ENT-7F3K-2Q9P', 'Não utilizado']]) {
    if (status === 'Não utilizado') await page.evaluate(() => {
      const s = App.compras.atualizar();
      s.pedidos.find(p => p.id === '48213').ingressos[0].data = '2020-01-01';
      App.armazenamento.gravar('cu4.estado.v1', s); App.compras.atualizar();
    });
    await ir(page, 'ingresso/' + codigo, '#baixar-pdf');
    const { doc, streams } = await baixarPdf(page, 'ingresso-' + codigo + '.pdf');
    assert.ok(doc.getTitle().includes(status));
    assert.equal((streams.match(/\nh\nf\n/g) || []).length, 1, 'Somente fundo de situação, sem módulos de QR');
  }
  await ctx.close();
});

test('CU6 PDF: uso ocorrido durante geração e falha recuperável', async () => {
  const { page, ctx } = await abrir('ingresso/ENT-9M2D-7HXA');
  await page.evaluate(() => {
    window.criarPdfOriginal = PDFLib.PDFDocument.create;
    PDFLib.PDFDocument.create = async function () { throw new Error('Falha de teste'); };
  });
  await page.click('#baixar-pdf');
  await page.waitForFunction(() => document.querySelector('#cu6-pdf-status').textContent.includes('tentar novamente'));
  assert.ok(await page.isEnabled('#baixar-pdf'));
  await page.evaluate(() => {
    PDFLib.PDFDocument.create = async function () {
      PDFLib.PDFDocument.create = window.criarPdfOriginal;
      App.armazenamento.gravar('cu6.situacoes', { 'ENT-9M2D-7HXA': { situacao: 'utilizado', utilizadoAs: '12:32' } });
      return window.criarPdfOriginal();
    };
  });
  const { doc, streams } = await baixarPdf(page, 'ingresso-ENT-9M2D-7HXA.pdf');
  assert.match(doc.getTitle(), /Utilizado às 12:32/);
  assert.equal((streams.match(/\nh\nf\n/g) || []).length, 1);
  await ctx.close();
});

test('CU6 PDF: compra recém-aprovada, nomes extensos, acentos e outros alfabetos', async () => {
  const { page, ctx } = await abrir();
  await f.pagar(page); await aprovarPix(page);
  const p = await pedidoNovo(page), codigo = p.ingressos[0].codigo;
  await ir(page, 'ingresso/' + codigo, '#baixar-pdf');
  const { doc } = await baixarPdf(page, 'ingresso-' + codigo + '.pdf');
  assert.match(doc.getTitle(), /Válido/);
  const teste = await page.evaluate(async () => {
    var i = { ...App.dados.ingressos[0], titular: 'João Gonçalves ' + 'Conceição '.repeat(35) + '山田 🎟️', evento: { nome: 'São João - Música & Emoção', local: 'Praça da Estação', endereco: 'Avenida '.repeat(55) } };
    var r = await App.pdfIngresso.gerar(i);
    return Array.from(r.bytes);
  });
  const arquivo = path.resolve(__dirname, '../tmp/pdfs/ingressos/nome-longo.pdf');
  await fs.writeFile(arquivo, Buffer.from(teste));
  const longo = await PDFDocument.load(Uint8Array.from(teste));
  assert.ok(longo.getPageCount() >= 2, 'Conteúdo longo ganha páginas sem ser cortado');
  await ctx.close();
});

test('CU6 PDF: sair da tela durante geração não baixa arquivo da tela anterior', async () => {
  const { page, ctx } = await abrir('ingresso/ENT-9M2D-7HXA');
  const downloads = [];
  page.on('download', d => downloads.push(d));
  await page.evaluate(() => {
    const original = PDFLib.PDFDocument.create;
    const baixar = App.pdfIngresso.baixar;
    App.pdfIngresso.baixar = function (...args) { window.pdfConcluido = baixar(...args); return window.pdfConcluido; };
    PDFLib.PDFDocument.create = async () => {
      await new Promise(resolve => { window.liberarPdf = resolve; });
      return original();
    };
  });
  await page.click('#baixar-pdf');
  await ir(page, 'lista', '#cu1-busca');
  await page.evaluate(() => window.liberarPdf());
  // Espera a promessa inteira de geração, sem depender de um atraso fixo.
  await page.evaluate(() => window.pdfConcluido);
  assert.deepEqual(downloads, []);
  await ctx.close();
});
test('CU1: filtros combinados, persistência na navegação, vazio, limpeza e recuperação', async () => {
  const { page, ctx } = await abrir();
  await page.click('.cu1-filtros summary');
  await page.selectOption('#cu1-categoria', 'Teatro');
  await page.fill('#cu1-local', 'ouro preto');
  await page.fill('#cu1-data', '2026-12-01');
  await page.click('#cu1-busca [type="submit"]');
  assert.equal(await page.locator('.card-evento').count(), 1);
  await page.click('.card-evento'); await page.waitForSelector('#secao-ingressos');
  await ir(page, 'lista', '#cu1-busca');
  assert.equal(await page.inputValue('#cu1-local'), 'ouro preto');
  assert.equal(await page.inputValue('#cu1-categoria'), 'Teatro');
  await page.fill('#campo-busca', 'inexistente');
  await page.click('#cu1-limpar-vazio');
  assert.equal(await page.locator('.card-evento').count(), 6);
  await page.click('.ferramentas-teste summary'); await page.click('#cu1-falha');
  assert.match(await page.locator('#cu1-resultado').innerText(), /Não foi possível/);
  await page.click('#cu1-tentar'); assert.equal(await page.locator('.card-evento').count(), 6);
  await ctx.close();
});
test('CU2/CU3: esgotamento por tipo, zero bloqueado, 3 inteiras + 1 meia, reserva e recarga', async () => {
  const { page, ctx } = await abrir('compra/2');
  assert.ok(await page.isDisabled('[data-mais="meia"]'));
  assert.ok(await page.isDisabled('#cu3-reservar'));
  await ir(page, 'compra/3', '#cu3-reservar');
  for (let i = 0; i < 3; i++) await page.click('[data-mais="inteira"]');
  await page.click('[data-mais="meia"]');
  assert.match(await page.textContent('#cu3-total'), /245,00/);
  await page.click('#cu3-reservar'); await page.waitForSelector('[data-tempo]');
  const r = (await estado(page)).reservas[0];
  assert.deepEqual(r.itens, { inteira: 3, meia: 1 });
  assert.deepEqual(await page.evaluate(() => App.compras.estoque(3)), { inteira: 117, meia: 63 });
  await page.reload(); await page.waitForSelector('[data-tempo]');
  assert.deepEqual(await page.evaluate(() => App.compras.estoque(3)), { inteira: 117, meia: 63 });
  await ir(page, 'compra/3', '#cu3-reservar');
  await page.click('[data-menos="inteira"]'); await page.click('#cu3-reservar'); await page.waitForSelector('[data-tempo]');
  assert.deepEqual(await page.evaluate(() => App.compras.estoque(3)), { inteira: 118, meia: 63 });
  await ctx.close();
});
test('CU3: aviso, contador fixo, expiração, liberação e refazer em um toque', async () => {
  const { page, ctx } = await abrir(); await f.reservar(page);
  await page.click('.ferramentas-teste summary'); await page.click('#cu3-alertar');
  await page.waitForSelector('[data-alerta-tempo]:not(:empty)');
  await page.evaluate(() => scrollTo(0, 400));
  const box = await page.locator('.cu4-relogio').boundingBox(); assert.ok(box.y >= 55 && box.y < 100);
  await page.click('.ferramentas-teste summary'); await page.click('#cu3-expirar');
  await page.waitForSelector('#cu3-refazer');
  assert.deepEqual(await page.evaluate(() => App.compras.estoque(3)), { inteira: 120, meia: 64 });
  await page.click('#cu3-refazer'); await page.waitForSelector('[data-tempo]');
  assert.deepEqual((await estado(page)).reservas.at(-1).itens, { inteira: 1, meia: 1 });
  await ctx.close();
});
test('CU3: duas abas não reservam o mesmo estoque sob Web Locks', async () => {
  const { page, ctx } = await abrir();
  const outra = await ctx.newPage(); await outra.goto(url);
  const locks = await page.evaluate(() => !!navigator.locks); assert.ok(locks, 'Web Locks disponível no navegador de teste');
  const resultados = await Promise.all([page, outra].map(p => p.evaluate(async () => {
    try { await App.compras.reservar(6, { inteira: 18, meia: 0 }); return 'ok'; } catch (e) { return e.message; }
  })));
  assert.equal(resultados.filter(x => x === 'ok').length, 1);
  assert.ok(resultados.some(x => /Restam 0 inteiras/.test(x)));
  await ctx.close();
});
test('CU4: validação ao lado do campo e nenhuma cobrança com reserva expirada', async () => {
  const { page, ctx } = await abrir(); await f.reservar(page);
  await page.click('a[href*="compra/identificacao/"]');
  await page.fill('#cu4-cpf', '12345678900'); await page.click('[type="submit"]');
  assert.match(await page.textContent('#cu4-nome-erro'), /Informe/);
  assert.match(await page.textContent('#cu4-cpf-erro'), /CPF inválido/);
  await page.fill('#cu4-nome', 'Marina Silva'); await page.fill('#cu4-cpf', '11144477735');
  await page.click('[type="submit"]'); await page.waitForSelector('#cu4-pagamento');
  await page.click('[type="submit"]'); await page.waitForSelector('#cu4-confirmar');
  const rid = (await estado(page)).reservas.at(-1).id;
  const erro = await page.evaluate(async rid => {
    await App.compras.simularTempo(rid, -1);
    try { await App.compras.pagar(rid, 'pix'); return ''; } catch (e) { return e.message; }
  }, rid);
  assert.match(erro, /expirou/); assert.equal((await estado(page)).pedidos.filter(p => !p.exemplo).length, 0);
  await ctx.close();
});
test('CU4/CU5: PIX pendente, recarga, clique repetido e emissão única', async () => {
  const { page, ctx } = await abrir(); await f.pagar(page);
  const p = await pedidoNovo(page); assert.equal(p.status, 'pendente'); assert.equal(p.ingressos.length, 0);
  await page.reload(); await page.waitForSelector('#cu5-consultar');
  const repetido = await page.evaluate(p => App.compras.pagar(p.reservaId, 'pix'), p);
  assert.equal(repetido.id, p.id); assert.equal(repetido.tentativas.length, 1);
  await aprovarPix(page);
  await page.evaluate(id => Promise.all([App.compras.simularResultado(id, 'aprovado'), App.compras.simularResultado(id, 'aprovado')]), p.id);
  const pago = await pedidoNovo(page); assert.equal(pago.ingressos.length, 2);
  assert.equal(new Set(pago.ingressos.map(i => i.codigo)).size, 2);
  await page.reload(); await page.waitForSelector('a[href*="#ingresso/"]');
  assert.equal((await pedidoNovo(page)).ingressos.length, 2);
  assert.deepEqual(await page.evaluate(() => App.compras.estoque(3)), { inteira: 119, meia: 63 });
  await ctx.close();
});
test('CU4: campos do cartão inválidos; dados financeiros não persistem', async () => {
  const { page, ctx } = await abrir(); await f.identificar(page);
  await page.check('[value="cartao"]');
  await page.fill('#cu4-numero', '1234'); await page.fill('#cu4-validade', '01/20'); await page.fill('#cu4-cvv', '1');
  await page.click('#cu4-pagamento [type="submit"]');
  assert.match(await page.textContent('#cu4-numero-erro'), /Confira/);
  assert.match(await page.textContent('#cu4-validade-erro'), /futura/);
  await page.fill('#cu4-numero', '4111111111111111'); await page.fill('#cu4-validade', '12/39'); await page.fill('#cu4-cvv', '999');
  await page.click('#cu4-pagamento [type="submit"]'); await page.waitForSelector('#cu4-confirmar');
  await page.click('#cu4-confirmar'); await page.waitForSelector('a[href*="#ingresso/"]');
  const bruto = await page.evaluate(() => JSON.stringify(localStorage));
  assert.ok(!bruto.includes('4111111111111111') && !bruto.includes('12/39'));
  const p = await pedidoNovo(page); assert.equal(p.status, 'pago');
  assert.ok(!Object.keys(p).some(k => /cvv|numeroCartao|validade/.test(k)));
  await ctx.close();
});
test('CU5: recusado permite nova tentativa no mesmo pedido', async () => {
  const { page, ctx } = await abrir(); await f.pagar(page, null, true, 'recusado');
  await page.waitForSelector('a[href*="compra/pagamento/"]');
  const original = await pedidoNovo(page);
  await page.click('a[href*="compra/pagamento/"]');
  await page.check('[value="pix"]'); await page.click('#cu4-pagamento [type="submit"]');
  await page.click('#cu4-confirmar'); await page.waitForSelector('#cu5-consultar');
  const novo = await pedidoNovo(page); assert.equal(novo.id, original.id); assert.equal(novo.tentativas.length, 2);
  await aprovarPix(page); assert.equal((await pedidoNovo(page)).ingressos.length, 2);
  await ctx.close();
});
test('CU5: timeout continua pendente após a reserva, bloqueando cobrança duplicada', async () => {
  const { page, ctx } = await abrir(); await f.pagar(page, null, true, 'falha');
  const p = await pedidoNovo(page);
  await page.evaluate(p => {
    const s = App.armazenamento.ler('cu4.estado.v1'); s.reservas.find(r => r.id === p.reservaId).expiraEm = Date.now() - 1000; App.armazenamento.gravar('cu4.estado.v1', s);
  }, p);
  await page.reload(); await page.waitForSelector('#cu5-consultar');
  assert.match(await page.textContent('h1'), /verificação/);
  const duplicado = await page.evaluate(p => App.compras.pagar(p.reservaId, 'pix'), p);
  assert.equal(duplicado.id, p.id); assert.equal(duplicado.forma, 'cartao'); assert.equal(duplicado.tentativas.length, 1);
  await page.click('.ferramentas-teste summary'); await page.click('#cu5-aprovar'); await page.waitForSelector('a[href*="#ingresso/"]');
  assert.equal((await pedidoNovo(page)).status, 'pago'); await ctx.close();
});
test('CU5: PIX expirado não emite ingresso e libera estoque', async () => {
  const { page, ctx } = await abrir(); await f.pagar(page);
  await page.click('.ferramentas-teste summary'); await page.click('#cu5-expirar');
  await page.waitForSelector('a[href*="compra/resumo/"]');
  const p = await pedidoNovo(page); assert.equal(p.status, 'expirado'); assert.equal(p.ingressos.length, 0);
  assert.deepEqual(await page.evaluate(() => App.compras.estoque(3)), { inteira: 120, meia: 64 });
  await page.reload(); await page.waitForSelector('a[href*="compra/resumo/"]'); await ctx.close();
});
test('CU6/CU7: compra → consulta por CPF → QR offline → cancelamento → QR invalidado', async () => {
  const { page, ctx } = await abrir(); await f.pagar(page); await aprovarPix(page);
  const p = await pedidoNovo(page), codigo = p.ingressos[0].codigo;
  await ir(page, 'meus-ingressos', '#cpf'); await page.fill('#cpf', '11144477735'); await page.click('#botao-ver');
  await page.waitForSelector('.card-ingresso'); assert.equal(await page.locator('.card-ingresso').count(), 2);
  await page.click('.card-ingresso >> nth=0'); await page.waitForSelector('.qr-cartao__codigo');
  await ctx.setOffline(true); await page.reload(); await page.waitForSelector('.qr-cartao__codigo');
  assert.ok(!(await page.locator('.qr-cartao').getAttribute('class')).includes('inativo'));
  await ctx.setOffline(false);
  await ir(page, 'compras', '#cu7-cpf'); await page.fill('#cu7-cpf', '11144477735'); await page.click('#cu7-consulta [type="submit"]');
  await page.waitForSelector('.cu7-pedido'); await page.click('.cu7-pedido');
  await page.click('a[href*="#cancelamento/"]'); await page.fill('#cu7-motivo', 'Não poderei ir.'); await page.click('.cu7-formulario [type="submit"]');
  await page.waitForSelector('#cu7-confirmar');
  await page.click('.ferramentas-teste summary'); await page.click('#cu7-falha'); await page.click('#cu7-confirmar');
  await page.waitForSelector('[data-erro] .aviso--erro'); assert.equal((await pedidoNovo(page)).status, 'pago');
  await page.click('#cu7-confirmar'); await page.waitForSelector('.aviso--sucesso');
  const cancelado = await pedidoNovo(page); assert.equal(cancelado.status, 'cancelado'); assert.ok(cancelado.protocolo); assert.match(cancelado.reembolso, /Solicitado/);
  assert.deepEqual(await page.evaluate(() => App.compras.estoque(3)), { inteira: 120, meia: 64 });
  const segunda = await page.evaluate(p => App.compras.cancelar(p.id, p.cpf, 'Outra vez'), p); assert.equal(segunda.protocolo, cancelado.protocolo);
  await ctx.setOffline(true); await ir(page, 'ingresso/' + codigo, '.qr-cartao');
  assert.ok((await page.locator('.qr-cartao').getAttribute('class')).includes('inativo'));
  await ctx.setOffline(false); await page.reload(); await page.waitForSelector('.qr-cartao--inativo');
  await ctx.close();
});
test('CU7: revalida leitura na portaria ocorrida depois da revisão', async () => {
  const { page, ctx } = await abrir(); await f.cancelamento(page);
  const p = await pedidoNovo(page);
  await page.evaluate(codigo => App.armazenamento.gravar('cu6.situacoes', { [codigo]: { situacao: 'utilizado', utilizadoAs: '12:30' } }), p.ingressos[0].codigo);
  await page.click('#cu7-confirmar'); await page.waitForSelector('[data-erro] .aviso--erro');
  assert.match(await page.textContent('[data-erro]'), /já foi utilizado/); assert.equal((await pedidoNovo(page)).status, 'pago');
  await ctx.close();
});
test('CU7: CPF inválido, compra inelegível, desistência e consulta sem pedidos', async () => {
  const { page, ctx } = await abrir('compras');
  await page.fill('#cu7-cpf', '12345678900'); await page.click('[type="submit"]'); assert.match(await page.textContent('#cu7-cpf-erro'), /inválido/);
  await page.fill('#cu7-cpf', '11144477735'); await page.click('[type="submit"]'); await page.waitForSelector('.estado-vazio');
  await page.fill('#cu7-cpf', '12345678909'); await page.click('[type="submit"]'); await page.waitForSelector('.cu7-pedido');
  await page.click('[href="#compras/pedido/47102"]'); assert.match(await page.textContent('.aviso--erro'), /utilizado/);
  assert.equal(await page.locator('[href*="#cancelamento/"]').count(), 0);
  await ir(page, 'cancelamento/48377', '.cu7-formulario'); await page.fill('#cu7-motivo', 'Desistência'); await page.click('[type="submit"]');
  await page.waitForSelector('#cu7-confirmar'); await page.click('a:has-text("Manter minha compra")');
  assert.equal((await estado(page)).pedidos.find(p => p.id === '48377').status, 'pago');
  await ctx.close();
});
test('CU6 original: segunda leitura recusada; CU2: erro recuperável e esgotamento', async () => {
  const { page, ctx } = await abrir('ingresso/ENT-7F3K-2Q9P');
  await page.click('.ferramentas-teste summary'); await page.click('#simular-portaria'); await page.click('#simular-portaria');
  assert.match(await page.textContent('#resultado-portaria'), /já utilizado/);
  await ir(page, 'evento/2', '#secao-ingressos'); assert.match(await page.locator('[data-tipo="meia"]').innerText(), /Esgotado/);
  await page.click('.ferramentas-teste summary'); await page.click('#simular-falha'); await page.waitForSelector('#tentar-novamente');
  await page.click('#tentar-novamente'); await page.waitForSelector('#secao-ingressos');
  await ir(page, 'evento/5', '#secao-ingressos'); assert.ok(await page.isDisabled('button:has-text("Ingressos esgotados")'));
  await ctx.close();
});
test('CU6: QR e identificação de portaria visíveis em 360 × 640; QR ocupa ao menos 60%', async () => {
  const { page, ctx } = await abrir('ingresso/ENT-7F3K-2Q9P', { viewport: { width: 360, height: 640 } });
  const resumo = await page.locator('.cu6-resumo-portaria').boundingBox();
  assert.ok(resumo.y + resumo.height <= 640);
  const qr = await page.locator('.qr-cartao__codigo').boundingBox();
  assert.ok(qr.width >= 360 * .6 && qr.y + qr.height <= 640);
  assert.match(await page.textContent('.cu6-resumo-portaria'), /Arena Itacolomi.*Ana Beatriz Souza/s);
  await ctx.close();
});
test('Armazenamento bloqueado: fluxo continua em memória com aviso', async () => {
  const { page, ctx } = await abrir();
  await page.evaluate(() => { App.armazenamento.gravar = () => false; });
  await f.pagar(page); await aprovarPix(page);
  assert.match(await page.locator('.aviso--erro').innerText(), /não permitiu salvar/);
  assert.equal((await pedidoNovo(page)).ingressos.length, 2); await ctx.close();
});
test('Pedido gratuito: emissão e cancelamento sem acionar reembolso', async () => {
  const { page, ctx } = await abrir();
  const p = await page.evaluate(async () => {
    App.dados.buscarEvento(3).ingressos.inteira.preco = 0;
    const r = await App.compras.reservar(3, { inteira: 1, meia: 0 });
    await App.compras.identificar(r.id, 'Marina', '11144477735');
    return App.compras.pagar(r.id, 'pix');
  });
  assert.equal(p.status, 'pago'); assert.equal(p.tentativas.length, 0);
  const cancelado = await page.evaluate(p => App.compras.cancelar(p.id, p.cpf, 'Não vou'), p);
  assert.match(cancelado.reembolso, /Não se aplica/); await ctx.close();
});
test('Interface móvel: 360/375/430 px, temas claro/escuro, h1, toque e contador', async () => {
  for (const width of [360, 375, 430]) for (const colorScheme of ['light', 'dark']) {
    const { page, ctx } = await abrir('lista', { viewport: { width, height: 667 }, colorScheme });
    if (width === 375) {
      const contrastes = await page.evaluate(() => {
        const css = getComputedStyle(document.documentElement);
        function luz(nome) {
          const h = css.getPropertyValue(nome).trim().replace('#', '');
          const canais = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
          return canais[0] * .2126 + canais[1] * .7152 + canais[2] * .0722;
        }
        return [['--cor-texto', '--cor-fundo'], ['--cor-texto-suave', '--cor-fundo'], ['--cor-link', '--cor-superficie'], ['--cor-primaria-texto', '--cor-primaria'], ['--cor-erro', '--cor-erro-fundo'], ['--cor-sucesso', '--cor-sucesso-fundo'], ['--cor-alerta', '--cor-alerta-fundo'], ['--cor-erro', '--cor-primaria-suave']].map(([a, b]) => ({ par: a + '/' + b, razao: (Math.max(luz(a), luz(b)) + .05) / (Math.min(luz(a), luz(b)) + .05) }));
      });
      for (const c of contrastes) assert.ok(c.razao >= 4.5, colorScheme + ' ' + c.par + ': ' + c.razao);
    }
    const rotas = ['lista', 'evento/1', 'compra/3', 'compras', 'ajuda'];
    for (const rota of rotas) {
      await ir(page, rota, rota.startsWith('evento') ? '#secao-ingressos' : 'h1');
      assert.equal(await page.locator('h1').count(), 1, rota);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), rota + ' sem rolagem horizontal');
    }
    await f.revisar(page);
    for (const rota of [page.url().split('#')[1], 'compra/identificacao/' + (await estado(page)).reservas.at(-1).id, 'compra/pagamento/' + (await estado(page)).reservas.at(-1).id]) {
      await ir(page, rota, '[data-tempo]');
      assert.equal(await page.locator('h1').count(), 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const pequenos = await page.evaluate(() => Array.from(document.querySelectorAll('button, a.botao, label, select, input[type="text"]')).filter(el => {
        if (el.tagName === 'LABEL' && !el.querySelector('input[type="radio"]')) return false;
        if (!el.checkVisibility()) return false;
        const r = el.getBoundingClientRect(); return r.width < 44 || r.height < 44;
      }).map(el => el.textContent));
      assert.deepEqual(pequenos, [], 'Áreas de toque ' + width + ' ' + colorScheme);
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const timer = await page.locator('.cu4-relogio').boundingBox(); assert.ok(timer.y >= 55 && timer.y < 110);
    }
    await ctx.close();
  }
});
