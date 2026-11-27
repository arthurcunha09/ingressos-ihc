/* CU3: seleção e reserva. A rota histórica compra/:id é preservada. */
(function () {
  'use strict';
  var C = App.compras, F = App.fluxo, esc = App.util.escapar;
  var selecoes = {};
  App.rota('compra/:id', function (params, tela) {
    C.atualizar();
    var e = App.dados.buscarEvento(params.id);
    if (!e) { tela.innerHTML = '<h1 class="titulo-tela">Evento não encontrado</h1>' + F.botao('lista', 'Voltar à lista'); return; }
    var anterior = C.reserva(F.reservaAtual());
    if (anterior && anterior.eventoId !== e.id) anterior = null;
    var p = anterior && C.atualizar().pedidos.find(function (p) { return p.reservaId === anterior.id && p.status === 'pendente'; });
    if (p) { App.ir('pedido/' + p.id, { substituir: true }); return; }
    var qtd = Object.assign({ inteira: 0, meia: 0 }, selecoes[e.id] || (anterior && anterior.itens));
    var ignorar = anterior && anterior.status === 'ativa' ? anterior.id : null;
    var disp = C.estoque(e.id, ignorar);
    tela.innerHTML = '<p class="cu4-etapa">Etapa 1 de 4 · Ingressos</p><h1 class="titulo-tela">Selecione seus ingressos</h1><p class="subtitulo">' + esc(e.nome) + '</p>' +
      (ignorar ? F.aviso('Você já tem uma reserva. Alterar quantidades só a substitui depois da nova confirmação.') : '') +
      C.tipos.map(function (t) {
        return '<section class="secao"><h2>' + C.tipo(t) + ' · ' + App.util.preco(e.ingressos[t].preco) + '</h2><p class="campo__dica">' +
          (t === 'meia' ? 'Meia-entrada: apresente o documento que comprova o direito na entrada.' : 'Ingresso pelo valor integral.') + '</p>' +
          '<p data-disponivel="' + t + '">' + (disp[t] ? disp[t] + ' disponíveis' : 'Esgotado') + '</p><div class="cu3-quantidade">' +
          '<button class="botao botao--secundario" type="button" data-menos="' + t + '" aria-label="Diminuir ' + C.tipo(t).toLowerCase() + '">−</button>' +
          '<output data-quantidade="' + t + '" aria-label="Quantidade de ' + C.tipo(t).toLowerCase() + '"></output>' +
          '<button class="botao botao--secundario" type="button" data-mais="' + t + '" aria-label="Adicionar ' + C.tipo(t).toLowerCase() + '">+</button></div><p>Subtotal: <strong data-subtotal="' + t + '"></strong></p></section>';
      }).join('') + '<div data-erro></div><p class="cu3-total" aria-live="polite">Total: <strong id="cu3-total"></strong></p><p class="campo__dica">Sem taxas. Ao confirmar, os ingressos ficam reservados por 10 minutos.</p>' +
      '<div class="grupo-botoes"><button class="botao" id="cu3-reservar">Reservar e continuar</button>' +
      F.botao('evento/' + e.id, 'Voltar ao evento', true) + '</div>' +
      F.ferramentas('<button class="botao botao--secundario" id="cu3-falta">Simular indisponibilidade ao confirmar</button>');
    var simulacao = false, ocupado = false;
    function atualizar() {
      C.tipos.forEach(function (t) {
        tela.querySelector('[data-quantidade="' + t + '"]').textContent = qtd[t];
        tela.querySelector('[data-subtotal="' + t + '"]').textContent = App.util.preco(qtd[t] * e.ingressos[t].preco);
        tela.querySelector('[data-menos="' + t + '"]').disabled = ocupado || qtd[t] === 0;
        tela.querySelector('[data-mais="' + t + '"]').disabled = ocupado || qtd[t] >= disp[t];
      });
      selecoes[e.id] = Object.assign({}, qtd);
      tela.querySelector('#cu3-total').textContent = App.util.preco(qtd.inteira * e.ingressos.inteira.preco + qtd.meia * e.ingressos.meia.preco);
      tela.querySelector('#cu3-reservar').disabled = ocupado || qtd.inteira + qtd.meia === 0;
    }
    tela.querySelectorAll('[data-mais], [data-menos]').forEach(function (b) {
      b.onclick = function () { var t = b.dataset.mais || b.dataset.menos; qtd[t] += b.dataset.mais ? 1 : -1; F.erro(tela, ''); atualizar(); };
    });
    tela.querySelector('#cu3-falta').onclick = function () { simulacao = true; App.toast('A próxima confirmação mostrará uma indisponibilidade simulada.'); };
    tela.querySelector('#cu3-reservar').onclick = async function () {
      if (ocupado) return; ocupado = true; atualizar(); this.textContent = 'Verificando disponibilidade…';
      try {
        await App.simularRequisicao(function () {
          if (simulacao) { simulacao = false; throw new Error('Indisponibilidade simulada: restam 1 inteira e 0 meias. Sua seleção foi mantida para ajuste. Tente novamente para consultar o estoque local.'); }
        }, 350);
        if (!tela.isConnected) return;
        var r = await C.reservar(e.id, qtd, anterior && anterior.id);
        F.lembrarReserva(r.id);
        if (tela.isConnected) App.ir('compra/resumo/' + r.id);
      } catch (erro) { if (tela.isConnected) F.erro(tela, erro.message); }
      finally { if (tela.isConnected) { ocupado = false; atualizar(); tela.querySelector('#cu3-reservar').textContent = 'Reservar e continuar'; } }
    };
    atualizar();
  }, { titulo: 'Selecionar ingressos', voltarPara: 'lista' });
  F.rotaReserva('compra/resumo/:reserva', 'Resumo da reserva', function (r, tela) {
    tela.innerHTML = F.relogio() + '<h1 class="titulo-tela">Ingressos reservados</h1>' + F.resumo(r) +
      '<p>Confira as quantidades e continue para informar os dados do comprador.</p><div class="grupo-botoes">' +
      F.botao('compra/identificacao/' + r.id, 'Continuar compra') + F.botao('compra/' + r.eventoId, 'Alterar seleção', true) + '</div>' + F.ferramentas(F.botoesTempo);
    F.testarTempo(r, tela);
  });
  App.ajuda.perguntas.push({ id: 'cu3-reserva', pergunta: 'Quanto tempo dura a reserva?', resposta: 'A reserva dura 10 minutos. O contador acompanha a identificação, o pagamento e a revisão, com aviso nos últimos 2 minutos. Se expirar antes do envio do pagamento, você pode tentar reservar as mesmas quantidades com um toque, sujeito ao estoque atual.' });
})();
