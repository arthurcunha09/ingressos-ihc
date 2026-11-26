/* =====================================================================
   MODELO — copie para js/cuN-<nome>.js (ex.: js/cu3-compra.js),
   troque "N" pelo número do seu caso de uso e apague o que não usar.
   Depois acrescente no index.html, no bloco "CU3, CU4…":
     <script src="js/cuN-<nome>.js"></script>
   e, se tiver estilos próprios:
     <link rel="stylesheet" href="css/cuN-<nome>.css">
   ===================================================================== */

(function () {
  'use strict';

  var esc = App.util.escapar;                 // sempre escape textos vindos dos dados
  var CHAVE = 'cuN.exemplo';                  // localStorage SEMPRE com prefixo "cuN."

  /* Tela simples */
  App.rota('cuN-exemplo', function (params, tela) {
    tela.innerHTML =
      '<h1 class="titulo-tela">Título da tela</h1>' +           // um <h1> por tela
      '<p class="subtitulo">Frase curta explicando o que fazer aqui.</p>' +
      '<section class="secao" aria-labelledby="sec-1"><h2 id="sec-1">Seção</h2>' +
        '<p>Conteúdo da seção.</p></section>' +
      '<div class="grupo-botoes">' +
        '<button type="button" class="botao" id="acao">Ação principal</button>' +
        '<a class="botao botao--secundario" href="#lista">Ação secundária</a>' +
      '</div>';

    tela.querySelector('#acao').addEventListener('click', function () {
      App.armazenamento.gravar(CHAVE, { quando: App.util.horaAgora() });
      App.toast('Ação registrada.');
    });

    // Opcional: devolva uma função para limpar timers/eventos ao sair da tela.
    return function aoSair() {};
  }, { titulo: 'Título da tela', voltarPara: 'lista' });

  /* Tela com parâmetro e "carregamento" (ex.: #cuN-exemplo/3) */
  App.rota('cuN-exemplo/:id', function (params, tela) {
    var ativa = true;
    tela.innerHTML = '<div class="carregando" role="status">Carregando…</div>';

    App.simularRequisicao(function () {
      var evento = App.dados.buscarEvento(params.id);
      if (!evento) throw new Error('nao-encontrado');
      return evento;
    }).then(function (evento) {
      if (!ativa) return;
      tela.innerHTML = '<h1 class="titulo-tela">' + esc(evento.nome) + '</h1>';
    }).catch(function () {
      if (!ativa) return;
      tela.innerHTML = '<div class="aviso aviso--erro" role="alert">' + App.icone('erro') +
        '<div><strong>Não foi possível carregar</strong>Tente novamente.</div></div>';
    });

    return function aoSair() { ativa = false; };
  }, { titulo: 'Exemplo', voltarPara: 'lista' });

  /* Perguntas para a página de Ajuda (opcional) */
  App.ajuda = App.ajuda || { perguntas: [] };
  App.ajuda.perguntas.push({
    id: 'cuN-pergunta',                       // abre direto com #ajuda/cuN-pergunta
    pergunta: 'Pergunta frequente do seu caso de uso?',
    resposta: 'Resposta curta, em português do Brasil.'
  });
})();
