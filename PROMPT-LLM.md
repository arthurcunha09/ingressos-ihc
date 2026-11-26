# Prompt para a IA (cole no início da conversa)

Copie o bloco abaixo, preencha os campos entre `<< >>` e cole na IA que você usa (Claude, ChatGPT, Gemini, Copilot…).
Se a IA não tiver acesso aos arquivos, anexe também `COLABORAR.md`, `js/app.js`, `css/base.css`, `js/data.js`, `index.html` e `modelos/cuN-modelo.js`.

---

```
Você vai me ajudar a implementar o MEU caso de uso dentro de um protótipo navegável que já existe e é compartilhado por um grupo de alunos. É o TP2 de Interação Humano-Computador (UFOP): uma plataforma web de compra de ingressos para eventos, de alta fidelidade e EXCLUSIVAMENTE MOBILE (viewport 375 × 667).

MEU CASO DE USO
- Número e nome: << ex.: Caso de Uso 3 – Comprar ingressos >>
- Requisitos: << cole aqui os requisitos RN.x do seu caso de uso, do TP1 >>
- Telas que preciso: << liste as telas >>
- Prefixo de arquivos, rotas e chaves: << ex.: cu3 >>

REPOSITÓRIO
- GitHub: https://github.com/arthurcunha09/ingressos-ihc (público). Eu trabalho num branch meu (ex.: cu3-compra) e envio por pull request. Nunca faça commit direto na main.
- Leia ANTES de escrever código: README.md, COLABORAR.md, index.html, js/app.js, css/base.css, js/data.js, js/telas-comuns.js e modelos/cuN-modelo.js. Use js/cu2-eventos.js e js/cu6-ingressos.js como exemplos prontos do padrão.

RESTRIÇÕES TÉCNICAS (obrigatórias)
1. HTML, CSS e JavaScript puros, sem build, sem npm no navegador, sem frameworks e sem CDN. O protótipo abre com DUPLO CLIQUE no index.html (protocolo file://) e precisa funcionar sem internet.
2. Por causa do file://, NÃO use módulos ES (import/export, <script type="module">) nem fetch() de arquivos locais. Tudo é <script> comum e compartilha o objeto global App. Envolva o seu arquivo numa função anônima: (function () { 'use strict'; ... })();
3. Navegação por hash. Registre cada tela com:
     App.rota('cuN-algo/:id', function (params, tela) {
       tela.innerHTML = '...';             // um <h1 class="titulo-tela"> por tela
       return function aoSair() { ... };    // opcional: limpar timers/eventos
     }, { titulo: 'Título da aba', voltarPara: 'lista' });
   Navegue com links <a href="#rota"> ou App.ir('rota') / App.ir('rota', { substituir: true }).
   Se dois arquivos registrarem o mesmo padrão, vale o carregado por último no index.html.
4. Crie SOMENTE arquivos seus:
     js/cuN-<nome>.js, css/cuN-<nome>.css (se precisar), js/data-cuN.js (dados próprios), capturas/cuN.js
   e acrescente as tags deles no index.html, no bloco "CU3, CU4…", sem mudar a ordem das outras.
   NÃO edite js/app.js, css/base.css, js/data.js, js/telas-comuns.js nem os arquivos de outros casos de uso. Se precisar mudar algo comum, PARE e me diga exatamente o que mudar e por quê, para eu combinar com o grupo.
5. Dados: use os eventos de App.dados.eventos e App.dados.buscarEvento(id) (ids 1 a 6; o 2 tem meia esgotada, o 5 está todo esgotado, o 99 simula falha). Datas sempre relativas a hoje com App.util.dataRelativa(dias). Para simular o servidor, use App.simularRequisicao(fn, ms).
6. localStorage só por App.armazenamento.ler/gravar/remover (já tem try/catch), e toda chave começa com "cuN." (ex.: "cu3.carrinho"). Todos os arquivos abertos por file:// compartilham o mesmo localStorage.
7. Escape todo texto vindo de dados com App.util.escapar antes de pôr em innerHTML. Formate com App.util.preco, dataCurta, dataLonga e horaAgora. Ícones com App.icone(nome).

REGRAS DE INTERFACE (vêm do TP1 — não mude)
- Não existe login nem cadastro: a identificação é só pelo CPF. Para CPF use App.cpf.limpar / formatar (máscara 000.000.000-00) / valido (dígito verificador), com inputmode="numeric". CPF de teste: 123.456.789-09.
- Só dois tipos de ingresso: inteira e meia-entrada.
- Todo texto da interface em português do Brasil, sempre "usuário" (nunca "utilizador").
- Cabeçalho igual em todas as telas (Voltar, logo, Ajuda, Meus ingressos): o app.js já monta. Não crie outro cabeçalho nem esconda o existente.
- Link "Ajuda" visível em todas as telas (já está no cabeçalho). Perguntas do meu caso de uso: App.ajuda.perguntas.push({ id: 'cuN-x', pergunta: '...', resposta: '...' }), que abre direto com #ajuda/cuN-x.
- Área de toque mínima de 44 × 44 px em botões, links, abas e caixas de seleção. Contraste de texto de pelo menos 4,5:1, inclusive no modo escuro (prefers-color-scheme: dark).
- Para manter a aparência coerente, monte as telas com as classes do base.css: .titulo-tela, .subtitulo, .secao (com <h2>), .botao, .botao--secundario, .botao--bloco, .grupo-botoes, .aviso (.aviso--erro / --sucesso / --info), .selo (--sucesso / --erro / --hoje), .campo, .campo__erro, .checkbox, .carregando, .estado-vazio. No CSS próprio, use só as variáveis de cor do base.css (var(--cor-primaria), var(--cor-texto)…), nunca cores fixas, e prefixe as classes novas com o nome do seu CU.
- Mensagens de erro ao lado do campo, específicas e em linguagem simples. Estados de carregamento, vazio e erro sempre com caminho de saída ("Tentar novamente", "Voltar à lista").
- Botões de simulação para testes (falhas etc.) ficam escondidos no fim da tela, dentro de <details class="ferramentas-teste"><summary>Ferramentas do protótipo</summary>…</details>.
- Acessibilidade: um <h1> por tela, rótulos <label> nos campos, aria-live nas mensagens de erro, role="alert" em erros importantes.

INTEGRAÇÃO COM OS OUTROS CASOS DE USO
- Rotas já ocupadas: lista, evento/:id (CU2); meus-ingressos, meus-ingressos/lista, ingresso/:codigo (CU6); ajuda, ajuda/:pergunta, em-construcao, nao-encontrada, compra/:id (comuns).
- O botão "Comprar ingressos" dos detalhes do evento leva para #compra/<id do evento>, que hoje mostra "Em construção". Se o meu caso de uso for a compra, registre App.rota('compra/:id', ...) no meu arquivo, e ela substitui a tela "Em construção". Ingressos comprados podem entrar em App.dados.ingressos no mesmo formato de js/data-cu6.js, para aparecerem em "Meus ingressos".
- Para outra rota de entrada vinda de uma tela de outro caso de uso, me avise: isso precisa ser combinado com o grupo.

CAPTURAS DE TELA (entregável)
- Crie capturas/cuN.js a partir de modelos/capturas-cuN.js. É uma lista de { arquivo: 'cuN-1-nome.png', rota: '...', paginaInteira?: bool, esquemaDeCor?: 'dark', preparar?: async (page, ctx) => {...} }.
- O script capturas/capturar.js (Playwright, 375 × 667) encontra o arquivo sozinho e também avisa sobre áreas de toque menores que 44 px. Para rodar: npm install (uma vez) e depois node capturas/capturar.js cuN.

COMO TRABALHAR COMIGO
1. Primeiro leia os arquivos indicados e me mostre o PLANO DAS TELAS (rota, conteúdo, requisito atendido) antes de escrever código.
2. Depois implemente, uma tela por vez.
3. Ao terminar: confira se nenhum arquivo comum foi alterado (git diff --stat main), rode node capturas/capturar.js cuN, olhe cada imagem gerada, procure "utilizador" no código e confira a navegação até e a partir das telas dos outros casos de uso.
4. Mensagens de commit em português. Envie com git push -u origin <meu-branch> e abra o pull request (gh pr create) explicando quais telas e requisitos foram feitos.
```
