/* CU6: exportação local. pdf-lib 1.17.1 (MIT), sem rede, build ou impressão. */
(function () {
  'use strict';

  function qr(ingresso) {
    var codigo = qrcode(0, 'M');
    codigo.addData('ENTRAAI|' + ingresso.codigo + '|EV' + ingresso.eventoId + '|' + ingresso.data);
    codigo.make();
    return codigo;
  }

  function situacao(i) {
    if (i.situacao === 'cancelado') return 'Cancelado';
    if (i.situacao === 'utilizado') return 'Utilizado' + (i.utilizadoAs ? ' às ' + i.utilizadoAs : '');
    if (i.situacao !== 'valido') return 'Indisponível';
    return App.util.jaPassou(i.data) ? 'Não utilizado - evento encerrado' : 'Válido';
  }

  async function gerar(i) {
    var P = window.PDFLib;
    if (!P) throw new Error('Biblioteca de PDF indisponível');
    var doc = await P.PDFDocument.create();
    var normal = await doc.embedFont(P.StandardFonts.Helvetica);
    var negrito = await doc.embedFont(P.StandardFonts.HelveticaBold);
    var roxo = P.rgb(.357, .129, .714), preto = P.rgb(.12, .12, .16);
    var suave = P.rgb(.32, .32, .37), branco = P.rgb(1, 1, 1);
    var largura = 499.28, pagina, y;
    var status = situacao(i), valido = status === 'Válido';
    var evento = i.evento || App.dados.buscarEvento(i.eventoId) || {};
    doc.setTitle('Ingresso ' + i.codigo + ' - ' + status);
    doc.setAuthor('EntraAí - Protótipo acadêmico UFOP');
    doc.setSubject('Situação no momento da exportação: ' + status);
    doc.setCreationDate(new Date());

    function novaPagina() {
      pagina = doc.addPage(P.PageSizes.A4);
      y = 787;
      pagina.drawText('EntraAí | Ingresso', { x: 48, y: y, font: negrito, size: 19, color: roxo });
      y -= 32;
    }
    function reservar(altura) { if (y - altura < 48) novaPagina(); }

    // Helvetica cobre português. Para outros alfabetos/emoji, preserva a linha
    // visualmente em PNG local, sem substituir caracteres ou buscar fontes.
    function medir(texto, fonte, tamanho) {
      try { return fonte.widthOfTextAtSize(texto, tamanho); }
      catch (e) {
        var ctx = document.createElement('canvas').getContext('2d');
        ctx.font = (fonte === negrito ? 'bold ' : '') + tamanho + 'px Arial, sans-serif';
        return ctx.measureText(texto).width;
      }
    }
    async function linha(texto, fonte, tamanho, cor) {
      reservar(tamanho * 1.45);
      try { fonte.encodeText(texto); }
      catch (e) {
        var canvas = document.createElement('canvas');
        canvas.width = Math.ceil(medir(texto, fonte, tamanho) * 3 + 12);
        canvas.height = Math.ceil(tamanho * 1.6 * 3);
        var ctx = canvas.getContext('2d');
        ctx.scale(3, 3);
        ctx.font = (fonte === negrito ? 'bold ' : '') + tamanho + 'px Arial, sans-serif';
        ctx.fillStyle = '#202029';
        ctx.fillText(texto, 0, tamanho * 1.15);
        var imagem = await doc.embedPng(canvas.toDataURL('image/png'));
        pagina.drawImage(imagem, { x: 48, y: y - tamanho * .45, width: canvas.width / 3, height: canvas.height / 3 });
        y -= tamanho * 1.45;
        return;
      }
      pagina.drawText(texto, { x: 48, y: y, font: fonte, size: tamanho, color: cor });
      y -= tamanho * 1.45;
    }
    async function texto(valor, fonte, tamanho, cor) {
      var atual = '';
      // Quebra inclusive palavras longas; não corta nomes, locais ou endereços.
      var palavras = String(valor == null ? '' : valor).replace(/\s+/g, ' ').trim().split(' ');
      for (var p = 0; p < palavras.length; p++) {
        var palavra = palavras[p];
        if (atual && medir(atual + ' ' + palavra, fonte, tamanho) > largura) {
          await linha(atual, fonte, tamanho, cor); atual = '';
        }
        for (var letra of Array.from(palavra)) {
          if (atual && medir(atual + letra, fonte, tamanho) > largura) {
            await linha(atual, fonte, tamanho, cor); atual = '';
          }
          atual += letra;
        }
        atual += ' ';
      }
      if (atual.trim()) await linha(atual.trim(), fonte, tamanho, cor);
    }
    async function campo(rotulo, valor) {
      reservar(38);
      await texto(rotulo, negrito, 9, suave);
      await texto(valor, normal, 12, preto);
      y -= 7;
    }

    novaPagina();
    await texto(evento.nome || 'Evento', negrito, 21, preto);
    y -= 8;
    reservar(48);
    pagina.drawRectangle({ x: 48, y: y - 27, width: largura, height: 36, color: valido ? P.rgb(.91, .96, .92) : P.rgb(.99, .92, .92) });
    pagina.drawText('Situação: ' + status, { x: 60, y: y - 14, font: negrito, size: 13, color: preto });
    y -= 50;
    if (valido) {
      var codigo = qr(i), n = codigo.getModuleCount(), lado = 190, modulo = lado / (n + 8);
      reservar(lado + 48);
      var x = (P.PageSizes.A4[0] - lado) / 2, base = y - lado;
      pagina.drawRectangle({ x: x, y: base, width: lado, height: lado, color: branco });
      for (var l = 0; l < n; l++) for (var c = 0; c < n; c++) {
        if (codigo.isDark(l, c)) pagina.drawRectangle({
          x: x + (c + 4) * modulo, y: base + (n + 3 - l) * modulo,
          width: modulo, height: modulo, color: P.rgb(0, 0, 0)
        });
      }
      y = base - 22;
      await texto('Apresente este QR Code na portaria.', normal, 11, preto);
    } else {
      await texto('NÃO PERMITE ENTRADA', negrito, 20, preto);
      await texto('Este documento registra a situação do ingresso. QR Code de entrada indisponível.', normal, 11, suave);
    }
    y -= 7;
    await campo('Código do ingresso', i.codigo);
    await campo('Data e horário', App.util.dataLonga(i.data) + ' às ' + i.horario);
    await campo('Local', (evento.local || 'Não informado') + (evento.endereco ? ' - ' + evento.endereco : ''));
    await campo('Titular', i.titular);
    reservar(155); // Mantém identificação final, pedido e rodapé juntos.
    var cpf = App.cpf.limpar(i.cpf);
    await campo('CPF / Tipo / Valor', cpf.slice(0, 3) + '.***.***-' + cpf.slice(9) + ' | ' +
      (i.tipo === 'meia' ? 'Meia-entrada' : 'Inteira') + ' | ' + App.util.preco(i.valor));
    await campo('Pedido', i.pedido);
    y -= 3;
    reservar(66);
    await texto('Gerado em ' + new Date().toLocaleString('pt-BR') + '. Situação registrada neste aparelho no momento da exportação. Consulte o ingresso para atualizações.', normal, 9, suave);
    await texto('Protótipo acadêmico UFOP. Dados fictícios; não é ingresso comercial. Pagamento e portaria simulados.', normal, 9, suave);
    return { bytes: await doc.save(), situacao: status };
  }

  function atual(i) { return App.compras ? App.compras.ingressoAtual(i) : i; }
  function assinatura(i) { return [situacao(i), i.codigo, i.data, i.utilizadoAs].join('|'); }
  async function baixar(ingresso, podeBaixar) {
    // Revalida também depois da geração assíncrona: uso/cancelamento simultâneo
    // não deve produzir um novo PDF com a situação antiga.
    for (var tentativa = 0; tentativa < 3; tentativa++) {
      var i = atual(ingresso), antes = assinatura(i), resultado = await gerar(i);
      if (podeBaixar && !podeBaixar()) return null;
      if (antes !== assinatura(atual(ingresso))) continue;
      var nome = 'ingresso-' + String(i.codigo).replace(/[^a-zA-Z0-9_-]/g, '') + '.pdf';
      var endereco = URL.createObjectURL(new Blob([resultado.bytes], { type: 'application/pdf' }));
      var link = document.createElement('a');
      link.href = endereco; link.download = nome;
      document.body.appendChild(link);
      try { link.click(); } finally {
        link.remove();
        window.setTimeout(function () { URL.revokeObjectURL(endereco); }, 30000);
      }
      return { nome: nome, situacao: resultado.situacao };
    }
    throw new Error('A situação mudou durante a geração');
  }
  App.pdfIngresso = { qr: qr, gerar: gerar, baixar: baixar };
})();
