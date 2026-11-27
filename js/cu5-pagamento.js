/* CU5: processamento simulado e acompanhamento idempotente do pedido. */
(function () {
  'use strict';
  var C = App.compras, F = App.fluxo, esc = App.util.escapar;
  App.rota('pedido/:pedido', function (params, tela) {
    var ativa = true, consultando = false, statusAnterior = '';
    function desenhar(p) {
      if (!p) { tela.innerHTML = '<h1 class="titulo-tela">Pedido não encontrado</h1>' + F.botao('compras', 'Consultar minhas compras'); return; }
      var r = p.reservaId && C.reserva(p.reservaId);
      var pendente = p.status === 'pendente';
      var titulo = { pago: 'Compra confirmada!', pendente: p.forma === 'pix' ? 'Aguardando PIX' : 'Processando pagamento', recusado: 'Pagamento recusado', expirado: 'Prazo do PIX encerrado', cancelado: 'Compra cancelada' }[p.status];
      var ultima = p.tentativas[p.tentativas.length - 1];
      var falha = pendente && ultima && ultima.resultado === 'falha';
      if (falha) titulo = 'Pagamento em verificação';
      tela.innerHTML = (pendente && p.forma === 'pix' ? '<div class="cu4-relogio">Prazo do PIX: <strong role="timer" aria-live="off" id="cu5-prazo"></strong><span id="cu5-alerta" role="status"></span></div>' : '') +
        '<h1 class="titulo-tela">' + titulo + '</h1><p class="campo__dica">Pedido <span class="cu4-codigo">' + esc(p.id) + '</span></p>' +
        F.aviso(p.status === 'pago' ? 'Pagamento simulado aprovado. Seus ingressos estão disponíveis.' : p.status === 'recusado' ? 'O pagamento simulado foi recusado. Você pode tentar outro método no mesmo pedido enquanto a reserva valer.' :
          p.status === 'expirado' ? 'O PIX não foi confirmado no prazo. A reserva foi liberada e nenhum ingresso foi emitido.' : p.status === 'cancelado' ? 'Os ingressos foram invalidados. Reembolso: ' + (p.reembolso || 'Solicitado') + '.' :
          falha ? 'Não recebemos uma resposta definitiva. Aguarde e consulte a situação deste pedido. Uma nova cobrança está bloqueada.' : 'Não repita o pagamento. Acompanhe este pedido até receber o resultado.', p.status === 'pago' ? 'sucesso' : p.status === 'recusado' || p.status === 'expirado' ? 'erro' : 'info') +
        F.resumo(p) + '<section class="secao"><h2>Comprador</h2><p>' + esc(p.nome) + '<br>CPF ' + esc(App.cpf.formatar(p.cpf)) + '</p><p>Forma: ' + (p.forma === 'pix' ? 'PIX' : 'Cartão de crédito') + ' · Simulação</p></section>' +
        (pendente && p.forma === 'pix' ? '<section class="secao"><h2>PIX demonstrativo</h2><p>Este código não realiza pagamentos. Para testar a confirmação, use as ferramentas do protótipo.</p><p class="cu4-codigo" id="cu5-codigo">DEMONSTRACAO-SEM-VALOR-' + esc(p.id) + '</p><button class="botao botao--secundario botao--bloco" id="cu5-copiar">Copiar código demonstrativo</button><p id="cu5-copia" role="status"></p></section>' : '') +
        '<div data-erro></div><div class="grupo-botoes">' +
        (pendente ? '<button class="botao" id="cu5-consultar">Consultar situação</button>' : '') +
        (p.status === 'pago' ? p.ingressos.map(function (i, n) { return F.botao('ingresso/' + i.codigo, 'Abrir ingresso ' + (n + 1) + ' · ' + C.tipo(i.tipo)); }).join('') + F.botao('compras/pedido/' + p.id, 'Detalhes e cancelamento', true) : '') +
        (p.status === 'recusado' && r && r.status === 'ativa' ? F.botao('compra/pagamento/' + r.id, 'Tentar outro pagamento') : '') +
        (p.status === 'expirado' || p.status === 'recusado' && (!r || r.status !== 'ativa') ? F.botao('compra/resumo/' + p.reservaId, 'Refazer reserva') : '') +
        F.botao('compras', 'Minhas compras', true) + F.botao('lista', 'Ver eventos', true) + '</div>' +
        (pendente ? F.ferramentas('<button class="botao botao--secundario" id="cu5-aprovar">Simular pagamento aprovado</button><button class="botao botao--secundario" id="cu5-recusar">Simular pagamento recusado</button>' + (p.forma === 'pix' ? '<button class="botao botao--secundario" id="cu5-expirar">Simular PIX expirado</button>' : '')) : '');
      if (!C.persistente()) tela.insertAdjacentHTML('beforeend', F.aviso('O navegador não permitiu salvar. Os dados desta compra ficarão disponíveis somente nesta página até ela ser fechada.', 'erro'));
      var copiar = tela.querySelector('#cu5-copiar');
      tela.querySelectorAll('a[href="#compras/pedido/' + p.id + '"]').forEach(function (a) {
        a.onclick = function () { F.cpfCompras(p.cpf); };
      });
      if (copiar) copiar.onclick = async function () {
        var texto = tela.querySelector('#cu5-codigo').textContent;
        try { await navigator.clipboard.writeText(texto); if (ativa) tela.querySelector('#cu5-copia').textContent = 'Código demonstrativo copiado.'; }
        catch (e) { if (ativa) tela.querySelector('#cu5-copia').textContent = 'A cópia automática não está disponível. Selecione e copie o código acima.'; }
      };
      var consultar = tela.querySelector('#cu5-consultar');
      if (consultar) consultar.onclick = function () { consultar.disabled = true; atualizar(true); };
      ['aprovar', 'recusar'].forEach(function (acao) {
        var b = tela.querySelector('#cu5-' + acao);
        if (b) b.onclick = function () { this.disabled = true; C.simularResultado(p.id, acao === 'aprovar' ? 'aprovado' : 'recusado').then(function () { atualizar(); }); };
      });
      var expirar = tela.querySelector('#cu5-expirar');
      if (expirar) expirar.onclick = function () { C.simularTempo(p.reservaId, -1).then(function () { atualizar(); }); };
    }
    async function atualizar(manual) {
      if (!ativa || consultando) return; consultando = true;
      try {
        var p = await C.consultar(params.pedido);
        if (!ativa) return;
        if (!p || p.status !== statusAnterior) { statusAnterior = p && p.status; desenhar(p); }
        if (!p || p.status !== 'pendente') clearInterval(timer);
        if (manual) { var b = tela.querySelector('#cu5-consultar'); if (b) b.disabled = false; App.toast('Situação consultada: ' + (p && p.status || 'pedido não encontrado') + '.'); }
        var prazo = tela.querySelector('#cu5-prazo');
        if (prazo && p) {
          var s = Math.max(0, Math.ceil((p.expiraEm - Date.now()) / 1000));
          prazo.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
          if (s <= 120) tela.querySelector('#cu5-alerta').textContent = 'Restam menos de 2 minutos';
        }
      } catch (e) { if (ativa) F.erro(tela, 'Não foi possível consultar. Tente novamente.'); }
      finally { consultando = false; }
    }
    tela.innerHTML = '<h1 class="titulo-tela">Consultando pedido</h1><div class="carregando" role="status">Consultando situação…</div>';
    atualizar(); var timer = setInterval(atualizar, 1000);
    return function () { ativa = false; clearInterval(timer); };
  }, { titulo: 'Situação do pedido', voltarPara: 'compras' });
  App.ajuda.perguntas.push({ id: 'cu5-pendente', pergunta: 'O pagamento ficou pendente. Devo pagar de novo?', resposta: 'Não. Abra Minhas compras e acompanhe o mesmo pedido. Em uma falha de comunicação, o resultado ainda é desconhecido. O protótipo bloqueia nova cobrança enquanto houver um pagamento pendente. Para PIX, o prazo aparece na tela. As ferramentas permitem simular aprovação, recusa e expiração.' });
})();
