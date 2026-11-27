/* Capturas do CU6 – Emitir e consultar ingresso
   CPF de teste: 123.456.789-09 (tem ingressos)
   CPF válido sem ingressos: 111.444.777-35 */

async function informarCpf(page, cpf) {
  await page.fill('#cpf', '');
  await page.type('#cpf', cpf);                 // digita só números: a máscara aparece sozinha
  await page.click('#botao-ver');
}

/** R6.1: do início ao QR Code em 3 toques (além de digitar o CPF). */
async function abrirIngressoDeHoje(page, ctx) {
  await page.click('a.cabecalho__link--ingressos');           // toque 1
  await ctx.esperarTela();
  await informarCpf(page, '12345678909');                      // toque 2
  await page.waitForSelector('.card-ingresso--hoje');
  await page.click('.card-ingresso--hoje');                    // toque 3
  await page.waitForSelector('.qr-cartao__codigo');
}

module.exports = [
  {
    arquivo: 'cu6-1-cpf.png',
    rota: 'meus-ingressos'
  },
  {
    arquivo: 'cu6-2-cpf-invalido.png',
    rota: 'meus-ingressos',
    preparar: async (page) => {
      await informarCpf(page, '12345678900');
      await page.waitForSelector('.campo__erro');
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  },
  {
    arquivo: 'cu6-2b-cpf-sem-ingressos.png',
    rota: 'meus-ingressos',
    preparar: async (page) => {
      await informarCpf(page, '11144477735');
      await page.waitForSelector('.campo__erro');
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  },
  {
    arquivo: 'cu6-3-lista.png',
    rota: 'meus-ingressos',
    preparar: async (page) => {
      await informarCpf(page, '12345678909');
      await page.waitForSelector('.card-ingresso');
    }
  },
  {
    arquivo: 'cu6-3b-historico.png',
    rota: 'meus-ingressos',
    preparar: async (page) => {
      await informarCpf(page, '12345678909');
      await page.click('#aba-historico');
    }
  },
  {
    arquivo: 'cu6-4-ingresso.png',
    rota: 'lista',
    preparar: abrirIngressoDeHoje
  },
  {
    // R6.2: 1ª leitura → "Utilizado às HH:MM"; 2ª leitura → "Ingresso já utilizado às HH:MM"
    arquivo: 'cu6-5-utilizado.png',
    rota: 'lista',
    preparar: async (page, ctx) => {
      await abrirIngressoDeHoje(page, ctx);
      await page.click('.ferramentas-teste summary');
      await page.click('#simular-portaria');
      await page.click('#simular-portaria');
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  },
  {
    // QR continua preto sobre branco com o celular em modo escuro
    arquivo: 'cu6-6-ingresso-modo-escuro.png',
    rota: 'lista',
    esquemaDeCor: 'dark',
    preparar: abrirIngressoDeHoje
  },
  {
    arquivo: 'cu6-8-pdf-baixado.png',
    rota: 'ingresso/ENT-9M2D-7HXA',
    paginaInteira: true,
    preparar: async (page) => {
      const download = page.waitForEvent('download');
      await page.click('#baixar-pdf');
      await (await download).failure();
      await page.waitForFunction(() => document.querySelector('#cu6-pdf-status').textContent.includes('PDF preparado'));
    }
  },
  {
    // R6.3: ingresso já aberto continua visível sem internet
    arquivo: 'cu6-7-offline.png',
    rota: 'lista',
    preparar: async (page, ctx) => {
      await abrirIngressoDeHoje(page, ctx);
      await page.context().setOffline(true);
      await page.evaluate(() => App.renderizarNovamente());
      await page.waitForSelector('.qr-cartao__codigo');
    }
  }
];
