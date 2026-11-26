/* =====================================================================
   CU2 – Visualizar detalhes do evento
   Rotas: #lista, #evento/:id
   Requisitos: R2.1 (inteira e meia separadas, com preço e quantidade),
               R2.2 (quantidade lida no momento em que a tela abre),
               R2.3 (falha de carregamento com "Tentar novamente").
   ===================================================================== */

(function () {
  'use strict';

  var esc = App.util.escapar;
  var estado = { busca: '', falharProximaCarga: false };

  var TIPOS = [
    { chave: 'inteira', nome: 'Inteira', descricao: 'Valor integral do ingresso.' },
    { chave: 'meia', nome: 'Meia-entrada', descricao: 'Estudantes, pessoas com 60 anos ou mais, PcD e ID Jovem. Documento exigido na entrada.' }
  ];

  function tiposDisponiveis(evento) {
    return TIPOS.filter(function (t) { return evento.ingressos[t.chave].disponivel > 0; });
  }

  function menorPreco(evento) {
    var precos = tiposDisponiveis(evento).map(function (t) { return evento.ingressos[t.chave].preco; });
    return precos.length ? Math.min.apply(null, precos) : null;
  }

  function normalizar(texto) {
    return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }

  /* ------------------------------------------------------------------
     Tela 1 – Lista de eventos
     ------------------------------------------------------------------ */
  function cardEvento(e) {
    var preco = menorPreco(e);
    return '<li><a class="card-evento" href="#evento/' + e.id + '">' +
      '<img class="card-evento__img" src="' + esc(e.imagem) + '" alt="" width="400" height="200">' +
      '<div class="card-evento__corpo">' +
        '<div class="card-evento__selos"><span class="selo">' + esc(e.categoria) + '</span>' +
          (App.util.ehHoje(e.data) ? '<span class="selo selo--hoje">HOJE</span>' : '') + '</div>' +
        '<h2 class="card-evento__nome">' + esc(e.nome) + '</h2>' +
        '<p class="info-linha">' + App.icone('calendario') + '<span>' + esc(App.util.dataCurta(e.data)) + ' · ' + esc(e.horario) + '</span></p>' +
        '<p class="info-linha">' + App.icone('local') + '<span>' + esc(e.local) + '</span></p>' +
        (preco === null
          ? '<p class="card-evento__preco card-evento__preco--esgotado">Esgotado</p>'
          : '<p class="card-evento__preco">a partir de <strong>' + App.util.preco(preco) + '</strong></p>') +
      '</div></a></li>';
  }

  App.rota('lista', function (params, tela) {
    tela.innerHTML =
      '<h1 class="titulo-tela">Eventos</h1>' +
      '<form class="busca" role="search" onsubmit="return false">' +
        '<label for="campo-busca" class="sr-only">Buscar evento pelo nome</label>' +
        App.icone('busca') +
        '<input id="campo-busca" type="search" placeholder="Buscar evento pelo nome" autocomplete="off" enterkeyhint="search">' +
      '</form>' +
      '<p id="contagem" class="contagem" aria-live="polite"></p>' +
      '<ul id="lista-eventos" class="lista-eventos"></ul>';

    var campo = tela.querySelector('#campo-busca');
    campo.value = estado.busca;

    function atualizar() {
      estado.busca = campo.value;
      var termo = normalizar(campo.value);
      var eventos = App.dados.eventos
        .filter(function (e) { return !App.util.jaPassou(e.data); })
        .filter(function (e) { return !termo || normalizar(e.nome).indexOf(termo) !== -1; })
        .sort(function (a, b) { return (a.data + a.horario).localeCompare(b.data + b.horario); });

      tela.querySelector('#contagem').textContent = termo
        ? eventos.length + (eventos.length === 1 ? ' evento encontrado' : ' eventos encontrados')
        : eventos.length + ' eventos disponíveis';

      tela.querySelector('#lista-eventos').innerHTML = eventos.length
        ? eventos.map(cardEvento).join('')
        : '<li class="estado-vazio">' + App.icone('busca') +
            '<h2>Nenhum evento encontrado</h2><p>Não há eventos com "' + esc(campo.value) + '" no nome. Tente outra palavra.</p></li>';
    }

    campo.addEventListener('input', atualizar);
    atualizar();
  }, { titulo: 'Eventos' });

  /* ------------------------------------------------------------------
     Tela 2 – Detalhes do evento
     ------------------------------------------------------------------ */

  /** "Busca" o evento no "servidor". Lê a quantidade AGORA (R2.2). */
  function carregarEvento(id) {
    return App.simularRequisicao(function () {
      if (String(id) === '99' || estado.falharProximaCarga) {
        estado.falharProximaCarga = false;
        throw new Error('falha-de-rede');
      }
      var evento = App.dados.buscarEvento(id);
      if (!evento) throw new Error('nao-encontrado');
      // Cópia: a tela mostra o retrato do momento em que foi aberta.
      return JSON.parse(JSON.stringify(evento));
    }, 450);
  }

  function linhaTipo(evento, tipo) {
    var info = evento.ingressos[tipo.chave];
    var esgotado = info.disponivel <= 0;
    return '<div class="tipo-ingresso' + (esgotado ? ' tipo-ingresso--esgotado' : '') + '" data-tipo="' + tipo.chave + '">' +
      '<h3 class="tipo-ingresso__nome">' + tipo.nome + '</h3>' +
      '<p class="tipo-ingresso__descricao">' + tipo.descricao + '</p>' +
      '<dl class="tipo-ingresso__valores">' +
        '<div><dt>Preço</dt><dd class="tipo-ingresso__preco">' + App.util.preco(info.preco) + '</dd></div>' +
        '<div><dt>Disponíveis</dt><dd class="tipo-ingresso__qtd">' +
          (esgotado
            ? '<span class="selo selo--erro">Esgotado</span>'
            : info.disponivel + (info.disponivel === 1 ? ' ingresso' : ' ingressos')) +
        '</dd></div>' +
      '</dl></div>';
  }

  function telaDetalhes(evento, horaLeitura) {
    var todoEsgotado = tiposDisponiveis(evento).length === 0;
    return '' +
      '<figure class="detalhe-imagem"><img src="' + esc(evento.imagem) + '" alt="' + esc(evento.imagemAlt) + '" width="400" height="200"></figure>' +
      '<div class="card-evento__selos"><span class="selo">' + esc(evento.categoria) + '</span>' +
        (App.util.ehHoje(evento.data) ? '<span class="selo selo--hoje">HOJE</span>' : '') + '</div>' +
      '<h1 class="titulo-tela">' + esc(evento.nome) + '</h1>' +

      '<section class="secao" aria-labelledby="sec-descricao"><h2 id="sec-descricao">Descrição</h2>' +
        '<p>' + esc(evento.descricao) + '</p>' +
        '<p class="texto-suave">Classificação: ' + esc(evento.classificacao) + ' · Duração: ' + esc(evento.duracao) + '</p></section>' +

      '<section class="secao" aria-labelledby="sec-data"><h2 id="sec-data">Data e horário</h2>' +
        '<p class="info-linha">' + App.icone('calendario') + '<span>' + esc(App.util.dataLonga(evento.data)) + '</span></p>' +
        '<p class="info-linha">' + App.icone('relogio') + '<span>Início às <strong>' + esc(evento.horario) + '</strong> · abertura dos portões às ' + esc(evento.abertura) + '</span></p></section>' +

      '<section class="secao" aria-labelledby="sec-local"><h2 id="sec-local">Local</h2>' +
        '<p class="info-linha">' + App.icone('local') + '<span><strong>' + esc(evento.local) + '</strong><br>' + esc(evento.endereco) + '</span></p></section>' +

      '<section class="secao" aria-labelledby="sec-atracoes"><h2 id="sec-atracoes">Atrações</h2>' +
        '<ul class="lista-atracoes">' + evento.atracoes.map(function (a) {
          return '<li><strong>' + esc(a.nome) + '</strong><span>' + esc(a.detalhe) + '</span></li>';
        }).join('') + '</ul></section>' +

      '<section class="secao" id="secao-ingressos" aria-labelledby="sec-ingressos"><h2 id="sec-ingressos">Ingressos</h2>' +
        (todoEsgotado
          ? '<div class="aviso aviso--erro" role="status">' + App.icone('alerta') +
              '<div><strong>Ingressos esgotados</strong>Não há mais ingressos de nenhum tipo para este evento.</div></div>'
          : '') +
        TIPOS.map(function (t) { return linhaTipo(evento, t); }).join('') +
        '<p class="texto-suave nota-atualizacao">Quantidades consultadas às ' + horaLeitura + '. ' +
          '<a href="#ajuda/meia">Quem tem direito à meia-entrada?</a></p>' +
      '</section>' +

      (todoEsgotado
        ? '<button type="button" class="botao botao--bloco" disabled>Ingressos esgotados</button>'
        : '<a class="botao botao--bloco" href="#compra/' + evento.id + '">' + App.icone('ingresso') + 'Comprar ingressos</a>') +

      '<details class="ferramentas-teste"><summary>' + App.icone('ferramenta') + '&nbsp;Ferramentas do protótipo</summary>' +
        '<button type="button" class="botao botao--secundario" id="simular-falha">Simular falha ao carregar este evento</button>' +
      '</details>';
  }

  function telaErro(motivo) {
    if (motivo === 'nao-encontrado') {
      return '<div class="estado-vazio">' + App.icone('alerta') +
        '<h1>Evento não encontrado</h1><p>Este evento não existe ou foi removido.</p>' +
        '<div class="grupo-botoes"><a class="botao" href="#lista">Voltar à lista</a></div></div>';
    }
    return '<div class="erro-carga" role="alert">' + App.icone('offline') +
      '<h1>Não foi possível carregar os detalhes deste evento</h1>' +
      '<p>Verifique sua conexão com a internet e tente novamente.</p>' +
      '<div class="grupo-botoes">' +
        '<button type="button" class="botao" id="tentar-novamente">Tentar novamente</button>' +
        '<a class="botao botao--secundario" href="#lista">Voltar à lista</a>' +
      '</div></div>';
  }

  App.rota('evento/:id', function (params, tela) {
    var ativa = true;

    function carregar() {
      tela.innerHTML = '<div class="carregando" role="status">Carregando detalhes do evento…</div>';
      carregarEvento(params.id).then(function (evento) {
        if (!ativa) return;
        document.title = evento.nome + ' — EntraAí';
        tela.innerHTML = telaDetalhes(evento, App.util.horaAgora());
        tela.querySelector('h1').setAttribute('tabindex', '-1');
        tela.querySelector('#simular-falha').addEventListener('click', function () {
          estado.falharProximaCarga = true;
          carregar();
        });
      }).catch(function (erro) {
        if (!ativa) return;
        tela.innerHTML = telaErro(erro.message);
        var botao = tela.querySelector('#tentar-novamente');
        if (botao) botao.addEventListener('click', carregar);
        var h1 = tela.querySelector('h1');
        h1.setAttribute('tabindex', '-1');
        h1.focus();
      });
    }

    carregar();
    return function aoSair() { ativa = false; };
  }, { titulo: 'Detalhes do evento', voltarPara: 'lista' });
})();
