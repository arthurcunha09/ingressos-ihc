/* =====================================================================
   CU6 – Emitir e consultar ingresso
   Rotas: #meus-ingressos (T6.1 Informar CPF)
          #meus-ingressos/lista (T6.2 Lista de ingressos)
          #ingresso/:codigo (T6.3 Ingresso com QR Code)
   Requisitos: R6.1 (até 3 toques até o QR, além de digitar o CPF),
               R6.2 (simulação da leitura na portaria),
               R6.3 (ingresso já aberto fica disponível sem internet),
               RG04.
   Chaves de armazenamento: todas começam com "cu6.".
   ===================================================================== */

(function () {
  'use strict';

  var esc = App.util.escapar;
  var CHAVE_LEMBRAR = 'cu6.cpfLembrado';     // localStorage: CPF lembrado no aparelho
  var CHAVE_OFFLINE = 'cu6.ingressosOffline'; // localStorage: cópias dos ingressos já abertos
  var CHAVE_SITUACOES = 'cu6.situacoes';     // localStorage: leituras simuladas na portaria
  var CHAVE_SESSAO = 'cu6.cpfSessao';         // sessionStorage: CPF da visita atual

  var estado = { aba: 'proximos', semInternetSimulado: false };

  /* ---------------- CPF da visita ---------------- */
  function lerSessao() {
    try { return window.sessionStorage.getItem(CHAVE_SESSAO); } catch (e) { return estado.cpfMemoria || null; }
  }
  function gravarSessao(cpf) {
    estado.cpfMemoria = cpf;
    try {
      if (cpf) window.sessionStorage.setItem(CHAVE_SESSAO, cpf);
      else window.sessionStorage.removeItem(CHAVE_SESSAO);
    } catch (e) { /* sem sessionStorage: fica só na memória */ }
  }
  function cpfAtual() { return lerSessao() || App.armazenamento.ler(CHAVE_LEMBRAR, null); }

  function semInternet() { return estado.semInternetSimulado || navigator.onLine === false; }

  /* ---------------- Ingressos ---------------- */
  function montarIngresso(base) {
    var ing = JSON.parse(JSON.stringify(base));
    var leitura = App.armazenamento.ler(CHAVE_SITUACOES, {})[ing.codigo];
    if (leitura) { ing.situacao = leitura.situacao; ing.utilizadoAs = leitura.utilizadoAs; }
    if (App.compras) ing = App.compras.ingressoAtual(ing);
    var ev = App.dados.buscarEvento(ing.eventoId) || {};
    ing.evento = { nome: ev.nome, local: ev.local, endereco: ev.endereco, imagem: ev.imagem };
    return ing;
  }

  function copiasOffline() { return App.armazenamento.ler(CHAVE_OFFLINE, {}); }

  function salvarOffline(ing) {
    var copias = copiasOffline();
    ing.salvoEm = new Date().toISOString();
    copias[ing.codigo] = ing;
    return App.armazenamento.gravar(CHAVE_OFFLINE, copias);
  }

  /** Ingressos de um CPF. Sem internet, só os que já foram abertos neste aparelho. */
  function ingressosDoCpf(cpf) {
    if (semInternet()) {
      var copias = copiasOffline();
      return Object.keys(copias).map(function (k) { return App.compras ? App.compras.ingressoAtual(copias[k]) : copias[k]; })
        .filter(function (i) { return i.cpf === cpf; });
    }
    return App.dados.ingressos.filter(function (i) { return i.cpf === cpf; }).map(montarIngresso);
  }

  function ehProximo(i) { return i.situacao === 'valido' && !App.util.jaPassou(i.data); }

  function rotuloSituacao(i) {
    if (i.situacao === 'utilizado') return 'Utilizado' + (i.utilizadoAs ? ' às ' + i.utilizadoAs : '');
    if (i.situacao === 'cancelado') return 'Cancelado';
    if (App.util.jaPassou(i.data)) return 'Não utilizado';
    return 'Válido';
  }
  function seloSituacao(i) {
    var classe = i.situacao === 'valido' && !App.util.jaPassou(i.data) ? 'selo--sucesso'
      : i.situacao === 'cancelado' ? 'selo--erro' : '';
    return '<span class="selo ' + classe + '">' + esc(rotuloSituacao(i)) + '</span>';
  }
  function nomeTipo(tipo) { return tipo === 'meia' ? 'Meia-entrada' : 'Inteira'; }

  function cpfMascarado(cpf) {
    return cpf.slice(0, 3) + '.***.***-' + cpf.slice(9);
  }

  /* ==================================================================
     T6.1 – Informar CPF
     ================================================================== */
  App.rota('meus-ingressos', function (params, tela) {
    if (cpfAtual()) {                               // CPF lembrado: vai direto para a lista
      App.ir('meus-ingressos/lista', { substituir: true });
      return;
    }

    tela.innerHTML =
      '<h1 class="titulo-tela">Meus ingressos</h1>' +
      '<p class="subtitulo">Digite o CPF usado na compra. Não é preciso login nem cadastro.</p>' +
      '<form id="form-cpf" novalidate>' +
        '<div class="campo">' +
          '<label for="cpf">CPF</label>' +
          '<input id="cpf" name="cpf" type="text" inputmode="numeric" autocomplete="off" ' +
            'placeholder="000.000.000-00" enterkeyhint="go" aria-describedby="cpf-dica cpf-erro">' +
          '<p id="cpf-dica" class="campo__dica">Pode digitar só os números: a pontuação aparece sozinha.</p>' +
          '<div id="cpf-erro" aria-live="assertive"></div>' +
        '</div>' +
        '<label class="checkbox"><input type="checkbox" id="lembrar"> Lembrar CPF neste aparelho</label>' +
        '<button type="submit" class="botao botao--bloco" id="botao-ver">Ver meus ingressos</button>' +
      '</form>' +
      '<p class="texto-ajuda">Com dúvidas? <a href="#ajuda/encontrar">Veja a Ajuda</a></p>';

    var form = tela.querySelector('#form-cpf');
    var campo = tela.querySelector('#cpf');
    var erro = tela.querySelector('#cpf-erro');
    var botao = tela.querySelector('#botao-ver');

    function mostrarErro(html) {
      erro.innerHTML = html ? '<p class="campo__erro">' + App.icone('erro') + '<span>' + html + '</span></p>' : '';
      campo.setAttribute('aria-invalid', html ? 'true' : 'false');
    }

    campo.addEventListener('input', function () {
      campo.value = App.cpf.formatar(campo.value);   // máscara 000.000.000-00
      mostrarErro('');
    });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var cpf = App.cpf.limpar(campo.value);
      if (!App.cpf.valido(cpf)) {
        mostrarErro('<strong>CPF inválido</strong><br>Confira os 11 números digitados.');
        campo.focus();
        return;
      }
      botao.disabled = true;
      botao.textContent = 'Buscando ingressos…';
      App.simularRequisicao(function () { return ingressosDoCpf(cpf); }, 400).then(function (lista) {
        botao.disabled = false;
        botao.textContent = 'Ver meus ingressos';
        if (!lista.length) {
          mostrarErro('<strong>Nenhum ingresso encontrado para este CPF</strong><br>' +
            '<a href="#ajuda/cpf-sem-ingresso">Saiba o que fazer na Ajuda</a>');
          campo.focus();
          return;
        }
        gravarSessao(cpf);
        if (tela.querySelector('#lembrar').checked) App.armazenamento.gravar(CHAVE_LEMBRAR, cpf);
        else App.armazenamento.remover(CHAVE_LEMBRAR);
        App.ir('meus-ingressos/lista', { substituir: true });
      });
    });
  }, { titulo: 'Meus ingressos' });

  /* ==================================================================
     T6.2 – Lista de ingressos (abas Próximos e Histórico)
     ================================================================== */
  function cardIngresso(i) {
    var d = App.util.paraDate(i.data);
    var hoje = App.util.ehHoje(i.data) && ehProximo(i);
    return '<li><a class="card-ingresso' + (hoje ? ' card-ingresso--hoje' : '') + '" href="#ingresso/' + esc(i.codigo) + '">' +
      '<div class="card-ingresso__data" aria-hidden="true"><span class="card-ingresso__dia">' + d.getDate() + '</span>' +
        '<span class="card-ingresso__mes">' + d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') + '</span></div>' +
      '<div class="card-ingresso__info">' +
        '<div class="card-evento__selos">' + (hoje ? '<span class="selo selo--hoje">HOJE</span>' : '') + seloSituacao(i) + '</div>' +
        '<h3>' + esc(i.evento.nome) + '</h3>' +
        '<p>' + esc(App.util.dataCurta(i.data)) + ' · ' + esc(i.horario) + '</p>' +
        '<p>' + esc(i.evento.local) + ' · ' + nomeTipo(i.tipo) + '</p>' +
        (hoje ? '<p class="card-ingresso__acao">' + App.icone('ingresso') + 'Toque para mostrar o QR Code</p>' : '') +
      '</div>' +
      '<svg class="card-ingresso__seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</a></li>';
  }

  function painel(lista, vazio) {
    if (!lista.length) {
      return '<div class="estado-vazio">' + App.icone('ingresso') + '<p>' + vazio + '</p>' +
        '<a class="botao botao--secundario" href="#lista">Ver eventos</a></div>';
    }
    return '<ul class="lista-ingressos">' + lista.map(cardIngresso).join('') + '</ul>';
  }

  App.rota('meus-ingressos/lista', function (params, tela) {
    var cpf = cpfAtual();
    if (!cpf) { App.ir('meus-ingressos', { substituir: true }); return; }

    var todos = ingressosDoCpf(cpf);
    var proximos = todos.filter(ehProximo).sort(function (a, b) {
      return (a.data + a.horario).localeCompare(b.data + b.horario);   // HOJE fica no topo
    });
    var historico = todos.filter(function (i) { return !ehProximo(i); }).sort(function (a, b) {
      return (b.data + b.horario).localeCompare(a.data + a.horario);
    });
    var lembrado = App.armazenamento.ler(CHAVE_LEMBRAR, null) === cpf;

    tela.innerHTML =
      (semInternet() ? '<div class="aviso aviso--info">' + App.icone('offline') +
        '<div><strong>Você está sem internet</strong>Mostrando os ingressos salvos neste aparelho.</div></div>' : '') +
      '<h1 class="titulo-tela">Meus ingressos</h1>' +
      '<div class="cpf-atual"><span>CPF ' + cpfMascarado(cpf) + (lembrado ? '<br><small>Lembrado neste aparelho</small>' : '') + '</span>' +
        '<button type="button" class="botao botao--secundario botao--pequeno" id="trocar-cpf">Trocar CPF</button></div>' +
      '<div class="abas" role="tablist" aria-label="Seus ingressos">' +
        '<button type="button" role="tab" id="aba-proximos" aria-controls="painel-proximos">Próximos <span class="abas__contagem">' + proximos.length + '</span></button>' +
        '<button type="button" role="tab" id="aba-historico" aria-controls="painel-historico">Histórico <span class="abas__contagem">' + historico.length + '</span></button>' +
      '</div>' +
      '<div role="tabpanel" id="painel-proximos" aria-labelledby="aba-proximos" tabindex="0">' +
        painel(proximos, 'Você não tem ingressos para os próximos eventos.') + '</div>' +
      '<div role="tabpanel" id="painel-historico" aria-labelledby="aba-historico" tabindex="0">' +
        painel(historico, 'Ingressos utilizados e cancelados aparecem aqui.') + '</div>' +
      '<nav class="cu4-links" aria-label="Compras"><a href="#compras">Minhas compras e cancelamentos</a></nav>';

    var abas = { proximos: tela.querySelector('#aba-proximos'), historico: tela.querySelector('#aba-historico') };

    function selecionar(nome, focar) {
      estado.aba = nome;
      Object.keys(abas).forEach(function (k) {
        var ativa = k === nome;
        abas[k].setAttribute('aria-selected', ativa ? 'true' : 'false');
        abas[k].tabIndex = ativa ? 0 : -1;
        tela.querySelector('#painel-' + k).hidden = !ativa;
      });
      if (focar) abas[nome].focus();
    }

    Object.keys(abas).forEach(function (k) {
      abas[k].addEventListener('click', function () { selecionar(k); });
      abas[k].addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          selecionar(k === 'proximos' ? 'historico' : 'proximos', true);
        }
      });
    });
    selecionar(estado.aba);

    tela.querySelector('#trocar-cpf').addEventListener('click', function () {
      gravarSessao(null);
      App.armazenamento.remover(CHAVE_LEMBRAR);
      estado.aba = 'proximos';
      App.ir('meus-ingressos', { substituir: true });
    });
  }, { titulo: 'Meus ingressos', voltarPara: 'lista' });

  /* ==================================================================
     T6.3 – Ingresso (QR Code)
     ================================================================== */
  function svgQrCode(ingresso) {
    var qr = App.pdfIngresso.qr(ingresso);
    var n = qr.getModuleCount();
    var margem = 1;                     // o cartão branco completa a zona de silêncio
    var total = n + margem * 2;
    var caminho = '';
    for (var l = 0; l < n; l++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(l, c)) caminho += 'M' + (c + margem) + ' ' + (l + margem) + 'h1v1h-1z';
      }
    }
    return '<svg class="qr-cartao__codigo" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges" ' +
      'role="img" aria-label="QR Code do ingresso ' + esc(ingresso.codigo) + '">' +
      '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
      '<path d="' + caminho + '" fill="#000000"/></svg>';
  }

  App.rota('ingresso/:codigo', function (params, tela) {
    var ativa = true;
    var travaTela = null;
    var mensagem = null;               // resultado da simulação na portaria
    var offline = semInternet();
    var ingresso;

    if (offline) {
      ingresso = copiasOffline()[params.codigo];
      if (ingresso && App.compras) ingresso = App.compras.ingressoAtual(ingresso);
    } else {
      var base = App.dados.ingressos.filter(function (i) { return i.codigo === params.codigo; })[0];
      ingresso = base && montarIngresso(base);
    }

    if (!ingresso) {
      tela.innerHTML = '<div class="estado-vazio">' + App.icone(offline ? 'offline' : 'alerta') +
        '<h1>' + (offline ? 'Ingresso indisponível sem internet' : 'Ingresso não encontrado') + '</h1>' +
        '<p>' + (offline
          ? 'Este ingresso ainda não foi aberto neste aparelho. Conecte-se à internet e abra-o uma vez para que fique salvo.'
          : 'Confira se o endereço está correto ou abra o ingresso pela sua lista.') + '</p>' +
        '<div class="grupo-botoes"><a class="botao" href="#meus-ingressos">Ver meus ingressos</a></div></div>';
      return;
    }

    var salvo = offline ? true : salvarOffline(ingresso);     // R6.3

    function dadosLinha(rotulo, valor) {
      return '<div><dt>' + rotulo + '</dt><dd>' + valor + '</dd></div>';
    }

    function desenhar() {
      var valido = ingresso.situacao === 'valido' && !App.util.jaPassou(ingresso.data);
      var hoje = App.util.ehHoje(ingresso.data) && valido;

      tela.innerHTML =
        (offline ? '<div class="aviso aviso--info">' + App.icone('offline') +
          '<div><strong>Você está sem internet</strong>Mostrando a cópia salva neste aparelho.</div></div>' : '') +

        (mensagem ? '<div class="aviso aviso--' + mensagem.tipo + ' resultado-portaria" id="resultado-portaria" role="alert" tabindex="-1">' +
          App.icone(mensagem.tipo === 'sucesso' ? 'ok' : 'erro') +
          '<div><strong>' + esc(mensagem.titulo) + '</strong>' + esc(mensagem.texto) + '</div></div>' : '') +

        '<div class="ingresso-topo">' +
          '<div class="card-evento__selos">' + (hoje ? '<span class="selo selo--hoje">HOJE</span>' : '') + seloSituacao(ingresso) + '</div>' +
          '<h1 class="titulo-tela">' + esc(ingresso.evento.nome) + '</h1>' +
          '<p class="ingresso-topo__quando">' + esc(App.util.dataCurta(ingresso.data)) + ' · ' + esc(ingresso.horario) + ' · ' + nomeTipo(ingresso.tipo) + '</p>' +
        '</div>' +

        '<div class="qr-cartao' + (valido ? '' : ' qr-cartao--inativo') + '">' +
          svgQrCode(ingresso) +
          (valido ? '' : '<span class="qr-cartao__carimbo">' + esc(rotuloSituacao(ingresso)) + '</span>') +
          '<p class="qr-cartao__texto">' + esc(ingresso.codigo) + '</p>' +
        '</div>' +

        '<div class="ingresso-status">' +
          (salvo ? '<span class="selo selo--sucesso">' + App.icone('ok') + 'Disponível offline</span>' : '') +
          '<span class="texto-suave" id="status-tela" aria-live="polite"></span>' +
        '</div>' +

        '<div class="cu6-resumo-portaria" aria-label="Identificação para a portaria">' +
          '<p><strong>Local:</strong> ' + esc(ingresso.evento.local) + '</p>' +
          '<p><strong>Titular:</strong> ' + esc(ingresso.titular) + '</p>' +
        '</div>' +

        (valido ? '<div class="aviso aviso--info dica-brilho">' + App.icone('sol') +
          '<div><strong>Aumente o brilho da tela</strong>Assim o leitor da portaria lê o QR Code mais rápido.</div></div>' : '') +

        '<section class="secao" aria-labelledby="sec-dados"><h2 id="sec-dados">Dados do ingresso</h2>' +
          '<dl class="dados-ingresso">' +
            dadosLinha('Evento', esc(ingresso.evento.nome)) +
            dadosLinha('Data', esc(App.util.dataLonga(ingresso.data))) +
            dadosLinha('Horário', esc(ingresso.horario)) +
            dadosLinha('Local', esc(ingresso.evento.local) + '<br><small>' + esc(ingresso.evento.endereco) + '</small>') +
            dadosLinha('Tipo', nomeTipo(ingresso.tipo) + ' · ' + App.util.preco(ingresso.valor)) +
            dadosLinha('Titular', esc(ingresso.titular) + '<br><small>CPF ' + cpfMascarado(ingresso.cpf) + '</small>') +
            dadosLinha('Situação', seloSituacao(ingresso)) +
          '</dl></section>' +

        '<button type="button" class="botao botao--secundario botao--bloco" id="baixar-pdf">' + App.icone('download') + 'Baixar PDF</button>' +
        '<p id="cu6-pdf-status" class="campo__dica" role="status" aria-live="polite"></p>' +
        '<nav class="cu4-links" aria-label="Pedido"><a href="#compras">Consultar compra e cancelamento</a></nav>' +

        '<details class="ferramentas-teste"' + (mensagem ? ' open' : '') + '><summary>' + App.icone('ferramenta') + '&nbsp;Ferramentas do protótipo</summary>' +
          '<div class="grupo-botoes">' +
            '<button type="button" class="botao botao--secundario" id="simular-portaria">Simular leitura na portaria</button>' +
            '<button type="button" class="botao botao--secundario" id="simular-offline">' +
              (estado.semInternetSimulado ? 'Voltar a ficar on-line' : 'Simular aparelho sem internet') + '</button>' +
          '</div></details>';

      tela.querySelector('h1').setAttribute('tabindex', '-1');

      tela.querySelector('#baixar-pdf').addEventListener('click', async function () {
        var botao = this, status = tela.querySelector('#cu6-pdf-status');
        botao.disabled = true;
        botao.setAttribute('aria-busy', 'true');
        status.textContent = 'Preparando PDF…';
        try {
          var resultado = await App.pdfIngresso.baixar(ingresso, function () { return ativa && botao.isConnected; });
          if (resultado) status.textContent = 'PDF preparado para download. Situação: ' + resultado.situacao + '. Confira os downloads do navegador.';
        } catch (e) {
          if (ativa && botao.isConnected) status.textContent = 'Não foi possível gerar o PDF. Toque em Baixar PDF para tentar novamente.';
        } finally {
          botao.disabled = false;
          botao.removeAttribute('aria-busy');
        }
      });
      tela.querySelector('#simular-portaria').addEventListener('click', simularPortaria);
      tela.querySelector('#simular-offline').addEventListener('click', function () {
        estado.semInternetSimulado = !estado.semInternetSimulado;
        App.renderizarNovamente();
      });
      atualizarStatusTela();
    }

    /* R6.2 – leitura simulada na portaria */
    function simularPortaria() {
      if (App.compras) ingresso = App.compras.ingressoAtual(ingresso);
      if (ingresso.situacao === 'valido' && App.util.jaPassou(ingresso.data)) {
        mensagem = { tipo: 'erro', titulo: 'Evento encerrado', texto: 'Este ingresso é de uma data passada. Entrada não permitida.' };
      } else if (ingresso.situacao === 'valido') {
        var hora = App.util.horaAgora();
        var leituras = App.armazenamento.ler(CHAVE_SITUACOES, {});
        leituras[ingresso.codigo] = { situacao: 'utilizado', utilizadoAs: hora };
        App.armazenamento.gravar(CHAVE_SITUACOES, leituras);
        ingresso.situacao = 'utilizado';
        ingresso.utilizadoAs = hora;
        mensagem = { tipo: 'sucesso', titulo: 'Entrada liberada', texto: 'Leitura registrada. Situação: Utilizado às ' + hora + '.' };
      } else if (ingresso.situacao === 'utilizado') {
        mensagem = { tipo: 'erro', titulo: 'Ingresso já utilizado às ' + ingresso.utilizadoAs,
          texto: 'Este ingresso já passou pela portaria e não pode ser usado de novo.' };
      } else {
        mensagem = { tipo: 'erro', titulo: 'Ingresso cancelado', texto: 'Entrada não permitida com este ingresso.' };
      }
      salvo = salvarOffline(ingresso);
      liberarTela();
      desenhar();
      window.scrollTo(0, 0);
      var banner = tela.querySelector('#resultado-portaria');
      if (banner) banner.focus({ preventScroll: true });
    }

    /* Screen Wake Lock API: mantém a tela acesa enquanto o ingresso está aberto */
    function atualizarStatusTela() {
      var el = tela.querySelector('#status-tela');
      if (el) el.textContent = travaTela ? 'Tela mantida acesa' : '';
    }

    function manterTelaAcesa() {
      var valido = ingresso.situacao === 'valido' && !App.util.jaPassou(ingresso.data);
      if (!ativa || !valido || travaTela) return;
      try {
        if (!('wakeLock' in navigator)) return;
        navigator.wakeLock.request('screen').then(function (trava) {
          if (!ativa) { trava.release(); return; }
          travaTela = trava;
          trava.addEventListener('release', function () { travaTela = null; atualizarStatusTela(); });
          atualizarStatusTela();
        }).catch(function () { /* recusado (bateria fraca, aba oculta…) */ });
      } catch (e) { /* navegador sem suporte */ }
    }

    function liberarTela() {
      try { if (travaTela) travaTela.release(); } catch (e) { /* ignora */ }
      travaTela = null;
    }

    function aoMudarVisibilidade() {
      if (document.visibilityState === 'visible') manterTelaAcesa();
    }

    desenhar();
    manterTelaAcesa();
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    function aoAtualizarOutraAba(ev) {
      if (ev.key === 'cu4.estado.v1' || ev.key === CHAVE_SITUACOES) App.renderizarNovamente();
    }
    window.addEventListener('storage', aoAtualizarOutraAba);

    return function aoSair() {
      ativa = false;
      liberarTela();
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);
      window.removeEventListener('storage', aoAtualizarOutraAba);
    };
  }, { titulo: 'Ingresso', voltarPara: 'meus-ingressos/lista' });
})();
