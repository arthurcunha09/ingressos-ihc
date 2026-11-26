/* =====================================================================
   telas-comuns.js — telas que não pertencem a um caso de uso específico:
   Ajuda (perguntas frequentes), "Em construção" e "Página não encontrada".

   A rota "compra/:id" aqui é só um MARCADOR. O colega do caso de uso de
   compra registra a mesma rota no arquivo dele (carregado depois no
   index.html) e a tela dele substitui esta automaticamente.
   ===================================================================== */

(function () {
  'use strict';

  function telaEmConstrucao(titulo, texto) {
    return function (params, tela) {
      tela.innerHTML =
        '<div class="estado-vazio">' + App.icone('obras') +
        '<h1>' + App.util.escapar(titulo) + '</h1>' +
        '<p>' + texto + '</p>' +
        '<div class="grupo-botoes">' +
          (params.id ? '<a class="botao" href="#evento/' + encodeURIComponent(params.id) + '">Voltar ao evento</a>' : '') +
          '<a class="botao botao--secundario" href="#lista">Ver todos os eventos</a>' +
        '</div></div>';
    };
  }

  App.rota('compra/:id', telaEmConstrucao(
    'Compra em construção',
    'A compra de ingressos está sendo desenvolvida por outro integrante do grupo e ainda não faz parte deste protótipo.'
  ), { titulo: 'Em construção' });

  App.rota('em-construcao', telaEmConstrucao(
    'Em construção',
    'Esta parte do protótipo ainda está sendo desenvolvida.'
  ), { titulo: 'Em construção' });

  App.rota('nao-encontrada', function (params, tela) {
    tela.innerHTML =
      '<div class="estado-vazio">' + App.icone('alerta') +
      '<h1>Página não encontrada</h1>' +
      '<p>O endereço que você abriu não existe neste protótipo.</p>' +
      '<div class="grupo-botoes"><a class="botao" href="#lista">Ir para a lista de eventos</a></div></div>';
  }, { titulo: 'Página não encontrada' });

  /* ---------------- Ajuda: perguntas frequentes ----------------
     Cada caso de uso pode acrescentar perguntas em App.ajuda.perguntas
     (no próprio arquivo), sem editar este. */
  App.ajuda = App.ajuda || {};
  App.ajuda.perguntas = App.ajuda.perguntas || [];
  App.ajuda.perguntas.unshift(
    { id: 'cadastro', pergunta: 'Preciso criar conta ou fazer login?',
      resposta: 'Não. A plataforma não tem login nem cadastro: você é identificado apenas pelo seu CPF.' },
    { id: 'meia', pergunta: 'Quem tem direito à meia-entrada?',
      resposta: 'Estudantes, pessoas com 60 anos ou mais, pessoas com deficiência (e um acompanhante) e jovens de baixa renda com ID Jovem. Leve o documento que comprova o direito no dia do evento.' },
    { id: 'encontrar', pergunta: 'Como encontro meus ingressos?',
      resposta: 'Toque em "Meus ingressos", no topo de qualquer tela, e digite o CPF usado na compra. Se marcar "Lembrar CPF neste aparelho", nas próximas vezes a lista abre direto.' },
    { id: 'cpf-sem-ingresso', pergunta: 'Digitei meu CPF e nenhum ingresso apareceu. E agora?',
      resposta: 'Confira se é o mesmo CPF informado na compra; o ingresso pode estar no CPF de quem comprou para você. Se o problema continuar, escreva para suporte@entraai.exemplo com o número do pedido.' },
    { id: 'qr', pergunta: 'O leitor da portaria não leu meu QR Code.',
      resposta: 'Aumente o brilho da tela ao máximo, limpe a tela e segure o celular parado a uns 15 cm do leitor. O código funciona mesmo com o celular em modo escuro.' },
    { id: 'offline', pergunta: 'Consigo ver o ingresso sem internet?',
      resposta: 'Sim. Depois que você abre um ingresso uma vez, ele fica salvo neste aparelho e aparece com o aviso "Disponível offline".' },
    { id: 'esgotado', pergunta: 'O evento aparece como esgotado. Vai abrir mais vagas?',
      resposta: 'Quando há devolução, a quantidade disponível é atualizada na página do evento. Abra a página novamente mais tarde para ver a quantidade atual.' }
  );

  function telaAjuda(params, tela) {
    tela.innerHTML =
      '<h1 class="titulo-tela">Ajuda</h1>' +
      '<p class="subtitulo">Perguntas frequentes sobre eventos e ingressos.</p>' +
      '<div class="faq">' +
      App.ajuda.perguntas.map(function (p) {
        return '<details id="ajuda-' + p.id + '"><summary>' + App.util.escapar(p.pergunta) + '</summary>' +
          '<div><p>' + App.util.escapar(p.resposta) + '</p></div></details>';
      }).join('') +
      '</div>' +
      '<div class="grupo-botoes"><a class="botao botao--secundario" href="#lista">Ver eventos</a></div>';

    // #ajuda/<id> abre direto a pergunta correspondente (ex.: #ajuda/cpf-sem-ingresso).
    if (params.pergunta) {
      var alvo = tela.querySelector('#ajuda-' + params.pergunta);
      if (alvo) { alvo.open = true; setTimeout(function () { alvo.scrollIntoView({ block: 'center' }); }, 0); }
    }
  }

  App.rota('ajuda', telaAjuda, { titulo: 'Ajuda' });
  App.rota('ajuda/:pergunta', telaAjuda, { titulo: 'Ajuda' });
})();
