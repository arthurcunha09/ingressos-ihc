/* CU1: complementa a lista com todos os critérios previstos no TP1.
   Mantém o arquivo original do CU2 e reutiliza seus estilos de cards. */
(function () {
  'use strict';
  var C = App.compras, F = App.fluxo, esc = App.util.escapar;
  var filtros = { nome: '', categoria: '', local: '', data: '' };
  function normalizar(v) { return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  function card(e) {
    var precos = C.tipos.filter(function (t) { return e.ingressos[t].disponivel > 0; }).map(function (t) { return e.ingressos[t].preco; });
    return '<li><a class="card-evento" href="#evento/' + e.id + '"><img class="card-evento__img" src="' + esc(e.imagem) + '" alt="" width="400" height="200"><div class="card-evento__corpo">' +
      '<div class="card-evento__selos"><span class="selo">' + esc(e.categoria) + '</span>' + (App.util.ehHoje(e.data) ? '<span class="selo selo--hoje">HOJE</span>' : '') + '</div>' +
      '<h2 class="card-evento__nome">' + esc(e.nome) + '</h2><p class="info-linha">' + App.icone('calendario') + '<span>' + esc(App.util.dataCurta(e.data)) + ' · ' + esc(e.horario) + '</span></p>' +
      '<p class="info-linha">' + App.icone('local') + '<span>' + esc(e.local) + '</span></p>' +
      (precos.length ? '<p class="card-evento__preco">a partir de <strong>' + App.util.preco(Math.min.apply(null, precos)) + '</strong> · Disponível</p>' : '<p class="card-evento__preco card-evento__preco--esgotado">Esgotado</p>') + '</div></a></li>';
  }
  App.rota('lista', function (params, tela) {
    C.atualizar();
    var categorias = Array.from(new Set(App.dados.eventos.map(function (e) { return e.categoria; })));
    tela.innerHTML = '<h1 class="titulo-tela">Eventos</h1><form role="search" id="cu1-busca" novalidate><div class="busca"><label for="campo-busca" class="sr-only">Buscar evento pelo nome</label>' + App.icone('busca') +
      '<input id="campo-busca" type="search" placeholder="Buscar evento pelo nome" autocomplete="off"></div>' +
      '<details class="cu1-filtros"' + (filtros.categoria || filtros.local || filtros.data ? ' open' : '') + '><summary>Filtrar por categoria, local e data</summary>' +
      '<div class="campo"><label for="cu1-categoria">Categoria</label><select id="cu1-categoria"><option value="">Todas</option>' + categorias.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></div>' +
      F.campo('cu1-local', 'Local ou cidade', filtros.local, 'placeholder="Ex.: Ouro Preto"') +
      '<div class="campo"><label for="cu1-data">Data do evento</label><input id="cu1-data" type="date" aria-describedby="cu1-data-erro"><p id="cu1-data-erro" class="campo__erro" aria-live="polite"></p></div>' +
      '<div class="grupo-botoes"><button class="botao" type="submit">Buscar eventos</button><button class="botao botao--secundario" type="button" id="cu1-limpar">Limpar filtros</button></div></details></form>' +
      '<nav class="cu4-links" aria-label="Suas compras"><a href="#compras">Minhas compras e cancelamentos</a></nav>' +
      '<div id="cu1-resultado"><p id="contagem" class="contagem" aria-live="polite"></p><ul id="lista-eventos" class="lista-eventos"></ul></div>' +
      F.ferramentas('<button class="botao botao--secundario" id="cu1-falha">Simular falha na busca</button>');
    var nome = tela.querySelector('#campo-busca'), categoria = tela.querySelector('#cu1-categoria'), local = tela.querySelector('#cu1-local'), data = tela.querySelector('#cu1-data');
    nome.value = filtros.nome; categoria.value = filtros.categoria; data.value = filtros.data;
    function atualizar() {
      filtros = { nome: nome.value, categoria: categoria.value, local: local.value, data: data.value };
      if (data.validity.badInput || (data.value && !/^\d{4}-\d{2}-\d{2}$/.test(data.value))) {
        data.setAttribute('aria-invalid', 'true'); tela.querySelector('#cu1-data-erro').textContent = 'Informe uma data válida.'; data.focus(); return;
      }
      data.setAttribute('aria-invalid', 'false'); tela.querySelector('#cu1-data-erro').textContent = '';
      C.atualizar();
      var eventos = App.dados.eventos.filter(function (e) {
        return !App.util.jaPassou(e.data) && normalizar(e.nome).includes(normalizar(filtros.nome)) &&
          (!filtros.categoria || e.categoria === filtros.categoria) && normalizar(e.local + ' ' + e.endereco).includes(normalizar(filtros.local)) && (!filtros.data || e.data === filtros.data);
      }).sort(function (a, b) { return (a.data + a.horario).localeCompare(b.data + b.horario); });
      tela.querySelector('#cu1-resultado').innerHTML = '<p class="contagem" id="contagem" role="status">' + eventos.length + (eventos.length === 1 ? ' evento encontrado' : ' eventos encontrados') + '</p>' +
        '<ul class="lista-eventos" id="lista-eventos">' + (eventos.length ? eventos.map(card).join('') : '<li class="estado-vazio"><h2>Nenhum evento encontrado</h2><p>Ajuste os filtros ou limpe a busca. Os critérios continuam preenchidos.</p><button class="botao botao--secundario" id="cu1-limpar-vazio">Limpar busca</button></li>') + '</ul>';
      var b = tela.querySelector('#cu1-limpar-vazio'); if (b) b.onclick = limpar;
    }
    function limpar() { nome.value = ''; categoria.value = ''; local.value = ''; data.value = ''; atualizar(); }
    nome.oninput = atualizar;
    tela.querySelector('form').onsubmit = function (ev) { ev.preventDefault(); atualizar(); };
    tela.querySelector('#cu1-limpar').onclick = limpar;
    tela.querySelector('#cu1-falha').onclick = function () {
      tela.querySelector('#cu1-resultado').innerHTML = F.aviso('Não foi possível carregar os eventos. Seus filtros foram mantidos.', 'erro') + '<button class="botao" id="cu1-tentar">Tentar novamente</button>';
      tela.querySelector('#cu1-tentar').onclick = atualizar;
    };
    atualizar();
  }, { titulo: 'Eventos' });
})();
