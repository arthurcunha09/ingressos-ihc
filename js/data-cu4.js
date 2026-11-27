/* CU4: contrato de integração de reservas, pedidos e ingressos.
   Dados fictícios locais; sem servidor nem cobrança real. */
(function () {
  'use strict';
  var CHAVE = 'cu4.estado.v1';
  var memoria;
  var persistente = true;
  var capacidades = {};
  var exemplos = JSON.parse(JSON.stringify(App.dados.ingressos));
  App.dados.eventos.forEach(function (e) {
    capacidades[e.id] = { inteira: e.ingressos.inteira.disponivel, meia: e.ingressos.meia.disponivel };
  });
  function id(prefixo) {
    return prefixo + (window.crypto && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 16) : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).toUpperCase();
  }
  function inicio(e, data) { return new Date((data || e.data) + 'T' + e.horario + ':00').getTime(); }
  function inicial() {
    var s = { versao: 1, reservas: [], pedidos: [] };
    exemplos.forEach(function (i) {
      var e = App.dados.buscarEvento(i.eventoId);
      s.pedidos.push({ id: i.pedido, exemplo: true, eventoId: i.eventoId, data: i.data, horario: i.horario,
        nome: i.titular, cpf: i.cpf, forma: 'pix', status: i.situacao === 'cancelado' ? 'cancelado' : 'pago',
        itens: { inteira: i.tipo === 'inteira' ? 1 : 0, meia: i.tipo === 'meia' ? 1 : 0 },
        precos: { inteira: e.ingressos.inteira.preco, meia: e.ingressos.meia.preco },
        total: i.valor, ingressos: [i], tentativas: [], criadoEm: Date.now(),
        protocolo: i.situacao === 'cancelado' ? 'EST-47950' : null,
        reembolso: i.situacao === 'cancelado' ? 'Solicitado' : null });
    });
    return s;
  }
  function ler() {
    var salvo = persistente ? App.armazenamento.ler(CHAVE, null) : null;
    memoria = salvo && salvo.versao === 1 && Array.isArray(salvo.pedidos) && Array.isArray(salvo.reservas) ? salvo : memoria || inicial();
    return memoria;
  }
  function gravar(s) { memoria = s; persistente = App.armazenamento.gravar(CHAVE, s); sincronizar(s); }
  function expirar(s) {
    var mudou = false;
    s.reservas.forEach(function (r) {
      if (r.status === 'ativa' && r.expiraEm <= Date.now()) { r.status = 'expirada'; mudou = true; }
    });
    s.pedidos.forEach(function (p) {
      if (p.status === 'pendente' && p.forma === 'pix' && p.expiraEm <= Date.now()) {
        p.status = 'expirado';
        var r = s.reservas.find(function (x) { return x.id === p.reservaId; });
        if (r) r.status = 'expirada';
        mudou = true;
      }
    });
    return mudou;
  }
  function estoque(s, eventoId, ignorarReserva) {
    var v = { inteira: capacidades[eventoId].inteira, meia: capacidades[eventoId].meia };
    s.reservas.forEach(function (r) {
      if (r.eventoId !== Number(eventoId) || r.id === ignorarReserva) return;
      if ((r.status === 'ativa' && r.expiraEm > Date.now()) || r.status === 'pagamento') {
        Object.keys(v).forEach(function (t) { v[t] -= r.itens[t]; });
      }
    });
    s.pedidos.forEach(function (p) {
      if (p.eventoId !== Number(eventoId)) return;
      if (!p.exemplo && p.status === 'pago') Object.keys(v).forEach(function (t) { v[t] -= p.itens[t]; });
      if (p.exemplo && p.canceladoAqui) Object.keys(v).forEach(function (t) { v[t] += p.itens[t]; });
    });
    return v;
  }
  function ingressoAtual(i, s) {
    s = s || ler();
    var p = s.pedidos.find(function (p) { return p.id === i.pedido; });
    var leitura = App.armazenamento.ler('cu6.situacoes', {})[i.codigo];
    return Object.assign({}, i, p && p.status === 'cancelado' ? { situacao: 'cancelado' } : leitura || {});
  }
  function sincronizar(s) {
    App.dados.eventos.forEach(function (e) {
      var v = estoque(s, e.id);
      Object.keys(v).forEach(function (t) { e.ingressos[t].disponivel = Math.max(0, v[t]); });
    });
    App.dados.ingressos = [];
    s.pedidos.forEach(function (p) { (p.ingressos || []).forEach(function (i) { App.dados.ingressos.push(ingressoAtual(i, s)); }); });
  }
  // A seção crítica não contém await: com Web Locks, abas do mesmo navegador
  // revalidam e gravam sob a mesma trava. Sem essa API, a simulação é de uma aba.
  function transacao(fn) {
    function executar() {
      var s = ler(), antes = JSON.stringify(s); expirar(s);
      var resultado;
      try { resultado = fn(s); } finally {
        if (JSON.stringify(s) !== antes) gravar(s); else sincronizar(s);
      }
      return resultado;
    }
    if (navigator.locks) return navigator.locks.request('entraai-cu4', executar);
    return Promise.resolve().then(executar);
  }
  // Leituras calculam expiração sem gravar fora da trava. A próxima mutação
  // ou consulta de pagamento persiste a transição sob Web Locks.
  function atualizar() { var s = ler(); expirar(s); sincronizar(s); return s; }
  function reserva(s, codigo) { return s.reservas.find(function (r) { return r.id === codigo; }); }
  function pedido(s, codigo) { return s.pedidos.find(function (p) { return p.id === codigo; }); }
  function exigirReserva(s, codigo) {
    var r = reserva(s, codigo);
    if (!r || r.status !== 'ativa' || r.expiraEm <= Date.now()) throw new Error('Sua reserva expirou. Faça a seleção novamente.');
    return r;
  }
  function emitir(p) {
    if (p.ingressos.length) return;
    Object.keys(p.itens).forEach(function (t) {
      for (var n = 0; n < p.itens[t]; n++) p.ingressos.push({ codigo: id('ENT-'), cpf: p.cpf, titular: p.nome,
        pedido: p.id, eventoId: p.eventoId, data: p.data, horario: p.horario, tipo: t, valor: p.precos[t], situacao: 'valido' });
    });
  }
  function resolver(s, p, resultado) {
    if (!p || p.status !== 'pendente') return p;
    if (p.forma === 'pix' && p.expiraEm <= Date.now()) return p;
    var r = reserva(s, p.reservaId);
    p.status = resultado === 'aprovado' ? 'pago' : 'recusado';
    if (p.tentativas.length) p.tentativas[p.tentativas.length - 1].status = p.status;
    if (p.status === 'pago') { r.status = 'concluida'; emitir(p); }
    else r.status = r.expiraEm > Date.now() ? 'ativa' : 'expirada';
    return p;
  }
  function motivoInelegivel(p) {
    if (p.status === 'cancelado') return 'Esta compra já foi cancelada.';
    if (p.status !== 'pago') return 'Somente compras pagas podem ser canceladas.';
    if (p.ingressos.some(function (i) { return ingressoAtual(i).situacao === 'utilizado'; })) return 'Um ingresso deste pedido já foi utilizado.';
    var e = App.dados.buscarEvento(p.eventoId);
    if (Date.now() >= inicio(e, p.data)) return 'O prazo terminou no início do evento.';
    return '';
  }
  var C = App.compras = {
    tipos: ['inteira', 'meia'],
    tipo: function (t) { return t === 'meia' ? 'Meia-entrada' : 'Inteira'; },
    atualizar: atualizar,
    persistente: function () { return persistente; },
    estoque: function (id, ignorar) { return estoque(atualizar(), id, ignorar); },
    reserva: function (id) { return reserva(atualizar(), id); },
    pedido: function (id) { return pedido(atualizar(), id); },
    pedidos: function (cpf) { return atualizar().pedidos.filter(function (p) { return p.cpf === cpf; }).reverse(); },
    ingressoAtual: ingressoAtual,
    motivoInelegivel: motivoInelegivel,
    total: function (r) { return C.tipos.reduce(function (v, t) { return v + r.itens[t] * r.precos[t]; }, 0); },
    reservar: function (eventoId, itens, anterior) {
      return transacao(function (s) {
        var e = App.dados.buscarEvento(eventoId);
        if (!e || inicio(e) <= Date.now()) throw new Error('Este evento não está disponível para compra.');
        var velha = reserva(s, anterior);
        var p = velha && s.pedidos.find(function (p) { return p.reservaId === velha.id; });
        if (p && p.status === 'pendente') throw new Error('Há um pagamento pendente. Acompanhe o pedido antes de refazer a seleção.');
        if (C.tipos.some(function (t) { return !Number.isInteger(itens[t]) || itens[t] < 0; }) || itens.inteira + itens.meia === 0) throw new Error('Selecione pelo menos um ingresso, com quantidades inteiras.');
        var disp = estoque(s, eventoId, velha && velha.status === 'ativa' ? velha.id : null);
        if (C.tipos.some(function (t) { return itens[t] > disp[t]; })) throw new Error('Quantidade indisponível. Restam ' + disp.inteira + ' inteiras e ' + disp.meia + ' meias. Ajuste sua seleção.');
        if (velha && velha.status === 'ativa') velha.status = 'liberada';
        var r = { id: id('RES-'), eventoId: Number(eventoId), itens: Object.assign({}, itens),
          precos: { inteira: e.ingressos.inteira.preco, meia: e.ingressos.meia.preco }, expiraEm: Date.now() + 600000, status: 'ativa' };
        s.reservas.push(r); return r;
      });
    },
    identificar: function (codigo, nome, cpf) {
      return transacao(function (s) {
        var r = exigirReserva(s, codigo);
        if (!nome.trim() || !App.cpf.valido(cpf)) throw new Error('Confira seu nome e CPF.');
        r.nome = nome.trim(); r.cpf = App.cpf.limpar(cpf); return r;
      });
    },
    pagar: function (codigo, forma, simulacao) {
      return transacao(function (s) {
        var p = s.pedidos.find(function (p) { return p.reservaId === codigo; });
        if (p && (p.status === 'pendente' || p.status === 'pago')) return p;
        var r = exigirReserva(s, codigo);
        if (!r.nome || !App.cpf.valido(r.cpf) || ['pix', 'cartao'].indexOf(forma) === -1) throw new Error('Revise seus dados e a forma de pagamento.');
        var e = App.dados.buscarEvento(r.eventoId);
        if (!p) {
          p = { id: id('PED-'), reservaId: r.id, eventoId: r.eventoId, data: e.data, horario: e.horario,
            itens: Object.assign({}, r.itens), precos: Object.assign({}, r.precos), total: C.total(r),
            nome: r.nome, cpf: r.cpf, criadoEm: Date.now(), ingressos: [], tentativas: [] };
          s.pedidos.push(p);
        }
        p.nome = r.nome; p.cpf = r.cpf;
        p.forma = forma; p.status = 'pendente'; p.expiraEm = r.expiraEm;
        p.tentativas.push({ id: id('PAG-'), forma: forma, status: 'pendente', resultado: simulacao || 'aprovado', prontoEm: Date.now() + 1200 });
        r.status = 'pagamento';
        if (p.total === 0) { resolver(s, p, 'aprovado'); p.tentativas = []; }
        return p;
      });
    },
    consultar: function (codigo) {
      return transacao(function (s) {
        var p = pedido(s, codigo);
        if (p && p.status === 'pendente' && p.forma === 'cartao') {
          var t = p.tentativas[p.tentativas.length - 1];
          if (t.prontoEm <= Date.now() && t.resultado !== 'falha') resolver(s, p, t.resultado);
        }
        return p;
      });
    },
    simularResultado: function (codigo, resultado) { return transacao(function (s) { return resolver(s, pedido(s, codigo), resultado); }); },
    simularTempo: function (codigo, segundos) { return transacao(function (s) {
      var r = reserva(s, codigo); if (r && r.status === 'ativa') r.expiraEm = Date.now() + segundos * 1000;
      var p = s.pedidos.find(function (p) { return p.reservaId === codigo && p.status === 'pendente' && p.forma === 'pix'; });
      if (p) p.expiraEm = Date.now() + segundos * 1000;
    }); },
    cancelar: function (codigo, cpf, motivo) {
      return transacao(function (s) {
        var p = pedido(s, codigo);
        if (!p || p.cpf !== cpf) throw new Error('Pedido não encontrado para este CPF.');
        if (p.status === 'cancelado') return p;
        var impedimento = motivoInelegivel(p);
        if (impedimento) throw new Error(impedimento);
        if (!motivo.trim()) throw new Error('Informe o motivo do cancelamento.');
        p.status = 'cancelado'; p.canceladoAqui = true; p.motivo = motivo.trim(); p.protocolo = id('EST-');
        p.reembolso = p.total ? 'Solicitado na mesma forma de pagamento' : 'Não se aplica: compra gratuita';
        p.ingressos.forEach(function (i) { i.situacao = 'cancelado'; });
        return p;
      });
    }
  };
  atualizar();
  // Notificações entre abas não interrompem formulários. A próxima leitura
  // consulta o estado novo; o CU6 revalida também antes de mostrar o QR.
  window.addEventListener('storage', function (ev) { if (ev.key === CHAVE) atualizar(); });
  window.addEventListener('hashchange', atualizar);
})();
