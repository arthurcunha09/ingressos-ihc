# EntraAí — protótipo de compra de ingressos (TP2 de IHC – UFOP)

Protótipo de alta fidelidade, navegável e **exclusivamente mobile** (375 × 667) de uma plataforma web de ingressos para eventos.
Feito em HTML, CSS e JavaScript puros, sem build.

Os sete casos de uso estão conectados: consultar eventos → detalhes → selecionar e reservar → identificar comprador e revisar → pagamento simulado → consultar ingresso → cancelar compra. A análise das 141 páginas dos PDFs, os conflitos, as decisões demonstrativas e a rastreabilidade estão em **[ANALISE-INTEGRACAO.md](ANALISE-INTEGRACAO.md)**.

## Como abrir

1. Baixe ou clone o repositório.
2. Dê **duplo clique em `index.html`**.
3. No computador, abra as ferramentas do desenvolvedor (F12) e ative o modo celular (Ctrl+Shift+M), com 375 × 667.

## Dados de teste

| O quê | Valor |
|---|---|
| CPF com ingressos | **123.456.789-09** (pode digitar só `12345678909`) |
| CPF válido sem ingressos | 111.444.777-35 |
| CPF inválido | 123.456.789-00 |
| Evento com meia-entrada esgotada | `#evento/2` |
| Evento totalmente esgotado | `#evento/5` |
| Falha de carregamento (R2.3) | `#evento/99`, ou "Ferramentas do protótipo → Simular falha" em qualquer evento |
| Leitura na portaria (R6.2) | no ingresso: "Ferramentas do protótipo → Simular leitura na portaria" (duas vezes) |
| Sem internet (R6.3) | no ingresso: "Ferramentas do protótipo → Simular aparelho sem internet" |
| Compra nova | qualquer evento disponível; nome fictício e CPF válido, como `111.444.777-35` |
| Cartão fictício | `4111 1111 1111 1111`, validade futura (ex.: `12/39`), CVV `123` |
| Recusa ou timeout de cartão | em Pagamento, abrir Ferramentas do protótipo e escolher o resultado antes de revisar |
| PIX demonstrativo | após confirmar, usar Ferramentas do protótipo para aprovar, recusar ou expirar |
| Reserva expirada ou aviso de 2 min | Ferramentas do protótipo no resumo, identificação, pagamento ou revisão |
| Cancelamento | Minhas compras e cancelamentos → CPF → pedido elegível → motivo → revisão → confirmar |

As datas são relativas ao dia de hoje: o evento e o ingresso marcados como "HOJE" funcionam em qualquer dia.
Reservas, pedidos e ingressos comprados ficam salvos neste navegador, inclusive após recarregar. Para recomeçar do zero, limpe localStorage e sessionStorage do navegador. Sem permissão para salvar, a compra funciona em memória e avisa que será perdida ao fechar a página.

Não há cobrança, PIX, validação de portaria ou reembolso reais. Um pagamento pendente deve ser acompanhado no mesmo pedido. Timeout não cria outra cobrança. O cancelamento usa uma **regra demonstrativa**: antes do início do evento e sem ingressos utilizados, para todo o pedido, com reembolso integral solicitado na mesma forma de pagamento.

**Baixar PDF** gera um arquivo local de verdade, inclusive sem internet, com dados do evento, titular, CPF mascarado, pedido e situação conhecida neste aparelho. Ingressos válidos incluem o mesmo QR Code da tela, em vetor, com margem branca. Utilizados, cancelados ou de datas passadas geram documento de situação sem QR de entrada. O estado é revalidado antes do download; um PDF já salvo registra a situação daquela exportação e não recebe atualizações automáticas. O arquivo continua sendo um ingresso fictício do protótipo acadêmico.

## Telas

| Rota | Tela | Caso de uso |
|---|---|---|
| `#lista` | Lista com busca, filtros combinados, vazio e recuperação | CU1 |
| `#evento/:id` | Detalhes do evento (R2.1–R2.3) | CU2 |
| `#meus-ingressos` | T6.1 Informar CPF | CU6 |
| `#meus-ingressos/lista` | T6.2 Lista de ingressos (Próximos / Histórico) | CU6 |
| `#ingresso/:codigo` | T6.3 Ingresso com QR Code | CU6 |
| `#ajuda` | Perguntas frequentes | comum |
| `#compra/:id` | Seleção de inteira/meia e quantidades | CU3 |
| `#compra/resumo/:reserva` | Resumo da reserva e contador de 10 min | CU3 |
| `#compra/identificacao/:reserva` | Nome e CPF do comprador | CU4 |
| `#compra/pagamento/:reserva` | Escolha PIX/cartão e dados fictícios | CU4 |
| `#compra/revisao/:reserva` | Revisão e autorização da compra | CU4 |
| `#pedido/:pedido` | Situação do pagamento, comprovante e acesso aos ingressos | CU5 |
| `#compras` | Consultar pedidos pelo CPF | CU7 |
| `#compras/pedido/:pedido` | Detalhes, elegibilidade e protocolo | CU7 |
| `#cancelamento/:pedido` | Motivo e condições | CU7 |
| `#cancelamento/revisao/:pedido` | Revisão e confirmação definitiva | CU7 |

## Capturas de tela

```powershell
npm install
npm test
npm run capturas
```

As imagens vão para `screenshots/`. A viewport é de 375 × 667, mas as imagens saem em 2× (750 × 1334 px) para ficarem nítidas no relatório; `cu2-2-detalhes.png` mostra a página inteira. O script usa o Chromium do Playwright e, se ele não estiver instalado, usa o Chrome ou o Edge.
Para capturar só um caso de uso, rode `node capturas/capturar.js cu6`.

Os 23 testes usam Playwright em `file://`, cobrindo compra completa, persistência, estoque, expiração, concorrência em duas abas com Web Locks, idempotência, cancelamento e QR offline. Verificam o download efetivo do PDF, seus estados, mudanças durante a geração, falha recuperável, saída da tela e nomes extensos com acentos/outros alfabetos. Também verificam larguras 360/375/430 e temas claro/escuro. Testes de usabilidade com pessoas, leitura de QR na portaria e Safari físico permanecem verificações separadas.

## Estrutura

```
index.html              casca: cabeçalho, <script> e <link> de cada caso de uso
css/base.css            estilos comuns (cores, botões, seções, avisos) — combine antes de mudar
css/cuN-*.css           estilos de cada caso de uso
js/app.js               núcleo comum: roteador, cabeçalho, CPF, armazenamento, utilitários
js/data.js              eventos fictícios (comum)
js/telas-comuns.js      Ajuda, "Em construção", página não encontrada
js/cuN-*.js             telas de cada caso de uso
js/data-cuN.js          dados próprios de cada caso de uso
js/data-cu4.js          integração local: reservas, pedidos, tentativas, estoque e ingressos
js/vendor/qrcode.js     gerador de QR Code (MIT, Kazuhiko Arase)
js/vendor/pdf-lib.min.js gerador local de PDF 1.17.1 (MIT; licença na mesma pasta)
capturas/               script do Playwright e uma lista de capturas por caso de uso
modelos/                arquivos-modelo para um caso de uso novo
testes/                 testes de integração com Playwright e node:test
```

## Como adicionar seu caso de uso

Leia **[COLABORAR.md](COLABORAR.md)**. Se for usar uma IA para programar, comece colando o **[PROMPT-LLM.md](PROMPT-LLM.md)** nela.

Na versão integrada, CU3 significa **Selecionar ingressos**, CU4 **Realizar compra** e CU5 **Processar pagamento**, conforme TP1. Os exemplos antigos que chamam `cu3-compra` são apenas modelos de nomes. Consulte os contratos e as rotas atuais na análise antes de registrar uma substituição.
