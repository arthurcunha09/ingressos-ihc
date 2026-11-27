/* CU4: identificar comprador, escolher pagamento e revisar a compra. */
(function () {
  'use strict';
  var C = App.compras, esc = App.util.escapar;
  var escolhas = {};
  var F = App.fluxo = {};
  F.botao = function (rota, texto, secundario) {
    return '<a class="botao botao--bloco' + (secundario ? ' botao--secundario' : '') + '" href="#' + esc(rota) + '">' + esc(texto) + '</a>';
  };
  F.aviso = function (texto, tipo) {
    return '<div class="aviso aviso--' + (tipo || 'info') + '" role="' + (tipo === 'erro' ? 'alert' : 'status') + '">' + App.icone(tipo === 'erro' ? 'erro' : 'alerta') + '<div>' + esc(texto) + '</div></div>';
  };
  F.erro = function (tela, mensagem) {
    var el = tela.querySelector('[data-erro]');
    el.innerHTML = mensagem ? F.aviso(mensagem, 'erro') : '';
    if (mensagem) { el.tabIndex = -1; el.focus(); }
  };
  F.ferramentas = function (html) { return '<details class="ferramentas-teste"><summary>Ferramentas do protótipo</summary><div class="grupo-botoes">' + html + '</div></details>'; };
  F.campo = function (id, nome, valor, atributos) {
    return '<div class="campo"><label for="' + id + '">' + nome + '</label><input type="text" id="' + id + '" value="' + esc(valor || '') + '" ' + (atributos || '') + ' aria-describedby="' + id + '-erro"><p class="campo__erro" id="' + id + '-erro" aria-live="polite"></p></div>';
  };
  F.validar = function (tela, erros) {
    var primeiro;
    Object.keys(erros).forEach(function (id) {
      var campo = tela.querySelector('#' + id), erro = tela.querySelector('#' + id + '-erro');
      campo.setAttribute('aria-invalid', erros[id] ? 'true' : 'false'); erro.textContent = erros[id] || '';
      if (erros[id] && !primeiro) primeiro = campo;
    });
    if (primeiro) primeiro.focus();
    return !primeiro;
  };
  F.resumo = function (r) {
    var e = App.dados.buscarEvento(r.eventoId);
    return '<section class="secao cu4-resumo"><h2>' + esc(e.nome) + '</h2>' +
      '<p>' + esc(App.util.dataCurta(r.data || e.data)) + ' · ' + esc(r.horario || e.horario) + '<br>' + esc(e.local) + '</p>' +
      '<dl>' + C.tipos.filter(function (t) { return r.itens[t] > 0; }).map(function (t) {
        return '<div><dt>' + r.itens[t] + ' × ' + C.tipo(t) + '</dt><dd>' + App.util.preco(r.itens[t] * r.precos[t]) + '</dd></div>';
      }).join('') + '<div><dt>Taxas</dt><dd>R$ 0,00</dd></div><div class="cu4-total"><dt>Total</dt><dd>' + App.util.preco(r.total == null ? C.total(r) : r.total) + '</dd></div></dl></section>';
  };
  F.relogio = function () { return '<div class="cu4-relogio"><span>Reserva: <strong data-tempo role="timer" aria-live="off"></strong></span><span data-alerta-tempo role="status" aria-live="polite"></span></div>'; };
  F.expirada = function (r, tela) {
    tela.innerHTML = '<h1 class="titulo-tela">Reserva expirada</h1>' + F.aviso('O tempo da reserva terminou. Os ingressos voltaram ao estoque. Nenhuma nova cobrança foi enviada.', 'erro') +
      F.resumo(r) + '<div data-erro></div><div class="grupo-botoes"><button class="botao" id="cu3-refazer">Reservar as mesmas quantidades</button>' + F.botao('compra/' + r.eventoId, 'Ajustar seleção', true) + F.botao('lista', 'Ver outros eventos', true) + '</div>';
    tela.querySelector('#cu3-refazer').onclick = async function () {
      this.disabled = true;
      try { var nova = await C.reservar(r.eventoId, r.itens, r.id); F.lembrarReserva(nova.id); App.ir('compra/resumo/' + nova.id); }
      catch (e) { if (tela.isConnected) { F.erro(tela, e.message); this.disabled = false; } }
    };
  };
  F.lembrarReserva = function (id) {
    F.reservaId = id;
    try { sessionStorage.setItem('cu3.reservaAtual', id); } catch (e) { /* memória */ }
  };
  F.reservaAtual = function () {
    try { return sessionStorage.getItem('cu3.reservaAtual') || F.reservaId; } catch (e) { return F.reservaId; }
  };
  F.rotaReserva = function (rota, titulo, render) {
    App.rota(rota, function (params, tela) {
      var r = C.reserva(params.reserva);
      if (!r) { tela.innerHTML = '<h1 class="titulo-tela">Selecione seus ingressos</h1>' + F.aviso('Não encontramos esta reserva neste aparelho.') + F.botao('lista', 'Ver eventos'); return; }
      var p = C.atualizar().pedidos.find(function (p) { return p.reservaId === r.id; });
      if (p && (p.status === 'pago' || p.status === 'pendente' || p.status === 'cancelado')) { App.ir('pedido/' + p.id, { substituir: true }); return; }
      if (r.status !== 'ativa' || r.expiraEm <= Date.now()) { F.expirada(r, tela); return; }
      var limpar = render(r, tela);
      var avisou = false, terminou = false;
      function tick() {
        if (!tela.isConnected || terminou) return;
        var atual = C.reserva(r.id);
        if (atual.status !== 'ativa' || atual.expiraEm <= Date.now()) {
          terminou = true;
          if (limpar) limpar();
          var pedido = C.atualizar().pedidos.find(function (p) { return p.reservaId === r.id && (p.status === 'pendente' || p.status === 'pago'); });
          if (pedido) App.ir('pedido/' + pedido.id, { substituir: true }); else F.expirada(atual, tela);
          return;
        }
        var segundos = Math.max(0, Math.ceil((atual.expiraEm - Date.now()) / 1000));
        var el = tela.querySelector('[data-tempo]');
        if (el) el.textContent = String(Math.floor(segundos / 60)).padStart(2, '0') + ':' + String(segundos % 60).padStart(2, '0');
        if (segundos <= 120 && !avisou) {
          avisou = true;
          var aviso = tela.querySelector('[data-alerta-tempo]');
          if (aviso) aviso.textContent = 'Restam menos de 2 minutos';
        }
      }
      tick(); var timer = setInterval(tick, 1000);
      return function () { clearInterval(timer); if (limpar) limpar(); };
    }, { titulo: titulo, voltarPara: 'lista' });
  };
  F.testarTempo = function (r, tela) {
    ['expirar', 'alertar'].forEach(function (acao) {
      var el = tela.querySelector('#cu3-' + acao);
      if (el) el.onclick = function () { C.simularTempo(r.id, acao === 'expirar' ? -1 : 119).then(function () { if (tela.isConnected) App.renderizarNovamente(); }); };
    });
  };
  F.botoesTempo = '<button type="button" class="botao botao--secundario" id="cu3-alertar">Simular aviso de 2 minutos</button><button type="button" class="botao botao--secundario" id="cu3-expirar">Simular reserva expirada</button>';
  F.escolha = function (id) { return escolhas[id]; };
  F.rotaReserva('compra/identificacao/:reserva', 'Identificação do comprador', function (r, tela) {
    tela.innerHTML = F.relogio() + '<p class="cu4-etapa">Etapa 2 de 4 · Identificação</p><h1 class="titulo-tela">Quem está comprando?</h1><p class="subtitulo">Os ingressos ficarão vinculados a este CPF.</p>' +
      F.resumo(r) + '<form id="cu4-identificacao" novalidate>' +
      F.campo('cu4-nome', 'Nome do comprador', r.nome, 'autocomplete="name" maxlength="100"') +
      F.campo('cu4-cpf', 'CPF', App.cpf.formatar(r.cpf), 'inputmode="numeric" maxlength="14" placeholder="000.000.000-00" autocomplete="off"') +
      '<div data-erro></div><button class="botao botao--bloco" type="submit">Continuar para pagamento</button></form><div class="grupo-botoes">' + F.botao('compra/' + r.eventoId, 'Alterar ingressos', true) + '</div>' + F.ferramentas(F.botoesTempo);
    tela.querySelector('#cu4-cpf').oninput = function () { this.value = App.cpf.formatar(this.value); };
    tela.querySelector('form').onsubmit = async function (ev) {
      ev.preventDefault();
      var nome = tela.querySelector('#cu4-nome').value.trim(), cpf = tela.querySelector('#cu4-cpf').value;
      if (!F.validar(tela, { 'cu4-nome': nome ? '' : 'Informe o nome do comprador.', 'cu4-cpf': App.cpf.valido(cpf) ? '' : 'CPF inválido. Confira os 11 números e os dígitos verificadores.' })) return;
      var b = tela.querySelector('[type="submit"]'); b.disabled = true;
      try { await C.identificar(r.id, nome, cpf); if (tela.isConnected) App.ir('compra/pagamento/' + r.id); }
      catch (e) { if (tela.isConnected) { F.erro(tela, e.message); b.disabled = false; } }
    };
    F.testarTempo(r, tela);
  });
  function cartaoValido(n) {
    if (!/^\d{13,19}$/.test(n) || /^(\d)\1+$/.test(n)) return false;
    var soma = 0, dobro = false;
    for (var i = n.length - 1; i >= 0; i--) { var d = Number(n[i]); if (dobro) { d *= 2; if (d > 9) d -= 9; } soma += d; dobro = !dobro; }
    return soma % 10 === 0;
  }
  F.rotaReserva('compra/pagamento/:reserva', 'Forma de pagamento', function (r, tela) {
    if (!r.cpf) { App.ir('compra/identificacao/' + r.id, { substituir: true }); return; }
    var escolha = escolhas[r.id] || { forma: 'pix', simulacao: 'aprovado' };
    tela.innerHTML = F.relogio() + '<p class="cu4-etapa">Etapa 3 de 4 · Pagamento</p><h1 class="titulo-tela">Como deseja pagar?</h1><p class="subtitulo">Total: ' + App.util.preco(C.total(r)) + ' · Sem taxas adicionais.</p>' +
      F.aviso('Demonstração: nenhum pagamento real será realizado. Use somente dados fictícios.') +
      '<form id="cu4-pagamento" novalidate><fieldset class="cu4-opcoes"><legend>Forma de pagamento</legend>' +
      '<label><input type="radio" name="forma" value="pix"' + (escolha.forma === 'pix' ? ' checked' : '') + '> PIX</label>' +
      '<label><input type="radio" name="forma" value="cartao"' + (escolha.forma === 'cartao' ? ' checked' : '') + '> Cartão de crédito</label></fieldset>' +
      '<p id="cu4-pix-info">O código PIX demonstrativo aparece após confirmar a compra. O prazo é o tempo restante da reserva.</p>' +
      '<div id="cu4-cartao" hidden>' + F.campo('cu4-numero', 'Número do cartão fictício', '', 'inputmode="numeric" maxlength="23" placeholder="4111 1111 1111 1111" autocomplete="off"') +
      F.campo('cu4-validade', 'Validade (MM/AA)', '', 'inputmode="numeric" maxlength="5" placeholder="12/30" autocomplete="off"') +
      F.campo('cu4-cvv', 'Código de segurança fictício', '', 'inputmode="numeric" maxlength="4" autocomplete="off"') + '</div>' +
      '<div data-erro></div><button type="submit" class="botao botao--bloco">Revisar compra</button></form>' +
      '<div class="grupo-botoes">' + F.botao('compra/identificacao/' + r.id, 'Editar identificação', true) + '</div>' +
      F.ferramentas('<div class="campo"><label for="cu5-simulacao">Resultado do cartão</label><select id="cu5-simulacao"><option value="aprovado">Aprovado</option><option value="recusado">Recusado</option><option value="falha">Falha de comunicação (pendente)</option></select></div>' + F.botoesTempo);
    tela.querySelector('#cu5-simulacao').value = escolha.simulacao;
    function trocar() {
      var cartao = tela.querySelector('[name="forma"]:checked').value === 'cartao';
      tela.querySelector('#cu4-cartao').hidden = !cartao; tela.querySelector('#cu4-pix-info').hidden = cartao;
    }
    tela.querySelectorAll('[name="forma"]').forEach(function (el) { el.onchange = trocar; }); trocar();
    tela.querySelector('#cu4-numero').oninput = function () { this.value = this.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim(); };
    tela.querySelector('#cu4-validade').oninput = function () { var v = this.value.replace(/\D/g, '').slice(0, 4); this.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v; };
    tela.querySelector('form').onsubmit = function (ev) {
      ev.preventDefault(); var forma = tela.querySelector('[name="forma"]:checked').value;
      if (forma === 'cartao') {
        var numero = tela.querySelector('#cu4-numero').value.replace(/\s/g, ''), validade = tela.querySelector('#cu4-validade').value;
        var m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(validade);
        var valida = m && new Date(2000 + Number(m[2]), Number(m[1]), 1).getTime() > Date.now();
        if (!F.validar(tela, { 'cu4-numero': cartaoValido(numero) ? '' : 'Confira o número do cartão fictício.', 'cu4-validade': valida ? '' : 'Informe uma validade futura em MM/AA.', 'cu4-cvv': /^\d{3,4}$/.test(tela.querySelector('#cu4-cvv').value) ? '' : 'Informe 3 ou 4 números.' })) return;
      }
      escolhas[r.id] = { forma: forma, simulacao: tela.querySelector('#cu5-simulacao').value };
      // PAN, validade e CVV nunca são guardados em armazenamento nem no pedido.
      App.ir('compra/revisao/' + r.id);
    };
    F.testarTempo(r, tela);
  });
  F.rotaReserva('compra/revisao/:reserva', 'Revisar e confirmar', function (r, tela) {
    var escolha = escolhas[r.id];
    if (!r.cpf) { App.ir('compra/identificacao/' + r.id, { substituir: true }); return; }
    if (!escolha) { App.ir('compra/pagamento/' + r.id, { substituir: true }); return; }
    tela.innerHTML = F.relogio() + '<p class="cu4-etapa">Etapa 4 de 4 · Revisão</p><h1 class="titulo-tela">Confira antes de confirmar</h1>' + F.resumo(r) +
      '<section class="secao"><h2>Comprador e pagamento</h2><p>' + esc(r.nome) + '<br>CPF ' + esc(App.cpf.formatar(r.cpf)) + '</p><p>' + (escolha.forma === 'pix' ? 'PIX' : 'Cartão de crédito') + ' · Pagamento simulado</p></section>' +
      F.aviso('Meia-entrada: leve o comprovante do direito à entrada. Cancelamento demonstrativo: antes do início do evento, sem ingressos utilizados; devolução integral na mesma forma de pagamento.') +
      '<div data-erro></div><div class="grupo-botoes"><button class="botao" id="cu4-confirmar">Confirmar compra · ' + App.util.preco(C.total(r)) + '</button>' +
      F.botao('compra/pagamento/' + r.id, 'Editar pagamento', true) + F.botao('compra/identificacao/' + r.id, 'Editar comprador', true) + F.botao('compra/' + r.eventoId, 'Alterar ingressos', true) + '</div>' + F.ferramentas(F.botoesTempo);
    var enviando = false;
    tela.querySelector('#cu4-confirmar').onclick = async function () {
      if (enviando) return; enviando = true; this.disabled = true; this.textContent = 'Registrando pedido…';
      try { var p = await C.pagar(r.id, escolha.forma, escolha.simulacao); if (tela.isConnected) App.ir('pedido/' + p.id, { substituir: true }); }
      catch (e) { if (tela.isConnected) { F.erro(tela, e.message); this.disabled = false; this.textContent = 'Confirmar compra'; enviando = false; } }
    };
    F.testarTempo(r, tela);
  });
  App.ajuda.perguntas.push({ id: 'cu4-compra', pergunta: 'Como compro e acompanho meu pedido?', resposta: 'Escolha as quantidades, reserve por 10 minutos, informe nome e CPF, escolha PIX ou cartão fictício e revise antes de confirmar. Um pedido pendente deve ser acompanhado em Minhas compras; não envie outro pagamento. Todas as cobranças são simuladas.' });
})();
