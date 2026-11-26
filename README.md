# EntraAí — protótipo de compra de ingressos (TP2 de IHC – UFOP)

Protótipo de alta fidelidade, navegável e **exclusivamente mobile** (375 × 667) de uma plataforma web de ingressos para eventos.
Feito em HTML, CSS e JavaScript puros, sem build.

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

As datas são relativas ao dia de hoje: o evento e o ingresso marcados como "HOJE" funcionam em qualquer dia.
Para recomeçar do zero (esquecer o CPF lembrado e as leituras na portaria), limpe o localStorage do navegador.

## Telas

| Rota | Tela | Caso de uso |
|---|---|---|
| `#lista` | Lista de eventos com busca | CU2 |
| `#evento/:id` | Detalhes do evento (R2.1–R2.3) | CU2 |
| `#meus-ingressos` | T6.1 Informar CPF | CU6 |
| `#meus-ingressos/lista` | T6.2 Lista de ingressos (Próximos / Histórico) | CU6 |
| `#ingresso/:codigo` | T6.3 Ingresso com QR Code | CU6 |
| `#ajuda` | Perguntas frequentes | comum |
| `#compra/:id` | "Em construção" (o caso de uso da compra é de outro colega) | comum |

## Capturas de tela

```powershell
npm install
npm run capturas
```

As imagens vão para `screenshots/`. A viewport é de 375 × 667, mas as imagens saem em 2× (750 × 1334 px) para ficarem nítidas no relatório; `cu2-2-detalhes.png` mostra a página inteira. O script usa o Chromium do Playwright e, se ele não estiver instalado, usa o Chrome ou o Edge.
Para capturar só um caso de uso, rode `node capturas/capturar.js cu6`.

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
js/vendor/qrcode.js     gerador de QR Code (MIT, Kazuhiko Arase)
capturas/               script do Playwright e uma lista de capturas por caso de uso
modelos/                arquivos-modelo para um caso de uso novo
```

## Como adicionar seu caso de uso

Leia **[COLABORAR.md](COLABORAR.md)**. Se for usar uma IA para programar, comece colando o **[PROMPT-LLM.md](PROMPT-LLM.md)** nela.
