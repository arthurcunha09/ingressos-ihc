/* =====================================================================
   capturar.js — abre cada tela em 375 × 667 e salva capturas em /screenshots.

   Uso:   npm install        (uma vez)
          npm run capturas   (todas)   ou   node capturas/capturar.js cu6   (só um CU)

   Cada caso de uso tem o SEU arquivo de capturas: capturas/cuN.js,
   exportando uma lista assim:

     module.exports = [
       {
         arquivo: 'cu3-1-quantidade.png',   // prefixo cuN-<ordem>-<nome>.png
         rota: 'compra/3',                  // hash inicial (sem #)
         paginaInteira: false,              // true = captura a página toda
         esquemaDeCor: 'light',             // ou 'dark'
         preparar: async (page) => { ... }  // cliques/digitação antes da foto
       }
     ];

   O script também confere, em cada tela, se botões e links têm área de
   toque de pelo menos 44 × 44 px e avisa no terminal quando não têm.
   ===================================================================== */

const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const PASTA_SAIDA = path.join(RAIZ, 'screenshots');
const URL_INDEX = pathToFileURL(path.join(RAIZ, 'index.html')).href;
const VIEWPORT = { width: 375, height: 667 };

/** Tenta o Chromium do Playwright; se não estiver instalado, usa Chrome ou Edge. */
async function abrirNavegador() {
  const tentativas = [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  let ultimoErro;
  for (const opcoes of tentativas) {
    try { return await chromium.launch(opcoes); } catch (erro) { ultimoErro = erro; }
  }
  throw new Error('Nenhum navegador disponível. Rode "npx playwright install chromium".\n' + ultimoErro.message);
}

/** Espera a tela terminar de "carregar" (o protótipo simula atrasos de rede). */
async function esperarTela(page) {
  await page.waitForFunction(() => {
    const tela = document.querySelector('#conteudo .tela');
    return tela && tela.children.length > 0 && !tela.querySelector('.carregando');
  }, null, { timeout: 5000 });
  await page.waitForTimeout(150);
}

/** Lista elementos tocáveis visíveis menores que 44 × 44 px. */
async function conferirAreasDeToque(page) {
  return page.evaluate(() => {
    const seletores = 'a[href], button, summary, input, select, textarea, [role="tab"], label.checkbox';
    const problemas = [];
    document.querySelectorAll(seletores).forEach((el) => {
      if (el.matches('input[type="checkbox"]') && el.closest('label.checkbox')) return; // conta o rótulo inteiro
      if (el.matches('input[type="radio"]') && el.closest('label')) {
        const rotulo = el.closest('label').getBoundingClientRect();
        if (rotulo.width >= 44 && rotulo.height >= 44) return;
      }
      if (el.classList.contains('sr-only')) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;                                 // invisível
      const dentroDeTexto = el.tagName === 'A' && el.closest('p, li span, .campo__erro, .aviso div') && !el.classList.contains('botao');
      if (r.width < 44 || r.height < 44) {
        problemas.push({
          elemento: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40),
          tamanho: Math.round(r.width) + '×' + Math.round(r.height),
          linkNoTexto: !!dentroDeTexto
        });
      }
    });
    return problemas;
  });
}

async function main() {
  const filtro = process.argv[2];
  const arquivos = fs.readdirSync(__dirname)
    .filter((n) => /^cu\d+.*\.js$/.test(n))
    .filter((n) => !filtro || n.startsWith(filtro))
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));

  fs.mkdirSync(PASTA_SAIDA, { recursive: true });
  const navegador = await abrirNavegador();
  let falhas = 0;

  for (const nomeArquivo of arquivos) {
    const capturas = require(path.join(__dirname, nomeArquivo));
    console.log('\n== ' + nomeArquivo + ' ==');

    for (const c of capturas) {
      // Contexto novo a cada captura: localStorage limpo, sem CPF lembrado.
      const contexto = await navegador.newContext({
        viewport: VIEWPORT,
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        locale: 'pt-BR',
        timezoneId: 'America/Sao_Paulo',
        colorScheme: c.esquemaDeCor || 'light'
      });
      const page = await contexto.newPage();
      const errosJs = [];
      page.on('pageerror', (e) => errosJs.push(e.message));

      try {
        await page.goto(URL_INDEX + '#' + c.rota);
        await esperarTela(page);
        if (c.preparar) {
          await c.preparar(page, { esperarTela: () => esperarTela(page) });
          await page.waitForTimeout(200);
        }
        // Capturas da página inteira começam no topo para o cabeçalho sticky
        // não aparecer no meio da imagem após um campo receber foco.
        if (c.paginaInteira) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(100);
        }
        const destino = path.join(PASTA_SAIDA, c.arquivo);
        await page.screenshot({ path: destino, fullPage: !!c.paginaInteira });

        const pequenos = await conferirAreasDeToque(page);
        const graves = pequenos.filter((p) => !p.linkNoTexto);
        console.log('  ✔ ' + c.arquivo + (graves.length ? '' : '  (áreas de toque OK)'));
        graves.forEach((p) => console.log('    ⚠ área de toque pequena: "' + p.elemento + '" ' + p.tamanho));
        if (errosJs.length) { falhas++; errosJs.forEach((e) => console.log('    ✖ erro de JavaScript: ' + e)); }
      } catch (erro) {
        falhas++;
        console.log('  ✖ ' + c.arquivo + ': ' + erro.message.split('\n')[0]);
      }
      await contexto.close();
    }
  }

  await navegador.close();
  console.log('\nCapturas salvas em ' + PASTA_SAIDA + (falhas ? ' — com ' + falhas + ' falha(s).' : '.'));
  process.exitCode = falhas ? 1 : 0;
}

main();
