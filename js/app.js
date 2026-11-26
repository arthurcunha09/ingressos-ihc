/* =====================================================================
   app.js — núcleo COMUM do protótipo (roteador, cabeçalho, utilitários).
   Alterações aqui afetam todos os casos de uso: combine com o grupo.

   Como um caso de uso registra uma tela:

     App.rota('compra/:id', function (params, tela) {
       tela.innerHTML = '<h1 class="titulo-tela">Comprar</h1>';
       return function aoSair() { ... };        // opcional
     }, { titulo: 'Comprar ingressos', voltarPara: 'lista' });

   - O padrão é o hash sem "#". Trechos com ":" viram params (params.id).
   - Se dois arquivos registrarem o mesmo padrão, vale o ÚLTIMO carregado
     (ordem das tags <script> no index.html).
   - Sem módulos ES (import/export): o protótipo abre por duplo clique
     (file://), onde o navegador bloqueia módulos. Tudo fica no objeto App.
   ===================================================================== */

var App = window.App || {};
App.dados = App.dados || {};

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Ícones (SVG em linha, herdam a cor do texto)
     ------------------------------------------------------------------ */
  var ICONES = {
    voltar: '<path d="M15 5l-7 7 7 7" />',
    ingresso: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" /><path d="M14 6v12" stroke-dasharray="2 2" />',
    ajuda: '<circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5" /><path d="M12 17.2v.3" />',
    calendario: '<rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" />',
    relogio: '<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" />',
    local: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" />',
    alerta: '<path d="M12 3.5l9.5 16.5h-19z" /><path d="M12 10v4.5M12 17.3v.2" />',
    erro: '<circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.3v.2" />',
    ok: '<circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16.5 9.5" />',
    busca: '<circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" />',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" />',
    sol: '<circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />',
    offline: '<path d="M4 9.5a12 12 0 0 1 16 0M7 12.8a7.5 7.5 0 0 1 10 0M10 16a3 3 0 0 1 4 0" /><path d="M12 19.3v.2M3.5 3.5l17 17" />',
    pessoa: '<circle cx="12" cy="8" r="3.8" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" />',
    ferramenta: '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16v4h4l5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z" />',
    obras: '<path d="M3 20h18M5 20V9l7-5 7 5v11" /><path d="M9 20v-6h6v6" />'
  };

  App.icone = function (nome, rotulo) {
    var acessivel = rotulo
      ? 'role="img" aria-label="' + App.util.escapar(rotulo) + '"'
      : 'aria-hidden="true" focusable="false"';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" ' + acessivel + '>' + (ICONES[nome] || '') + '</svg>';
  };

  /* ------------------------------------------------------------------
     Utilitários de texto, datas e dinheiro
     ------------------------------------------------------------------ */
  var util = {};

  util.escapar = function (texto) {
    return String(texto == null ? '' : texto)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  function doisDigitos(n) { return (n < 10 ? '0' : '') + n; }

  /** Data no formato AAAA-MM-DD, deslocada N dias a partir de hoje. */
  util.dataRelativa = function (dias) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + dias);
    return d.getFullYear() + '-' + doisDigitos(d.getMonth() + 1) + '-' + doisDigitos(d.getDate());
  };

  util.paraDate = function (iso) {
    var p = String(iso).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12);
  };

  util.ehHoje = function (iso) { return iso === util.dataRelativa(0); };
  util.jaPassou = function (iso) { return iso < util.dataRelativa(0); };

  /** "qui., 26 de nov." */
  util.dataCurta = function (iso) {
    return util.paraDate(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  /** "quinta-feira, 26 de novembro de 2026" */
  util.dataLonga = function (iso) {
    return util.paraDate(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  /** "26/11/2026" */
  util.dataNumerica = function (iso) {
    var p = String(iso).split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  };

  util.horaAgora = function () {
    var d = new Date();
    return doisDigitos(d.getHours()) + ':' + doisDigitos(d.getMinutes());
  };

  util.preco = function (valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  App.util = util;

  /* ------------------------------------------------------------------
     CPF (regra do projeto: a identificação é só pelo CPF)
     ------------------------------------------------------------------ */
  App.cpf = {
    /** Só os dígitos. Aceita CPF com ou sem pontuação. */
    limpar: function (texto) { return String(texto || '').replace(/\D/g, '').slice(0, 11); },

    /** Máscara progressiva 000.000.000-00 */
    formatar: function (texto) {
      var d = App.cpf.limpar(texto);
      if (d.length > 9) return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6, 9) + '-' + d.slice(9);
      if (d.length > 6) return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6);
      if (d.length > 3) return d.slice(0, 3) + '.' + d.slice(3);
      return d;
    },

    /** Confere os dois dígitos verificadores. */
    valido: function (texto) {
      var d = App.cpf.limpar(texto);
      if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
      for (var t = 9; t <= 10; t++) {
        var soma = 0;
        for (var i = 0; i < t; i++) soma += Number(d[i]) * (t + 1 - i);
        var resto = (soma * 10) % 11;
        if (resto === 10) resto = 0;
        if (resto !== Number(d[t])) return false;
      }
      return true;
    }
  };

  /* ------------------------------------------------------------------
     Armazenamento seguro (localStorage pode falhar: modo privado, cota…)
     Use SEMPRE um prefixo do seu caso de uso, ex.: "cu6.cpf", "cu3.carrinho".
     Abrindo por file://, todos os arquivos compartilham o mesmo localStorage.
     ------------------------------------------------------------------ */
  App.armazenamento = {
    ler: function (chave, padrao) {
      try {
        var bruto = window.localStorage.getItem(chave);
        return bruto === null ? padrao : JSON.parse(bruto);
      } catch (e) { return padrao; }
    },
    gravar: function (chave, valor) {
      try { window.localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { return false; }
    },
    remover: function (chave) {
      try { window.localStorage.removeItem(chave); } catch (e) { /* sem armazenamento */ }
    }
  };

  /** Simula uma chamada ao servidor (o protótipo não tem back-end). */
  App.simularRequisicao = function (produzirResultado, atrasoMs) {
    return new Promise(function (resolver, rejeitar) {
      setTimeout(function () {
        try { resolver(produzirResultado()); } catch (erro) { rejeitar(erro); }
      }, atrasoMs == null ? 350 : atrasoMs);
    });
  };

  /* ------------------------------------------------------------------
     Toast (mensagem rápida anunciada por leitores de tela)
     ------------------------------------------------------------------ */
  var temporizadorToast;
  App.toast = function (mensagem) {
    var el = document.getElementById('toast');
    el.textContent = mensagem;
    el.hidden = false;
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(function () { el.hidden = true; }, 4000);
  };

  /* ------------------------------------------------------------------
     Cabeçalho (igual em todas as telas): Voltar, logo, Ajuda, Meus ingressos
     ------------------------------------------------------------------ */
  function montarCabecalho() {
    var cab = document.getElementById('cabecalho');
    cab.className = 'cabecalho';
    cab.innerHTML =
      '<button type="button" class="cabecalho__voltar" id="botao-voltar" aria-label="Voltar">' + App.icone('voltar') + '</button>' +
      '<a class="cabecalho__logo" href="#lista" aria-label="EntraAí — página inicial">' +
        '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="7" width="28" height="18" rx="4" fill="#5b21b6"/>' +
        '<circle cx="2" cy="16" r="3.5" fill="var(--cor-superficie)"/><circle cx="30" cy="16" r="3.5" fill="var(--cor-superficie)"/>' +
        '<path d="M12 12l8 4-8 4z" fill="#fff"/></svg>' +
        '<span>Entra<b>Aí</b></span></a>' +
      '<a class="cabecalho__link" href="#ajuda">Ajuda</a>' +
      '<a class="cabecalho__link cabecalho__link--ingressos" href="#meus-ingressos">' + App.icone('ingresso') + 'Meus ingressos</a>';

    document.getElementById('botao-voltar').addEventListener('click', function () {
      if (this.getAttribute('aria-disabled') === 'true') return;
      App.voltar();
    });
  }

  /* ------------------------------------------------------------------
     Roteador por hash
     ------------------------------------------------------------------ */
  var rotas = {};           // padrão -> { partes, render, opcoes }
  var rotaAtual = null;
  var limparTelaAtual = null;
  var pilha = [];           // histórico interno para o botão Voltar
  var substituindo = false;

  App.rota = function (padrao, render, opcoes) {
    rotas[padrao] = { padrao: padrao, partes: padrao.split('/'), render: render, opcoes: opcoes || {} };
  };

  /** Navega para uma rota. App.ir('evento/3') ou App.ir('meus-ingressos/lista', { substituir: true }) */
  App.ir = function (destino, opcoes) {
    var hash = '#' + String(destino).replace(/^#/, '');
    if (opcoes && opcoes.substituir) {
      substituindo = true;
      location.replace(hash);
    } else {
      location.hash = hash;
    }
  };

  App.voltar = function () {
    if (pilha.length > 1) {
      history.back();
    } else {
      App.ir((rotaAtual && rotaAtual.opcoes.voltarPara) || 'lista', { substituir: true });
    }
  };

  /** Hash atual sem "#", com "lista" como tela inicial. */
  function caminhoAtual() {
    var h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    return h || 'lista';
  }

  function encontrarRota(caminho) {
    var partes = caminho.split('/');
    for (var padrao in rotas) {
      var r = rotas[padrao];
      if (r.partes.length !== partes.length) continue;
      var params = {};
      var casou = r.partes.every(function (p, i) {
        if (p.charAt(0) === ':') { params[p.slice(1)] = partes[i]; return true; }
        return p === partes[i];
      });
      if (casou) return { rota: r, params: params };
    }
    return null;
  }

  function atualizarPilha(caminho) {
    if (substituindo && pilha.length) {
      pilha[pilha.length - 1] = caminho;
    } else if (pilha.length > 1 && pilha[pilha.length - 2] === caminho) {
      pilha.pop();                                   // voltou
    } else if (pilha[pilha.length - 1] !== caminho) {
      pilha.push(caminho);
    }
    substituindo = false;
  }

  function renderizar() {
    var caminho = caminhoAtual();
    atualizarPilha(caminho);

    if (typeof limparTelaAtual === 'function') {
      try { limparTelaAtual(); } catch (e) { /* ignora */ }
    }
    limparTelaAtual = null;

    var achado = encontrarRota(caminho) || encontrarRota('nao-encontrada');
    rotaAtual = achado.rota;

    var conteudo = document.getElementById('conteudo');
    conteudo.innerHTML = '';
    var tela = document.createElement('section');
    tela.className = 'tela';
    tela.setAttribute('tabindex', '-1');
    tela.setAttribute('data-rota', rotaAtual.padrao);
    conteudo.appendChild(tela);

    document.title = (rotaAtual.opcoes.titulo ? rotaAtual.opcoes.titulo + ' — ' : '') + 'EntraAí';

    var voltar = document.getElementById('botao-voltar');
    voltar.setAttribute('aria-disabled', caminho === 'lista' && pilha.length <= 1 ? 'true' : 'false');

    window.scrollTo(0, 0);
    limparTelaAtual = rotaAtual.render(achado.params, tela) || null;

    // Leva o foco ao título da tela (leitores de tela anunciam a mudança).
    var titulo = tela.querySelector('h1');
    if (titulo) { titulo.setAttribute('tabindex', '-1'); titulo.style.outline = 'none'; titulo.focus({ preventScroll: true }); }
    else tela.focus({ preventScroll: true });
  }

  App.renderizarNovamente = renderizar;

  App.iniciar = function () {
    montarCabecalho();
    window.addEventListener('hashchange', renderizar);
    renderizar();
  };

  document.addEventListener('DOMContentLoaded', App.iniciar);
})();
