/* MODELO — copie para capturas/cuN.js (ex.: capturas/cu3.js).
   O script capturas/capturar.js encontra o arquivo sozinho.
   Rodar só o seu CU:  node capturas/capturar.js cu3 */

module.exports = [
  {
    arquivo: 'cuN-1-nome-da-tela.png',     // cuN-<ordem>-<nome>.png
    rota: 'cuN-exemplo'                    // hash inicial, sem "#"
  },
  {
    arquivo: 'cuN-2-depois-de-agir.png',
    rota: 'cuN-exemplo',
    paginaInteira: false,                  // true = página inteira (rolagem)
    preparar: async (page, ctx) => {       // cliques e digitação antes da foto
      await page.click('#acao');
      await page.waitForSelector('#toast:not([hidden])');
    }
  }
];
