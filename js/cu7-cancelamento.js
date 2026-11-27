/* CU7: consulta de pedidos e cancelamento completo, com revalidação. */
(function () {
  'use strict';
  var C = App.compras, F = App.fluxo, esc = App.util.escapar;
  var cpfMemoria, motivos = {};
  function cpfAtual() { try { return sessionStorage.getItem('cu7.cpfSessao') || cpfMemoria; } catch (e) { return cpfMemoria; } }
  function guardarCpf(cpf) { cpfMemoria = cpf; try { sessionStorage.setItem('cu7.cpfSessao', cpf); } catch (e) { /* memória */ } }
  F.cpfCompras = guardarCpf;
  function nomeStatus(p) { return { pago: 'Pago', pendente: 'Pagamento pendente', recusado: 'Pagamento recusado', expirado: 'Expirado', cancelado: 'Cancelado' }[p.status]; }
  App.rota('compras', function (params, tela) {
    tela.innerHTML = '<h1 class="titulo-tela">Minhas compras</h1><p class="subtitulo">Consulte pedidos, acompanhe pagamentos e solicite cancelamento.</p><form id="cu7-consulta" novalidate>' +
      F.campo('cu7-cpf', 'CPF usado na compra', App.cpf.formatar(cpfAtual()), 'inputmode="numeric" maxlength="14" autocomplete="off" placeholder="000.000.000-00"') +
      '<button class="botao botao--bloco" type="submit">Consultar compras</button></form><div id="cu7-lista" aria-live="polite"></div>';
    var campo = tela.querySelector('#cu7-cpf'); campo.oninput = function () { this.value = App.cpf.formatar(this.value); };
    function listar(cpf) {
      var pedidos = C.pedidos(cpf);
      tela.querySelector('#cu7-lista').innerHTML = pedidos.length ? '<h2 class="cu7-subtitulo">' + pedidos.length + ' pedido(s)</h2><ul class="cu7-lista">' + pedidos.map(function (p) {
        var e = App.dados.buscarEvento(p.eventoId), impedimento = C.motivoInelegivel(p);
        return '<li><a class="secao cu7-pedido" href="#compras/pedido/' + esc(p.id) + '"><span class="selo">' + nomeStatus(p) + '</span><h3>' + esc(e.nome) + '</h3><p>' + esc(App.util.dataCurta(p.data)) + ' · ' + App.util.preco(p.total) + '</p><p>' + esc(impedimento || 'Elegível para cancelamento') + '</p><span>Ver pedido e opções</span></a></li>';
      }).join('') + '</ul>' : '<div class="estado-vazio"><h2>Nenhuma compra encontrada</h2><p>Confira o CPF ou escolha um evento para começar.</p>' + F.botao('lista', 'Ver eventos') + '</div>';
    }
    var ativa = true;
    tela.querySelector('form').onsubmit = async function (ev) {
      ev.preventDefault(); var cpf = App.cpf.limpar(campo.value);
      if (!F.validar(tela, { 'cu7-cpf': App.cpf.valido(cpf) ? '' : 'CPF inválido. Confira os 11 números digitados.' })) return;
      var b = tela.querySelector('[type="submit"]'); b.disabled = true; b.textContent = 'Consultando…';
      await App.simularRequisicao(function () {}, 300);
      if (!ativa) return;
      guardarCpf(cpf); listar(cpf); b.disabled = false; b.textContent = 'Consultar compras';
    };
    if (App.cpf.valido(cpfAtual())) listar(cpfAtual());
    return function () { ativa = false; };
  }, { titulo: 'Minhas compras', voltarPara: 'lista' });
  function obter(params, tela) {
    var p = C.pedido(params.pedido);
    if (!p || p.cpf !== cpfAtual()) {
      tela.innerHTML = '<h1 class="titulo-tela">Consulte sua compra</h1>' + F.aviso('Informe o CPF usado na compra para localizar este pedido.') + F.botao('compras', 'Informar CPF'); return null;
    }
    return p;
  }
  function regras() { return F.aviso('Regra demonstrativa: cancelamento antes do início do evento, com todos os ingressos sem uso. O pedido inteiro será cancelado. Reembolso integral solicitado na mesma forma de pagamento.'); }
  App.rota('compras/pedido/:pedido', function (params, tela) {
    var p = obter(params, tela); if (!p) return;
    var motivo = C.motivoInelegivel(p);
    tela.innerHTML = '<h1 class="titulo-tela">Detalhes da compra</h1><p class="cu4-codigo">Pedido ' + esc(p.id) + '</p><p><span class="selo">' + nomeStatus(p) + '</span></p>' + F.resumo(p) +
      (p.status === 'cancelado' ? F.aviso('Cancelamento confirmado. Protocolo: ' + p.protocolo + '. Reembolso: ' + p.reembolso + '.', 'sucesso') : regras()) +
      (motivo && p.status !== 'cancelado' ? F.aviso(motivo, 'erro') : '') + '<div class="grupo-botoes">' +
      (!motivo ? F.botao('cancelamento/' + p.id, 'Solicitar cancelamento', true) : '') +
      (p.status === 'pendente' || p.status === 'recusado' ? F.botao('pedido/' + p.id, 'Acompanhar pagamento') : '') +
      (p.status === 'pago' || p.status === 'cancelado' ? p.ingressos.map(function (i, n) { return F.botao('ingresso/' + i.codigo, 'Ver ingresso ' + (n + 1), true); }).join('') : '') +
      F.botao('compras', 'Voltar às compras', true) + '</div>';
  }, { titulo: 'Detalhes da compra', voltarPara: 'compras' });
  App.rota('cancelamento/:pedido', function (params, tela) {
    var p = obter(params, tela); if (!p) return;
    var impedimento = C.motivoInelegivel(p);
    if (impedimento) { tela.innerHTML = '<h1 class="titulo-tela">Cancelamento indisponível</h1>' + F.aviso(impedimento, 'erro') + F.botao('compras/pedido/' + p.id, 'Voltar ao pedido'); return; }
    tela.innerHTML = '<h1 class="titulo-tela">Solicitar cancelamento</h1>' + F.resumo(p) + regras() +
      '<form class="cu7-formulario" novalidate><div class="campo"><label for="cu7-motivo">Motivo do cancelamento</label><textarea id="cu7-motivo" maxlength="300" rows="3" aria-describedby="cu7-motivo-erro">' + esc(motivos[p.id] || '') + '</textarea><p id="cu7-motivo-erro" class="campo__erro" aria-live="polite"></p></div><button class="botao botao--bloco" type="submit">Revisar cancelamento</button></form><div class="grupo-botoes">' + F.botao('compras/pedido/' + p.id, 'Manter minha compra', true) + '</div>';
    tela.querySelector('form').onsubmit = function (ev) {
      ev.preventDefault(); var motivo = tela.querySelector('#cu7-motivo').value.trim();
      if (!F.validar(tela, { 'cu7-motivo': motivo ? '' : 'Informe o motivo do cancelamento.' })) return;
      motivos[p.id] = motivo; App.ir('cancelamento/revisao/' + p.id);
    };
  }, { titulo: 'Solicitar cancelamento', voltarPara: 'compras' });
  App.rota('cancelamento/revisao/:pedido', function (params, tela) {
    var p = obter(params, tela); if (!p) return;
    if (p.status === 'cancelado') { App.ir('compras/pedido/' + p.id, { substituir: true }); return; }
    if (!motivos[p.id]) { App.ir('cancelamento/' + p.id, { substituir: true }); return; }
    tela.innerHTML = '<h1 class="titulo-tela">Confirmar cancelamento?</h1>' + F.resumo(p) + regras() +
      '<section class="secao"><h2>O que acontecerá</h2><p>' + p.ingressos.length + ' ingresso(s) serão invalidados.</p><p>Motivo: ' + esc(motivos[p.id]) + '</p><p>Valor do reembolso: <strong>' + App.util.preco(p.total) + '</strong></p><p>' + (p.total ? 'Devolução na mesma forma: ' + (p.forma === 'pix' ? 'PIX' : 'cartão de crédito') + '. A confirmação solicita o reembolso simulado; a compensação fica pendente.' : 'Compra gratuita: não haverá solicitação ao serviço de pagamento.') + '</p></section><div data-erro></div><div class="grupo-botoes"><button class="botao" id="cu7-confirmar">Confirmar cancelamento da compra</button>' + F.botao('compras/pedido/' + p.id, 'Manter minha compra', true) + '</div>' + F.ferramentas('<button class="botao botao--secundario" id="cu7-falha">Simular falha na próxima solicitação</button>');
    var falhar = false, enviando = false;
    tela.querySelector('#cu7-falha').onclick = function () { falhar = true; App.toast('A próxima solicitação falhará sem cancelar o pedido.'); };
    tela.querySelector('#cu7-confirmar').onclick = async function () {
      if (enviando) return; enviando = true; this.disabled = true;
      try {
        await App.simularRequisicao(function () { if (falhar) { falhar = false; throw new Error('Não foi possível solicitar o cancelamento. Sua compra foi mantida. Tente novamente.'); } }, 350);
        if (!tela.isConnected) return;
        await C.cancelar(p.id, cpfAtual(), motivos[p.id]);
        if (tela.isConnected) App.ir('compras/pedido/' + p.id, { substituir: true });
      } catch (e) { if (tela.isConnected) { F.erro(tela, e.message); this.disabled = false; enviando = false; } }
    };
  }, { titulo: 'Confirmar cancelamento', voltarPara: 'compras' });
  App.ajuda.perguntas.push({ id: 'cu7-cancelar', pergunta: 'Como cancelo uma compra?', resposta: 'Abra Minhas compras, informe o CPF e escolha o pedido. Neste protótipo, a regra demonstrativa permite cancelar antes do início do evento e sem ingressos utilizados. Informe o motivo, revise e confirme. Todos os ingressos do pedido são invalidados, e o reembolso integral é solicitado na mesma forma de pagamento. Guarde o protocolo. Compras gratuitas não acionam reembolso.' });
})();
