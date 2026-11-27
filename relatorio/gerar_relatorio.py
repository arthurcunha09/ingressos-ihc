"""Reconstrói o TP2 no padrão tipográfico do PDF original.

Uso: python relatorio/gerar_relatorio.py
Depois: tectonic --outdir output/pdf relatorio/TP2_IHC.tex
Por fim: python relatorio/gerar_relatorio.py --finalizar

Dependências: pypdf, reportlab e Pillow. Não altera o PDF original.
"""
from pathlib import Path
from itertools import groupby
import argparse
import json
import re
import string
from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from xml.sax.saxutils import escape as html_escape

ROOT = Path(__file__).resolve().parents[1]
REL = ROOT / 'relatorio'
ASSETS = REL / 'assets'
OUT = ROOT / 'output/pdf'
ORIGINAL = Path('C:/Users/arthu/Downloads/TP2_IHC.pdf')
RESP = {
    1: 'Charlie Magri Ferreira Brasil', 2: 'Luan Ferreira Machado',
    3: 'Pedro Augusto Martins Pereira', 4: 'Arthur Pinheiro Brandão Silva',
    5: 'William Andrade Nunes', 6: 'Arthur Cunha de Paula',
    7: 'João Miguel Barros de Lacerda',
}
CASOS = {1: 'Consultar eventos', 2: 'Visualizar detalhes do evento',
         3: 'Selecionar ingressos', 4: 'Realizar compra',
         5: 'Processar pagamento', 6: 'Emitir e consultar ingresso', 7: 'Cancelar compra'}

def tex(s):
    s = str(s).replace('\u0019', 'ver ').replace('−', '-').replace('–', '-').replace('—', '-')
    return ''.join({'&': r'\&', '%': r'\%', '$': r'\$', '#': r'\#', '_': r'\_',
                    '{': r'\{', '}': r'\}', '~': r'\textasciitilde{}',
                    '^': r'\textasciicircum{}', '\\': r'\textbackslash{}',
                    '≤': r'$\leq$', '≥': r'$\geq$', '→': r'$\rightarrow$',
                    '×': r'$\times$', '“': '``', '”': "''", '‘': '`', '’': "'"}.get(c, c) for c in s)

def para(s):
    return tex(s) + '\n\n'

def subcu(n):
    return r'\Needspace{9\baselineskip}' + '\n' + r'\subsection{' + tex(CASOS[n]) + ' (Caso de Uso ' + str(n) + ')}\n' + r'\responsavel{' + RESP[n] + '}\n'

def req(codigo, tipo, cu, descricao, razao, fonte, criterio, apoio, historico):
    valores = [('Requisito \u0023', codigo + ' - ' + tipo), ('Caso de uso \u0023', cu),
               ('Descrição', descricao), ('Razão', razao), ('Fonte', fonte),
               ('Critério de satisfação', criterio), ('Materiais de apoio', apoio), ('Histórico', historico)]
    rows = '\n'.join(tex(k) + ' & ' + (r'\textbf{' + tex(v) + '}' if i == 0 else tex(v)) + r' \\ \hline' for i, (k, v) in enumerate(valores))
    return (r'\par\noindent\begin{minipage}{\linewidth}\small' + '\n' +
            r'\begin{tabularx}{\linewidth}{|>{\bfseries\raggedright\arraybackslash}p{4.2cm}|>{\raggedright\arraybackslash}X|}\hline' + '\n' +
            rows + '\n' + r'\end{tabularx}\end{minipage}\par\vspace{12pt}' + '\n\n')

def requisitos_originais():
    leitor = PdfReader(ORIGINAL)
    texto = '\n'.join(p.extract_text() or '' for p in leitor.pages[6:13])
    texto = re.sub(r'\n\d+\n', '\n', texto)
    grupos = {}
    campos = ['Caso de uso #', 'Descrição', 'Razão', 'Fonte', 'Critério de satisfação', 'Materiais de apoio', 'Histórico']
    partes = re.split(r'Requisito # ', texto)[1:]
    for trecho in partes:
        cabecalho, conteudo = trecho.split('\n', 1)
        codigo, tipo = re.split(r' [–-] ', cabecalho, maxsplit=1)
        valores = []
        for i, campo in enumerate(campos):
            inicio = conteudo.index(campo) + len(campo)
            if i + 1 < len(campos):
                fim = conteudo.index(campos[i + 1], inicio)
                v = conteudo[inicio:fim].strip()
            else:
                v = conteudo[inicio:].strip().split('\n')[0]
            v = re.sub(r'([a-záéíóúãõâêôç])-\n([a-záéíóúãõâêôç])', r'\1\2', v, flags=re.I)
            v = re.sub(r'\s+', ' ', v).replace('V oltar', 'Voltar')
            valores.append(v)
        grupos[codigo] = req(codigo, tipo, *valores)
    assert len(grupos) == 13, grupos.keys()
    return grupos

NOVOS = {
  1: [
    ('R1.1', 'Funcional', 'Permitir pesquisar eventos combinando nome, categoria, local ou cidade e data. Apresentar nome, data, horário, local, menor preço disponível e disponibilidade de cada resultado.',
     'O comprador busca eventos por interesse, localização e tempo disponível, como no cenário do TP1.',
     'Caso de Uso 1, passos 2 a 6; cenário de busca pelo celular',
     'Os quatro critérios podem ser combinados. Cada evento retornado satisfaz todos os critérios preenchidos; os filtros vazios não restringem a busca.', 'HTA do Caso de Uso 1; DSS de consulta'),
    ('R1.2', 'Usabilidade (recuperação de erro)', 'Manter os critérios preenchidos quando não houver resultados ou ocorrer falha, com alternativas para limpar, ajustar e tentar novamente.',
     'O usuário não deve repetir toda a digitação para corrigir uma busca.',
     'Fluxos alternativos 5a a 8a do Caso de Uso 1',
     'Busca sem resultados mostra mensagem específica e botão para limpar. Uma falha mostra Tentar novamente, e os critérios são preservados.', 'HTA do Caso de Uso 1, plano 3'),
  ],
  4: [
    ('R4.1', 'Funcional', 'Apresentar a seleção e o total; solicitar nome e CPF do comprador e permitir corrigir a seleção, a identificação e o pagamento antes de confirmar.',
     'Um erro de evento, quantidade ou CPF pode impedir o uso dos ingressos e deve ser percebido antes do pagamento.',
     'Caso de Uso 4, passos 2 a 7 e alternativa 4a',
     'A revisão mostra evento, data, horário, tipos, quantidades, total, comprador e forma de pagamento. Cada etapa tem caminho de edição. Nome vazio ou CPF inválido gera mensagem ao lado do campo, conforme RG04.', 'HTA do Caso de Uso 4, tarefas 1, 2 e 4'),
    ('R4.2', 'Dados', 'Revalidar a reserva e a identificação antes de registrar o pedido e solicitar o pagamento. Manter o mesmo pedido ao repetir uma tentativa recusada durante a validade da reserva.',
     'Evitar cobrança sobre uma reserva expirada e conservar a referência usada para acompanhar a compra.',
     'Caso de Uso 4, passo 8, alternativas 8b e 9a',
     'Reserva vencida antes do envio não cria cobrança. Pedido registrado conserva seu número após recarga. Se houver recusa e reserva válida, trocar o método cria outra tentativa no mesmo pedido.', 'Modelo de domínio; DSS do Caso de Uso 4'),
    ('R4.3', 'Usabilidade (visibilidade e prevenção de erro)', 'Exibir o total completo antes da autorização, manter a situação do pedido visível e impedir nova cobrança enquanto uma tentativa estiver pendente.',
     'A ausência de resposta não deve levar o comprador a pagar novamente por engano.',
     'Cenário do Caso de Uso 4; alternativa 9b; heurísticas H11 e H13',
     'O total inclui taxas explícitas, iguais a R$ 0,00 no protótipo. Após confirmar, a tela diferencia pendente, pago, recusado e expirado. Repetir confirmação ou recarregar não duplica pedido, cobrança pendente ou ingressos.', 'HTA do Caso de Uso 4, plano 5; contrato com CU5'),
  ],
  5: [
    ('R5.1', 'Funcional', 'Processar de forma simulada pagamentos por PIX ou cartão, apresentando aprovação, recusa, pendência e falha de comunicação. Exibir feedback visual contínuo e bloquear novas submissões do mesmo pedido durante o processamento. Somente a aprovação libera ingressos.',
     'O comprador precisa distinguir um pedido pago de uma tentativa ainda não confirmada.',
     'Caso de Uso 5, passos 1 a 10 e alternativas 3a e 3b',
     'Cartão fictício pode produzir aprovação, recusa ou verificação pendente. PIX permanece pendente até confirmação simulada ou expiração. Uma tentativa sem aprovação não emite ingresso. Ao confirmar, o botão é desabilitado durante o envio, com mensagem de processamento.', 'DSS e HTA do Caso de Uso 5; contribuição de William, 26/11/2026'),
    ('R5.2', 'Dados', 'Associar as tentativas ao pedido e tornar a confirmação e a emissão repetíveis sem duplicar seus efeitos. Não persistir número, validade ou código de segurança do cartão.',
     'Reconsultas e respostas repetidas não podem multiplicar ingressos nem o consumo de estoque; dados financeiros não são necessários ao histórico do protótipo.',
     'Modelo de domínio: Pedido e Pagamento; CU4, alternativa 9b',
     'Aprovar duas vezes o mesmo pedido emite somente os ingressos correspondentes às quantidades selecionadas. Recarga mantém a situação. O armazenamento não contém número, validade nem CVV do cartão. Meta de William, ainda não aferida: ingressos válidos na consulta por CPF em até 3 segundos após a confirmação, em todas as aprovações.', 'Modelo de domínio; integração entre CU4, CU5 e CU6; contribuição de William, 26/11/2026'),
    ('R5.3', 'Usabilidade (recuperação de erro)', 'Explicar recusas, incertezas e expiração do PIX, preservando caminhos seguros para acompanhar ou tentar outro método.',
     'Timeout não comprova recusa. O usuário deve saber quando aguardar e quando pode repetir uma tentativa.',
     'Fluxos alternativos 3a, 3b e 4a do Caso de Uso 5',
     'Recusa com reserva válida oferece outro método no mesmo pedido. Timeout mantém o pedido em verificação e bloqueia nova cobrança. PIX exibe prazo; ao expirar, libera a reserva e não emite ingressos.', 'HTAs dos Casos de Uso 4 e 5; H9, H12 e H13; contribuição de William, consolidada com a integração'),
  ],
  7: [
    ('R7.1', 'Funcional', 'Consultar pedidos pelo CPF e apresentar situação, evento, ingressos, valor e elegibilidade para cancelamento, com explicação de eventuais impedimentos.',
     'O comprador precisa localizar a compra correta antes de desfazê-la.',
     'Caso de Uso 7, passos 1 a 4 e alternativas 2a e 3a',
     'CPF inválido recebe erro junto ao campo. CPF válido lista seus pedidos ou informa ausência de compras. Pedido inelegível informa o motivo e não oferece confirmação de cancelamento.', 'HTA do Caso de Uso 7, tarefas 1 e 2; RG04'),
    ('R7.2', 'Usabilidade (controle e prevenção de erro)', 'Solicitar motivo e revisar os ingressos invalidados, valor e forma de devolução antes da confirmação definitiva; permitir manter a compra.',
     'O cancelamento afeta todos os ingressos do pedido e exige decisão informada.',
     'Caso de Uso 7, passos 5 a 7 e alternativa 7a',
     'A revisão identifica o pedido inteiro, o motivo, o valor integral e a mesma forma de pagamento. Manter minha compra retorna ao pedido sem cancelar nem solicitar reembolso.', 'HTA do Caso de Uso 7, tarefas 3 e 4; H3 e H15'),
    ('R7.3', 'Dados', 'Revalidar a elegibilidade ao confirmar; invalidar ingressos, atualizar o pedido e registrar um protocolo único de reembolso solicitado.',
     'O ingresso pode ser utilizado entre a revisão e a confirmação. Uma repetição da solicitação não pode devolver estoque nem solicitar estorno outra vez.',
     'Caso de Uso 7, passos 8 a 10 e alternativa 8b',
     'Ingresso usado após a revisão bloqueia o cancelamento. Repetir um cancelamento concluído retorna o mesmo protocolo e não devolve estoque novamente. Compra gratuita é cancelada sem acionar reembolso. O cancelamento local prevalece sobre cópias offline conhecidas.', 'DSS do Caso de Uso 7; modelo de domínio; integração com CU6'),
  ],
}

SCENARIOS = {
1: (
'Charlie procura um show para o fim de semana pelo celular. Digita uma palavra do nome, escolhe a categoria, informa o local e seleciona a data. A busca combina os critérios e apresenta somente os eventos correspondentes, com horário, local, menor preço disponível e indicação de disponibilidade (R1.1). Ao abrir um evento e voltar, os critérios continuam preenchidos. Se a busca estiver restritiva demais, ele limpa os filtros em um toque e examina outras opções (R1.2).',
'Charlie encontra uma busca que só aceita o nome, embora ele saiba apenas o local e a data (R1.1). Depois de preencher os critérios, não recebe resultado nem explicação. Ao tentar novamente, os campos são apagados, e ele precisa redigitar tudo (R1.2). Uma falha aparece como Erro, sem saída. O design proposto evita esses problemas mantendo os critérios e oferecendo limpeza ou nova tentativa.'),
2: (
'João procura um passeio para a família no fim de semana. Pelo celular, abre a lista de eventos e escolhe um parque temático. Em poucos segundos, a página mostra descrição, atrações, data, horário e endereço, em seções bem identificadas. Na seção de ingressos, inteira e meia aparecem com preço e quantidade lado a lado, e ele vê que cabem no orçamento. Se quiser comparar com outro evento, volta à lista com um toque.',
'João seleciona o parque, mas a página demora e mostra apenas Erro, sem dizer o que fazer (R2.3). Na segunda tentativa, os detalhes abrem incompletos, e os preços de inteira e meia aparecem misturados, sem a quantidade de cada tipo (R2.1). A página diz que há ingressos, mas, ao atualizar, mostra tudo esgotado (R2.2). Sem encontrar como voltar à lista, ele desiste da plataforma (R2.3).'),
3: (
'Pedro vai ao show da banda no sábado com a irmã e duas amigas, e uma delas é estudante. Na página do show, ele vê inteira e meia lado a lado, cada uma com seu preço, e a regra da meia logo abaixo. Ele toca três vezes no botão de adicionar inteira e uma vez no de meia, e o total muda na hora. Ao confirmar, o sistema confere a disponibilidade e mostra o resumo: 3 inteiras, 1 meia, o valor total e a reserva de 10 minutos, com o contador correndo. Pedro segue para o pagamento sabendo quanto tempo tem.',
'Pedro está no ônibus, segurando o celular com uma mão, e erra os botões de quantidade, que são pequenos (RG02). A tela só mostra o subtotal de um tipo por vez, sem o total, e não diz o que a amiga precisa apresentar para usar a meia (R3.1). Ao confirmar 3 inteiras, recebe só Quantidade indisponível, sem saber quantas restam, e a seleção é apagada (R3.2). Ele refaz com 2 inteiras, mas o resumo não diz por quanto tempo a reserva vale. Pedro sai para perguntar à irmã e, quando volta, a reserva expirou sem aviso (R3.3).'),
4: (
'Marina seleciona dois ingressos para um espetáculo com uma amiga. Confere o evento, a data, as quantidades e o total com taxas explícitas, informa nome e CPF e escolhe a forma de pagamento. Na revisão, percebe um dado incorreto e volta à identificação para corrigi-lo sem perder a reserva (R4.1). Confirma uma única vez e acompanha a situação do pedido. Após a aprovação simulada, guarda o número do pedido e abre os ingressos vinculados ao CPF (R4.2 e R4.3).',
'Marina digita o CPF errado e recebe uma mensagem genérica, sem indicação do campo (RG04). Enquanto tenta corrigir, a reserva expira, mas o sistema ainda permite enviar a cobrança (R4.2). Em outra tentativa, a tela fica sem resposta e ela confirma novamente, gerando dúvida sobre pagamento duplicado (R4.3). O fluxo proposto revalida a reserva, não cobra quando ela já venceu e acompanha o mesmo pedido enquanto a resposta é pendente.'),
5: (
'Após confirmar seus dados e escolher cartão de crédito, William confere o valor total e o tempo restante da reserva. Ao autorizar a compra, o botão é bloqueado e a interface informa o processamento em andamento (R5.1). Após a aprovação simulada, o pedido passa a pago, e a confirmação informa que os ingressos estão vinculados ao CPF, com acesso direto para visualizá-los (R5.2). Se usar PIX, acompanha o mesmo pedido pendente até confirmação simulada ou expiração. Uma recusa definitiva permite trocar o método no mesmo pedido enquanto a reserva ainda vale (R5.3).',
'William compra ingressos pelo celular na fila do evento quando a conexão oscila. Sem indicação de carregamento, toca três vezes em pagar e recebe cobranças duplicadas (R5.1). Em outra tentativa, o cartão é recusado, mas a tela mostra apenas Erro 502, cancela a reserva e exige refazer a seleção (R5.3). Mesmo após a aprovação, os ingressos demoram minutos para aparecer no CPF, impedindo a entrada imediata (R5.2). O design proposto bloqueia submissões repetidas, explica recusas e preserva a reserva válida. Uma falha de comunicação permanece em verificação, sem permitir nova cobrança; o PIX só libera ingressos após aprovação.'),
6: (
'Arthur vai a um festival em Belo Horizonte. Na véspera, abre Meus ingressos para conferir, e o ingresso fica salvo no celular. Na portaria, quase ninguém consegue usar a internet, mas o ingresso abre na hora, com o festival marcado como Hoje. O QR Code aparece grande, em preto sobre branco, e o leitor reconhece o código na primeira tentativa e a catraca confirma a entrada. Mais tarde, quando o celular volta a ter sinal, o ingresso aparece como Utilizado às 20h07.',
'Arthur chega à portaria às 21h, com a rede congestionada. O ingresso não abre, porque não ficou salvo no celular (R6.3). Ele digita o CPF com pontos e recebe só Dados inválidos (RG04). A lista mistura eventos antigos, e ele precisa rolar até achar o de hoje (R6.1). O QR Code é pequeno, e o leitor falha três vezes (R6.3). Quando finalmente lê, a catraca acusa Ingresso já utilizado: alguém tinha usado uma foto do código antes dele (R6.2).'),
7: (
'Lucas não poderá comparecer ao espetáculo. Abre Minhas compras, informa o CPF e encontra o pedido com indicação de elegibilidade. Lê as regras, informa o motivo e confere os ingressos que serão invalidados, o valor integral e a forma de devolução (R7.1 e R7.2). Depois de confirmar, recebe o protocolo, vê o pedido cancelado e o reembolso simulado solicitado. Os ingressos deixam de ser válidos também na cópia conhecida neste aparelho (R7.3).',
'Lucas encontra um botão Cancelar sem regras ou resumo e o aciona por engano (R7.2). Em outro pedido, um acompanhante utiliza o ingresso enquanto Lucas revisa a solicitação; se não houver revalidação, o sistema cancela uma compra já utilizada (R7.3). O design permite desistir antes da confirmação, revalida o uso e o prazo e informa o impedimento, mantendo a compra ativa quando o cancelamento não é permitido.'),
}

LABELS = {
'cu1-1-filtros': 'Filtros e resultado', 'cu1-2-vazio': 'Busca sem resultados', 'cu1-3-falha': 'Falha de busca',
'cu2-1-lista': 'Lista de eventos', 'cu2-2-detalhes': 'Detalhes do evento', 'cu2-3-esgotado': 'Meia esgotada', 'cu2-3b-todo-esgotado': 'Evento esgotado', 'cu2-4-erro': 'Falha de carregamento',
'cu3-1-selecao': 'Seleção e total', 'cu3-2-reserva': 'Resumo da reserva', 'cu3-3-esgotado': 'Tipo esgotado', 'cu3-4-indisponibilidade': 'Quantidade indisponível', 'cu3-5-aviso-tempo': 'Aviso de 2 minutos', 'cu3-6-expirada': 'Reserva expirada',
'cu4-1-identificacao': 'Identificação', 'cu4-2-campos-invalidos': 'Dados inválidos', 'cu4-3-pagamento': 'Forma de pagamento', 'cu4-4-revisao': 'Revisão final', 'cu4-5-cartao-escuro': 'Cartão no modo escuro',
'cu5-1-pix-pendente': 'PIX pendente', 'cu5-2-aprovado': 'Pagamento aprovado', 'cu5-3-recusado': 'Pagamento recusado', 'cu5-4-falha-comunicacao': 'Falha de comunicação', 'cu5-5-pix-expirado': 'PIX expirado',
'cu6-1-cpf': 'Informar CPF', 'cu6-2-cpf-invalido': 'CPF inválido', 'cu6-2b-cpf-sem-ingressos': 'CPF sem ingressos', 'cu6-3-lista': 'Próximos ingressos', 'cu6-3b-historico': 'Histórico', 'cu6-4-ingresso': 'Ingresso com QR Code', 'cu6-5-utilizado': 'Ingresso utilizado', 'cu6-6-ingresso-modo-escuro': 'QR no modo escuro', 'cu6-7-offline': 'Ingresso sem internet',
'cu7-1-consulta': 'Consulta de pedidos', 'cu7-2-revisao': 'Revisão de cancelamento', 'cu7-3-confirmado': 'Cancelamento confirmado', 'cu7-4-inelegivel': 'Pedido inelegível',
'cu6-8-pdf-baixado': 'PDF preparado para download',
}

def pranchas():
    """Monta pranchas PDF com recortes de visualização; PNGs ficam intactos."""
    manifesto, resultado = [], {}
    estilo = ParagraphStyle('subcaption', fontName='Times-Roman', fontSize=10, leading=11.5, alignment=1)
    largura = 16 * cm
    margem = .35 * cm
    coluna = (largura - 2 * margem) / 3
    altura_tela = coluna * 667 / 375
    linha = altura_tela + 30
    for cu in range(1, 8):
        paineis = []
        for arq in sorted((ROOT / 'screenshots').glob(f'cu{cu}-*.png')):
            assert arq.stem in LABELS, arq
            with Image.open(arq) as im:
                w, h = im.size
            viewport = round(w * 667 / 375)
            offsets = list(range(0, max(1, h - viewport + 1), viewport))
            if h > viewport and h - viewport not in offsets:
                offsets.append(h - viewport)
            for j, off in enumerate(offsets):
                label = LABELS[arq.stem] + (f' ({j+1}/{len(offsets)})' if len(offsets) > 1 else '')
                paineis.append((arq, w, h, off, viewport, label))
        resultado[cu] = []
        inicios = [0] + list(range(3, len(paineis), 6)) if len(paineis) > 6 else [0]
        for indice, inicio in enumerate(inicios):
            tamanho = 3 if len(paineis) > 6 and inicio == 0 else 6
            grupo = paineis[inicio:inicio + tamanho]
            linhas = 1 if len(grupo) <= 3 else 2
            altura = linhas * linha
            nome = f'alta-cu{cu}-{indice + 1}.pdf'
            canvas = Canvas(str(ASSETS / nome), pagesize=(largura, altura), pageCompression=1)
            canvas.setTitle(f'{CASOS[cu]} - capturas {inicio + 1} a {inicio + len(grupo)}')
            for j, (arq, w, h, off, viewport, label) in enumerate(grupo):
                col, row = j % 3, j // 3
                x = col * (coluna + margem)
                topo = altura - row * linha
                y = topo - altura_tela
                escala = coluna / w
                canvas.saveState()
                clip = canvas.beginPath(); clip.rect(x, y, coluna, altura_tela)
                canvas.clipPath(clip, stroke=0, fill=0)
                canvas.drawImage(str(arq), x, topo - (h - off) * escala, width=coluna, height=h * escala, mask='auto')
                canvas.restoreState()
                letra = string.ascii_lowercase[inicio + j]
                par = Paragraph(html_escape(f'({letra}) {label}'), estilo)
                _, ph = par.wrap(coluna, 28)
                par.drawOn(canvas, x, y - ph - 5)
                manifesto.append({'cu': cu, 'arquivo': arq.name, 'vista': [off, min(h, off + viewport)], 'prancha': nome, 'rotulo': f'({letra}) {label}'})
            canvas.save()
            resultado[cu].append(nome)
    assert len({m['arquivo'] for m in manifesto}) == 38
    (REL / 'figuras.json').write_text(json.dumps(manifesto, ensure_ascii=False, indent=2), encoding='utf-8')
    return resultado

def tabela(headers, rows, cols=None, longa=False):
    cols = cols or '|X|' * len(headers)
    if not cols.startswith('|'): cols = '|' + cols
    if longa:
        ambiente = 'longtable'
        inicio = r'\begin{longtable}{' + cols + r'}\hline' + '\n'
    else:
        ambiente = 'tabularx'
        inicio = r'\begin{tabularx}{\linewidth}{' + cols + r'}\hline' + '\n'
    s = r'{\small' + '\n' + inicio
    s += ' & '.join(r'\textbf{' + tex(h) + '}' for h in headers) + r' \\ \hline' + '\n'
    if longa: s += r'\endhead' + '\n'
    for row in rows:
        s += ' & '.join(tex(v) for v in row) + r' \\ \hline' + '\n'
    return s + r'\end{' + ambiente + '}\n}\n\n'

def figuras(cu, nomes):
    s = ''
    for j, nome in enumerate(nomes):
        continuacao = f', parte {j+1} de {len(nomes)}' if len(nomes) > 1 else ''
        caption = f'Protótipo de alta fidelidade - {CASOS[cu]}{continuacao} (Responsável: {RESP[cu]}).'
        largura = '.85\\linewidth' if cu == 1 else '\\linewidth'
        s += r'\begin{figure}[htbp]\centering' + '\n' + r'\includegraphics[width=' + largura + ']{assets/' + nome + '}\n' + r'\caption{' + tex(caption) + '}\n' + r'\label{fig:alta-cu' + str(cu) + '-' + str(j + 1) + '}\n' + r'\end{figure}' + '\n'
    return s + '\\clearpage\n'

DESCRICOES_ALTA = {
1: 'A consulta combina nome, categoria, local ou cidade e data; os critérios permanecem ao voltar de um evento. A listagem informa menor preço disponível e esgotamento. O estado vazio permite limpar os filtros, e a falha simulada oferece nova tentativa sem apagar os dados. O acesso a Minhas compras conecta a busca ao acompanhamento e ao cancelamento.',
2: 'A lista de eventos leva aos detalhes, organizados em seções. Inteira e meia aparecem com preço e quantidade lado a lado; os tipos esgotados permanecem visíveis. Quando os detalhes não carregam, a interface permite tentar novamente ou voltar à lista. O saldo exibido é integrado às reservas, vendas e devoluções locais. A disposição horizontal do esboço em papel foi adaptada ao requisito de interface exclusivamente mobile.',
3: 'A seleção apresenta inteira e meia com controles de quantidade, descrição, subtotais e total imediato. Quantidade zero bloqueia a confirmação, e tipos esgotados não podem ser adicionados. Ao confirmar, o sistema revalida o saldo e reserva os ingressos por 10 minutos. O contador acompanha as etapas seguintes, em posição fixa, com aviso nos últimos 2 minutos. A expiração explica o ocorrido e oferece reservar novamente as mesmas quantidades, sujeito ao saldo atual.',
4: 'O fluxo do comprador foi dividido em identificação, pagamento e revisão, preservando o resumo da seleção e o contador. Nome vazio e CPF inválido são sinalizados ao lado dos campos. A escolha de cartão revela somente os campos necessários; PIX explica que o código demonstrativo virá após a confirmação. A revisão reúne evento, data, tipos, quantidades, taxas, total, nome, CPF, método e regras. É possível editar cada etapa antes de autorizar. A confirmação revalida a reserva e registra o pedido vinculado ao CPF.',
5: 'O pagamento é simulado. O cartão fictício pode ser aprovado, recusado ou permanecer em verificação por falha de comunicação. PIX permanece pendente, com prazo visível e código sem valor financeiro, até uma confirmação simulada ou expiração. A aprovação libera os ingressos; a recusa permite outra tentativa no mesmo pedido enquanto a reserva é válida. Uma pendência impede nova cobrança. Reconsultas, recargas e confirmações repetidas não emitem ingressos adicionais.',
6: 'A consulta começa pelo CPF e distingue CPF inválido de CPF sem ingressos. A lista separa próximos e histórico, destacando o evento do dia. O ingresso mostra QR Code preto sobre branco, situação, data, tipo, local e titular. O resumo junto ao QR evita rolagem para a identificação essencial no estado normal de 360 por 640 px; informações complementares ficam abaixo. Uma segunda leitura é recusada e informa o horário da primeira. O modo escuro e a cópia offline preservam o QR; cancelamentos conhecidos localmente prevalecem sobre cópias antigas.',
7: 'A consulta por CPF apresenta os pedidos, suas situações e os motivos de elegibilidade ou impedimento. O comprador informa o motivo e revisa quais ingressos serão invalidados, o valor e a forma de devolução. A opção de manter a compra interrompe a solicitação sem alterar o pedido. Ao confirmar, o sistema revalida prazo e uso; se permitido, cancela o pedido inteiro e exibe protocolo e reembolso simulado solicitado. Repetir a operação conserva o protocolo e não devolve estoque novamente.',
}

def gerar():
    ASSETS.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
    originais = requisitos_originais()
    original = PdfReader(ORIGINAL)
    writer = PdfWriter(); writer.add_page(original.pages[0]); writer.add_page(original.pages[1])
    with (ASSETS / 'capa-original.pdf').open('wb') as f: writer.write(f)
    for pagina, cu in [(15, 2), (16, 6)]:
        for i, im in enumerate(original.pages[pagina].images):
            im.image.save(ASSETS / f'baixa-cu{cu}-{i}.png')
    pr = pranchas()
    s = r'''\documentclass[12pt,a4paper]{article}
\usepackage[utf8]{inputenc}
\usepackage[T1]{fontenc}
\usepackage[brazil]{babel}
\usepackage{mathptmx}
\usepackage[left=3cm,right=2cm,top=3cm,bottom=2cm]{geometry}
\usepackage{setspace,graphicx,tabularx,array,longtable,caption,titlesec,needspace,hyperref}
\hypersetup{hidelinks,pdftitle={Trabalho Prático 02 - Plataforma de Ingressos},pdfauthor={Grupo CSI450}}
\onehalfspacing
\setlength{\parindent}{0pt}
\setlength{\parskip}{5pt}
\setlength{\tabcolsep}{6pt}
\renewcommand{\arraystretch}{1.2}
\setcounter{tocdepth}{3}
\titleformat{\section}{\large\bfseries}{\thesection}{1em}{\MakeUppercase}
\titleformat{\subsection}{\normalsize\bfseries}{\thesubsection}{1em}{}
\titleformat{\subsubsection}{\normalsize\bfseries}{\thesubsubsection}{1em}{}
\renewcommand{\contentsname}{SUMÁRIO}
\renewcommand{\listfigurename}{LISTA DE FIGURAS}
\captionsetup{font=normalsize,labelfont=normalfont,justification=justified,singlelinecheck=false}
\newcommand{\responsavel}[1]{\noindent\textbf{Responsável:} #1\par\nopagebreak[4]\vspace{3pt}\nopagebreak[4]}
\emergencystretch=2em
\widowpenalty=10000
\clubpenalty=10000
\begin{document}
\hypersetup{pageanchor=false}
\pagenumbering{gobble}
\tableofcontents
\clearpage
\listoffigures
\clearpage
\hypersetup{pageanchor=true}
\pagenumbering{arabic}
\section{Introdução}
'''
    s += para('Este documento apresenta o segundo trabalho prático da disciplina de Interação Humano-Computador. Ele dá continuidade ao Trabalho Prático 01, no qual foram elaborados os casos de uso, o modelo de domínio, os diagramas de sequência de sistema e a análise hierárquica de tarefas (HTA) de uma plataforma online de compra de ingressos para eventos (cinema, teatro, shows etc.).')
    s += '\\subsection{Objetivos}\n'
    s += para('O objetivo desta etapa é transformar a análise do TP1 em um projeto de interação e avaliá-lo. As etapas incluem o levantamento de requisitos no template Volere (Atividade 7), cenários positivos e negativos (Atividade 8), protótipos de baixa e alta fidelidade (Atividades 9 e 10) e avaliação heurística (Atividade 14).')
    s += para('Esta versão consolida os sete casos de uso em um protótipo navegável e acrescenta as evidências disponíveis de implementação e verificação. A divisão de responsáveis é a mesma do TP1. Os requisitos e cenários antes ausentes foram complementados a partir dos fluxos, DSS e HTAs; a validação coletiva dessas complementações permanece prevista. Os sete esboços de baixa fidelidade foram incorporados. A avaliação heurística independente e as verificações com pessoas permanecem pendentes.')
    s += '\\section{Requisitos (Atividade 7)}\n'
    s += para('Os requisitos são registrados no template Volere. Os requisitos gerais valem para toda a plataforma; os específicos citam os gerais em vez de repeti-los. RG01 a RG04, R2.1 a R2.3, R3.1 a R3.3 e R6.1 a R6.3 foram preservados. R1, R4, R5 e R7 complementam as lacunas com base na especificação do TP1 e no comportamento implementado. A contribuição de William para R5.1 a R5.3 foi incorporada e consolidada em 27/11/2026, priorizando as decisões da integração existente.')
    s += '\\subsection{Requisitos gerais}\n\\subsubsection{Perfis de usuário}\n'
    s += tabela(['Perfil', 'Uso', 'Implicação para o design'], [
        ['Comprador casual (maioria)', 'Poucas vezes por ano', 'Fluxo guiado e confirmações claras'],
        ['Comprador frequente', 'Várias vezes por mês', 'Atalhos, como lembrar o CPF no aparelho'],
        ['Estudante (meia-entrada)', 'Variável', 'Regras da meia visíveis na compra e no ingresso'],
    ], '|>{\\raggedright\\arraybackslash}p{5.1cm}|>{\\raggedright\\arraybackslash}p{3cm}|>{\\raggedright\\arraybackslash}X|')
    s += '\\subsubsection{Requisitos}\n'
    for codigo in ['RG01', 'RG02', 'RG03', 'RG04']: s += originais[codigo]
    s += '\\subsubsection{Limitação conhecida}\n'
    s += para('Como definido no TP1, o acesso aos ingressos usa apenas o CPF. Quem souber o CPF de alguém consegue abrir os ingressos dessa pessoa. A decisão foi mantida para não alterar os demais casos de uso; uma melhoria futura seria pedir também o número do pedido.')
    for cu in range(1, 8):
        s += subcu(cu)
        if cu in (2, 3, 6):
            for n in range(1, 4): s += originais[f'R{cu}.{n}']
        else:
            for codigo, tipo, descricao, razao, fonte, criterio, apoio in NOVOS[cu]:
                s += req(codigo, tipo, f'Caso de Uso {cu}', descricao, razao, fonte, criterio, apoio,
                         ('William Andrade Nunes, 26/11/2026; consolidado com a integração existente em 27/11/2026' if cu == 5 else f'Complementação a partir do TP1, 26/11/2026; responsável pelo caso: {RESP[cu]}'))
        if cu == 3:
            s += para('Na implementação acadêmica, a disputa de saldo foi verificada entre duas abas com armazenamento compartilhado e Web Locks. Sem essa API, a demonstração é restrita a uma aba. A garantia entre compradores em aparelhos diferentes exige um servidor e não é afirmada para este protótipo.')
        if cu == 7:
            s += para('O TP1 exige observar um prazo de cancelamento, mas não fixa um valor numérico. Para tornar o fluxo demonstrável, foi adotado cancelamento antes do início do evento, sem ingressos utilizados, com invalidação do pedido inteiro e reembolso integral solicitado na mesma forma de pagamento. Essa é uma regra demonstrativa, a validar pelo grupo.')
        if cu == 5:
            s += para('Na consolidação, foi mantida a regra já implementada: timeout permanece em verificação e não autoriza nova cobrança. O provedor de pagamento é simulado no protótipo.')
    s += '\\section{Projeto Conceitual (Atividade 8)}\n'
    s += para('Para cada cenário do TP1, foram gerados um cenário positivo, que mostra os benefícios do design, e um negativo, que imagina possíveis problemas. Os códigos entre parênteses relacionam os problemas aos requisitos que os evitam.')
    s += '\\subsection{Modelo conceitual}\n'
    for titulo, texto in [
        ('Modos de interação.', 'A plataforma combina instruindo, quando o usuário preenche filtros, escolhe quantidades e confirma ações, e explorando e procurando, quando navega pelos eventos sem ter um em mente.'),
        ('Metáforas.', 'A compra segue a metáfora da bilheteria e do carrinho; a consulta segue a de uma carteira de ingressos, Meus ingressos.'),
        ('Paradigma.', 'Aplicação web exclusivamente mobile, com o ingresso sempre no bolso, associada à computação pervasiva.'),
        ('Divisão de tarefas.', 'O sistema reserva ingressos, calcula totais, valida o CPF e gera o QR Code; o usuário decide quantidades, forma de pagamento e confirma as operações.'),
        ('Relação entre as funções.', 'Consultar e visualizar antecedem selecionar; uma reserva válida permite identificar o comprador e revisar a compra. O pagamento aprovado libera a emissão. A consulta de pedidos dá acesso ao acompanhamento e ao cancelamento elegível, que atualiza a situação dos ingressos.'),
    ]: s += r'\textbf{' + titulo + '} ' + para(texto)
    for cu, (pos, neg) in SCENARIOS.items():
        s += subcu(cu) + r'\textbf{Positivo.} ' + para(pos) + r'\textbf{Negativo.} ' + para(neg)
    s += '\\section{Protótipo de Baixa Fidelidade (Atividade 9)}\n'
    s += para('A etapa reúne os esboços dos sete casos de uso. Foram preservados CU2 e CU6 do relatório original e incorporados, em 27/11/2026, os desenhos de Charlie para CU1, Pedro para CU3, Arthur Pinheiro para CU4, William para CU5 e João Miguel para CU7. As imagens mantêm seu conteúdo visual original e as legendas identificam os responsáveis. Datas, eventos e valores dos desenhos são exemplos ilustrativos; os dados do protótipo integrado permanecem os já definidos.')
    for cu in range(1, 8):
        s += subcu(cu)
        if cu == 1:
            s += para('O esboço de Charlie apresenta quatro telas: busca por nome, categoria, cidade ou local e data; resultados com evento, data, horário, local, menor preço, disponibilidade e acesso aos detalhes (R1.1); busca sem resultados, preservando os critérios e oferecendo ajustar ou limpar filtros; e falha na busca, com mensagem explicativa, filtros mantidos e opção de tentar novamente (R1.2).')
        elif cu == 2:
            s += para('O esboço original reúne a lista de eventos e os detalhes em uma única composição: no topo, eventos com dia e horário e filtros; no painel inferior, disponibilidade, data, horário, local, valor, atrações, descrição e imagem promocional. Na versão de alta fidelidade, essa composição foi adaptada a telas móveis sequenciais para atender RG01.')
        elif cu == 3:
            s += para('O desenho de Pedro organiza quatro telas: seleção com inteira e meia, subtotais e total, com confirmação desativada quando a quantidade é zero (R3.1); resumo e reserva com contador sempre visível e aviso nos últimos 2 minutos (R3.3); indisponibilidade com saldo informado e seleção preservada (R3.2); e reserva expirada, com explicação e opção de reservar novamente as mesmas quantidades (R3.3). Os preços do desenho são ilustrativos.')
        elif cu == 4:
            s += para('O esboço de Arthur Pinheiro apresenta quatro telas: identificação com nome, CPF, resumo dos ingressos e contador da reserva (R4.1); correção de dados, com mensagens junto aos campos e manutenção da reserva (RG04 e R4.2); escolha entre PIX e cartão, informando que o código PIX demonstrativo aparece após a confirmação; e revisão final de evento, ingressos, comprador, pagamento, taxas e total, com opções de edição (R4.1 e R4.3). A anotação final prevê revalidar a reserva e criar o pedido sem duplicar cobrança (R4.2 e R4.3).')
        elif cu == 5:
            s += para('O desenho de William apresenta três telas principais e um estado de exceção. A primeira reúne contador, total, escolha entre cartão e PIX e campos para o pagamento, com botão dimensionado para uma mão (RG02). A segunda mostra o processamento e bloqueia submissões repetidas (R5.1). A terceira informa a aprovação, o número do pedido e o acesso aos ingressos vinculados ao CPF (R5.2). A anotação em vermelho representa erro ou recusa. Na integração existente, nova tentativa ou troca de método depende de recusa definitiva e reserva válida; timeout continua em verificação (R5.3).')
        elif cu == 6:
            s += para('O fluxo original tem três telas: informar CPF com teclado numérico e opção de lembrar no aparelho (T6.1); lista de ingressos com evento do dia em destaque e histórico separado (T6.2); ingresso com QR Code, titular, tipo, situação e acesso ao PDF (T6.3). As anotações em vermelho indicam erros e comportamentos que o papel não mostra.')
        elif cu == 7:
            s += para('O desenho de João Miguel organiza quatro telas: consulta de compras pelo CPF; lista com pedidos elegíveis e impedidos por ingresso utilizado (R7.1); revisão com ingressos a invalidar, valor, forma de devolução, motivo e opções de manter a compra ou confirmar; e solicitação registrada, com compra cancelada, protocolo, reembolso solicitado de forma simulada e retorno às compras (R7.2 e R7.3). A anotação em azul destaca revalidar prazo e uso antes de cancelar. O desenho apresenta o motivo como opcional; na integração existente, ele permanece obrigatório, conforme R7.2.')
        s += r'\par\noindent\begin{minipage}{\linewidth}\centering' + '\n' + r'\includegraphics[width=\linewidth]{assets/baixa-cu' + str(cu) + '-0.png}\n' + r'\captionof{figure}{' + tex(f'Protótipo de baixa fidelidade - {CASOS[cu]} (Responsável: {RESP[cu]}).') + '}\n' + r'\end{minipage}\par\vspace{6pt}' + '\n'
    s += '\\clearpage\n\\section{Protótipo de Alta Fidelidade (Atividade 10)}\n'
    s += para('O protótipo foi construído em HTML, CSS e JavaScript puros como uma aplicação web exclusivamente mobile, com referência de 375 por 667 px, dados fictícios e navegação por hash. Ele abre diretamente pelo arquivo index.html, sem build ou conexão externa para carregar seus recursos locais. Tem abrangência horizontal nos sete casos de uso e aprofundamento vertical nos erros e exceções. O repositório é apresentado no endereço abaixo:')
    s += r'\url{https://github.com/arthurcunha09/ingressos-ihc}' + '\n\n'
    s += para('Foram incorporadas as 38 capturas disponíveis do software integrado. Imagens de página inteira aparecem em vistas sequenciais, identificadas por frações, para conservar a legibilidade e registrar conteúdos abaixo da dobra. Os recortes de visualização não alteram os PNGs originais. As legendas mantêm os responsáveis por caso de uso definidos no TP1.')
    s += '\\subsection{Integração e dados de teste}\n'
    s += para('O fluxo completo é consultar evento, abrir detalhes, selecionar e reservar, informar comprador, escolher pagamento, revisar, confirmar, acompanhar o pedido e abrir o ingresso. Minhas compras permite acompanhar e cancelar um pedido elegível. Reservas, pedidos e ingressos persistem no navegador; os dados de cartão fictício não são armazenados. O cabeçalho e a identidade visual são compartilhados entre as telas.')
    s += tabela(['Situação', 'Dados ou ação de teste'], [
      ['CPF com ingressos de exemplo', '123.456.789-09'], ['CPF válido sem compras iniciais', '111.444.777-35; pode ser usado para uma compra nova'],
      ['CPF inválido', '123.456.789-00'], ['Cartão fictício', '4111 1111 1111 1111; validade futura; CVV 123'],
      ['Tipo / evento esgotado', 'Evento 2: meia esgotada; evento 5: todos os tipos esgotados'],
      ['Estados especiais', 'Ferramentas do protótipo: falha, prazo, recusa, aprovação, expiração e leitura na portaria'],
    ], '|>{\\raggedright\\arraybackslash}p{5cm}|>{\\raggedright\\arraybackslash}X|')
    s += para('As datas dos eventos são relativas ao dia de execução. Compra de evento futuro é recomendada para demonstrar todos os passos, inclusive elegibilidade de cancelamento. Os dados nas capturas são fictícios.')
    for cu in range(1, 8):
        s += subcu(cu) + para(DESCRICOES_ALTA[cu])
        if cu == 6:
            s += para('O botão Baixar PDF gera um arquivo local, inclusive sem internet, com evento, titular, CPF mascarado, pedido e situação revalidada. Somente ingressos válidos de data atual ou futura incluem o QR Code vetorial; utilizados, cancelados e datas passadas geram documento de situação sem QR de entrada. O PDF registra a situação conhecida no aparelho no momento da exportação e não recebe atualizações automáticas. Falhas permitem tentar novamente. A avaliação de leitura física do QR e sua taxa de acerto ainda dependem de teste com leitor real.')
        s += figuras(cu, pr[cu])
    s += '\\subsection{Verificação funcional e limites do protótipo}\n'
    s += para('A versão integrada foi submetida a 23 testes automatizados de integração, todos aprovados. A execução usou Playwright e um navegador Chromium disponível, diretamente em file://. O gerador produziu 38 capturas sem erros de JavaScript ou alertas de áreas de toque, posteriormente inspecionadas visualmente. Os arquivos PDF de ingresso foram abertos, renderizados e conferidos. Esses resultados são evidências técnicas e não substituem teste de usabilidade com pessoas.')
    s += tabela(['Aspecto', 'Evidência verificada'], [
      ['Consulta e seleção', 'Filtros combinados, critérios preservados, vazio, falha recuperável, tipos esgotados, total imediato e reserva persistida'],
      ['Tempo e saldo', 'Aviso de 2 minutos, expiração, devolução de saldo, refazer seleção e disputa de estoque entre duas abas com Web Locks'],
      ['Identificação e pagamento', 'Erros por campo, reserva expirada sem cobrança, PIX pendente/expirado, cartão aprovado/recusado e timeout sem duplicação'],
      ['Emissão e consulta', 'Ingresso único por unidade aprovada, recarga sem duplicação, consulta pelo CPF, QR offline e segunda leitura recusada'],
      ['PDF do ingresso', 'Download local e offline, estados sem QR, revalidação durante geração, falha recuperável, nomes extensos e saída da tela sem download tardio'],
      ['Cancelamento', 'Consulta, impedimentos, desistência, falha recuperável, uso ocorrido após revisão e protocolo sem duplicação'],
      ['Interface', 'Larguras 360, 375 e 430 px; claro/escuro; ausência de rolagem horizontal; um h1; toque mínimo e contraste dos pares usados'],
      ['Condições especiais', 'Armazenamento bloqueado com aviso e funcionamento em memória; compra gratuita sem solicitação de reembolso'],
    ], '|>{\\raggedright\\arraybackslash}p{4.1cm}|>{\\raggedright\\arraybackslash}X|')
    s += para('Os testes de interface verificaram pares de cores de texto, botões e avisos com contraste de pelo menos 4,5:1. No ingresso normal de 360 por 640 px, QR e identificação essencial para a portaria ficam visíveis; o QR ocupa pelo menos 60% da largura. Informações complementares, ferramentas e mensagens adicionais podem exigir rolagem.')
    s += para('Pagamentos, PIX, leituras de portaria e reembolsos são simulações locais. Não há integração bancária, autenticação nem servidor compartilhado. Concorrência entre aparelhos diferentes e sincronização offline externa não foram demonstradas. RG03 depende de testar compradores iniciantes; Safari/iPhone e a taxa física de leitura de QR permanecem sem validação. A regra demonstrativa de cancelamento ainda deve ser confirmada pelo grupo.')
    s += '\\section{Avaliação Heurística (Atividade 14)}\n\\subsection{Conjunto de heurísticas}\n'
    s += para('O conjunto parte das dez heurísticas de Nielsen (H1 a H10): visibilidade do status do sistema; equivalência entre sistema e mundo real; controle e liberdade do usuário; consistência e padrões; prevenção de erros; reconhecimento em vez de memorização; flexibilidade e eficiência de uso; design estético e minimalista; ajuda para reconhecer, diagnosticar e recuperar erros; e ajuda e documentação. A elas somam-se heurísticas específicas para venda de ingressos no celular:')
    s += tabela(['Código', 'Heurística', 'Pergunta de verificação'], [
      ['H11', 'Preço total transparente', 'O valor final aparece antes do pagamento, sem taxas surgindo só no fim?'],
      ['H12', 'Tempo de reserva visível', 'O usuário sabe, em todas as telas da compra, quanto tempo resta?'],
      ['H13', 'Proteção contra cobrança duplicada', 'É impedido pagar duas vezes o mesmo pedido?'],
      ['H14', 'Ingresso utilizável na portaria', 'O QR Code é legível com pouca luz e abre sem internet?'],
      ['H15', 'Regras claras', 'Meia-entrada e cancelamento são explicados antes da decisão?'],
      ['H16', 'Navegação móvel', 'Há páginas claras, menus rasos e cabeçalho consistente?'],
    ], '|>{\\raggedright\\arraybackslash}p{1.3cm}|>{\\raggedright\\arraybackslash}p{4.3cm}|>{\\raggedright\\arraybackslash}X|')
    s += '\\subsection{Procedimento}\n'
    s += para('A avaliação segue três estágios. Na instrução, os avaliadores recebem o mesmo roteiro e o conjunto de heurísticas. Na avaliação, cada participante inspeciona o protótipo individualmente em duas passadas: a primeira para conhecer o fluxo; a segunda para examinar elementos específicos. No esclarecimento, o grupo reúne os achados, classifica a severidade de 0 (não é problema) a 4 (catástrofe) e propõe soluções.')
    s += para('A revisão registrada nesta versão é uma inspeção técnica preliminar da implementação, acompanhada de testes automatizados e conferência visual. Não foram documentadas sessões independentes realizadas pelos integrantes nem testes com compradores. A tabela a seguir não deve ser interpretada como avaliação consensual concluída; as severidades são propostas para discussão.')
    s += '\\Needspace{10\\baselineskip}\n\\subsection{Problemas identificados e tratamento preliminar}\n'
    achados = [
      ['P1', 'Compra terminava em Em construção, impedindo concluir a tarefa.', 'H3, H4, H9', '4', 'CU3 a CU6 integrados; fluxo completo coberto por testes.'],
      ['P2', 'Busca inicial não oferecia categoria, local e data previstos no cenário.', 'H2, H6, H7', '2', 'Filtros combinados, critérios mantidos, limpeza e recuperação.'],
      ['P3', 'Não havia reserva temporária nem contador para orientar a decisão.', 'H1, H5, H12', '3', 'Reserva de 10 min, aviso, expiração e refazer seleção.'],
      ['P4', 'Não havia pedido persistente nem proteção explícita contra repetir pagamento.', 'H5, H9, H13', '4', 'Pedido e tentativas separados; pendente bloqueia cobrança; emissão única.'],
      ['P5', 'Local e titular do ingresso exigiam rolagem para identificação.', 'H6, H14, H16', '2', 'Resumo junto ao QR; verificação do estado normal em 360 por 640 px.'],
      ['P6', 'Faltava caminho para cancelar e conhecer a situação do reembolso.', 'H3, H9, H15', '3', 'Consulta, regras, revisão, desistência, revalidação e protocolo.'],
      ['P7', 'Baixar PDF apenas exibia mensagem, sem gerar arquivo.', 'H1, H2', '2', 'Resolvido com exportação local e offline, situação revalidada e QR vetorial para ingressos válidos.'],
    ]
    s += tabela(['ID', 'Problema observado', 'Heurísticas', 'Sev.', 'Situação / solução'], achados,
                '|>{\\raggedright\\arraybackslash}p{.65cm}|>{\\raggedright\\arraybackslash}p{4.65cm}|>{\\raggedright\\arraybackslash}p{1.9cm}|>{\\raggedright\\arraybackslash}p{.65cm}|>{\\raggedright\\arraybackslash}p{5.6cm}|', longa=True)
    s += '\\subsection{Roteiro para a avaliação do grupo}\n'
    s += r'''\begin{enumerate}
\item Buscar um evento por nome, categoria, local e data; provocar busca vazia e recuperar uma falha.
\item Comparar inteira e meia, selecionar três inteiras e uma meia e conferir o total; testar esgotamento e quantidade indisponível.
\item Reservar, observar o contador e o aviso; expirar e tentar refazer a seleção.
\item Informar nome e CPF incorretos, corrigir, escolher pagamento, revisar e editar antes de confirmar.
\item Acompanhar aprovação, recusa, timeout e PIX expirado; verificar que pendência não autoriza nova cobrança.
\item Localizar o ingresso pelo CPF, abrir QR no modo escuro e offline, baixar o PDF e simular duas leituras. Conferir o documento após uso ou cancelamento.
\item Consultar pedidos, desistir do cancelamento, cancelar um elegível e tentar cancelar após uso de um ingresso.
\end{enumerate}
'''
    s += para('Cada avaliador deve registrar tela, ação, problema, heurística, severidade e sugestão sem consultar os demais. Na reunião, o grupo deve consolidar duplicidades, registrar os participantes e a data e validar as prioridades. Esses registros e a aferição dos critérios com pessoas permanecem pendentes.')
    s += '\\section{Conclusão}\n'
    s += para('O projeto transformou a análise do TP1 em um protótipo móvel integrado, preservando a identificação por CPF e os dois tipos de ingresso. A organização em casos de uso permitiu conectar busca, avaliação do evento, reserva, compra, pagamento, emissão e cancelamento, mantendo uma identidade visual comum e caminhos de recuperação para os principais erros.')
    s += para('A explicitação dos critérios de satisfação orientou decisões como o contador de reserva, a revisão anterior ao pagamento, a manutenção de pedidos pendentes e a revalidação antes do cancelamento. As 38 capturas e os 23 testes aprovados documentam o comportamento técnico da versão implementada. Os problemas registrados na inspeção preliminar receberam tratamento, incluindo a substituição da mensagem de download por um PDF real gerado localmente e testado offline.')
    s += para('O trabalho permanece um protótipo acadêmico com dados e serviços financeiros fictícios. Os sete esboços em papel e o protótipo de alta fidelidade estão documentados. Para concluir a entrega, permanecem a validação coletiva das complementações de requisitos e da regra de cancelamento, a avaliação heurística independente e a incorporação de seus resultados. Testes com compradores, Safari/iPhone e leitores reais de QR são necessários para comprovar os critérios de usabilidade e de ambiente que a automação não mede.')
    s += '\\clearpage\n\\section*{Referências}\n\\addcontentsline{toc}{section}{Referências}\n'
    for ref in [
      'BARBOSA, S. D. J.; SILVA, B. S. Interação Humano-Computador. Rio de Janeiro: Elsevier, 2010.',
      'NIELSEN, J. Heuristic evaluation. In: NIELSEN, J.; MACK, R. L. (eds.). Usability Inspection Methods. New York: John Wiley & Sons, 1994.',
      'PREECE, J.; ROGERS, Y.; SHARP, H. Design de Interação: além da interação humano-computador. Porto Alegre: Bookman, 2005.',
      'GRUPO CSI450. Trabalho Prático 01: Plataforma de Ingressos - Análise e Projeto de Interação. UFOP, 2026. Material de referência do grupo.',
      'GARCIA, Diego. Materiais de aula de CSI450: Requisitos; Projeto Conceitual; Protótipos de Baixa e Alta Fidelidade; Avaliação Heurística. UFOP. Arquivos fornecidos para as atividades 7, 8, 9, 10 e 14.',
    ]: s += para(ref)
    s += '\\end{document}\n'
    (REL / 'TP2_IHC.tex').write_text(s, encoding='utf-8')
    print(f'TeX criado. {len(originais)} requisitos preservados; {sum(map(len, NOVOS.values()))} complementados; 38 capturas em {sum(map(len, pr.values()))} pranchas.')

def finalizar():
    corpo = PdfReader(OUT / 'TP2_IHC.pdf')
    capas = PdfReader(ASSETS / 'capa-original.pdf')
    writer = PdfWriter()
    writer.append(capas, import_outline=False)
    writer.append(corpo, import_outline=True)
    writer.add_metadata({'/Title': 'Trabalho Prático 02 - Plataforma de Ingressos: Requisitos, Prototipação e Avaliação', '/Author': 'Grupo CSI450 - UFOP', '/Subject': 'Relatório atualizado com os sete casos de uso e capturas do protótipo integrado'})
    destino = OUT / 'TP2_IHC_atualizado.pdf'
    with destino.open('wb') as f: writer.write(f)
    print(f'{destino}: {len(writer.pages)} páginas, {destino.stat().st_size} bytes.')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--finalizar', action='store_true')
    args = parser.parse_args()
    finalizar() if args.finalizar else gerar()
