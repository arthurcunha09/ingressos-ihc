# Análise e plano de integração do EntraAí

Data inicial: 26/11/2026. Branch de integração: `cu4-integracao`. Escopo autorizado: software do grupo, com foco no CU4, e atualização do relatório TP2. Em 27/11/2026, o usuário solicitou commit, push e integração de todo o trabalho à `main`.

Atualizações documentais em 27/11/2026: incorporados os materiais recebidos de Pedro (CU3), William (CU5) e Arthur Pinheiro (CU4). As contribuições de Pedro e William foram integradas à `main` no commit `2da0fce`; a inclusão posterior do esboço de Arthur Pinheiro não altera o software.

Na sequência foram recebidos e incorporados Charlie (CU1) e João Miguel (CU7), completando os esboços de baixa fidelidade dos sete casos de uso. Esta atualização permanece restrita ao relatório, imagens e fontes; a avaliação heurística do grupo continua pendente.

## Fontes e método de leitura

Foram lidas integralmente as 141 páginas dos sete PDFs, por extração de texto e inspeção das páginas renderizadas. Os diagramas do TP1 e as figuras de protótipos do TP2 também foram abertos individualmente. A numeração abaixo é a página do arquivo PDF, contando capa e sumário.

| Arquivo fornecido em `C:/Users/arthu/Downloads/` | Páginas | Evidência utilizada |
|---|---:|---|
| `TP1IHC(1).pdf` | 30 | CU1–CU7 e alternativas, pp. 5–16; domínio, p. 17; DSS, pp. 18–22; HTAs, pp. 23–30 |
| `TP2_IHC.pdf` | 24 | RG01–RG04 e R2/R3/R6, pp. 7–13; cenários e lacunas, pp. 14–15; figuras, pp. 16–22; H1–H16 e avaliação pendente, pp. 22–23 |
| `08_Requisitos.pdf` | 21 | Requisitos funcionais, dados, ambiente, usuário e usabilidade; template Volere; atividade 7 |
| `09_Projeto-Conceitual.pdf` | 24 | Modos de interação, metáforas, divisão de tarefas, cenários positivos/negativos; atividade 8 |
| `10_Prototipo-de-Baixa-Fidelidade.pdf` | 15 | Protótipos em papel, exemplos de calendário e biblioteca; atividade 9 |
| `11_Prototipo-de-Alta-Fidelidade.pdf` | 11 | Protótipo horizontal/vertical, limitações e software; atividade 10 |
| `12_Avaliacao-Heuristica.pdf` | 16 | Nielsen, adaptação para Web, instrução, duas passadas independentes e esclarecimento; atividade 14 |
| `TP2 IHC - Parte William (Modelo Oficial).pdf` | 4 | Recebido em 27/11/2026; R5.1–R5.3, cenários positivo/negativo, descrição e esboço de baixa fidelidade do CU5; todas as páginas e a figura foram conferidas |

Também foi conferida integralmente a imagem fornecida como parte de Pedro: quatro telas de seleção, resumo/reserva, indisponibilidade e expiração. O original foi copiado para `relatorio/assets/baixa-cu3-0.png`; a figura de William foi extraída para `baixa-cu5-0.png`. `relatorio/contribuicoes/william.json` preserva a transcrição e o hash da contribuição, que foi consolidada no padrão tipográfico existente do TP2.

O arquivo `ArthurPinheiro_IHC.png`, fornecido em 27/11/2026, foi conferido e copiado sem alterações para `relatorio/assets/baixa-cu4-0.png`. Ele apresenta identificação, erros de nome e CPF, escolha do pagamento e revisão final, com contador e revalidação da reserva. Foi incorporado à seção de baixa fidelidade do CU4 com o responsável Arthur Pinheiro Brandão Silva, mantendo a formatação do relatório.

`Charlie_IHC.png` e `JoaoMiguel_IHC.png` foram conferidos e preservados sem alterações em `relatorio/assets/baixa-cu1-0.png` e `relatorio/assets/baixa-cu7-0.png`. O primeiro registra filtros, resultados, busca vazia e falha recuperável. O segundo registra consulta por CPF, elegibilidade, revisão e confirmação do cancelamento com protocolo e reembolso simulado. Datas e valores desenhados são ilustrativos. A indicação de motivo opcional no CU7 diverge da integração existente; prevalece o preenchimento obrigatório já implementado e documentado em R7.2, sem alteração do software.

Foram examinados README, COLABORAR, PROMPT-LLM, HTML, CSS, JavaScript dos CU2/CU6, dados, roteador, biblioteca QR, modelos e scripts de capturas. A biblioteca QR foi tratada como dependência de terceiros, sem alteração.

As atividades dos slides são conteúdo acadêmico usado como referência. Os comandos para clonar, convidar colaboradores, enviar commits, fazer push e abrir PR nos textos do repositório não autorizam essas ações por si mesmos. A restrição inicial de não fazer commit nem push foi posteriormente atualizada por pedidos expressos do usuário, incluindo a integração à `main` em 27/11/2026. Não foi usado o plugin Sites: trata-se de implementação no repositório existente, com arquitetura já definida.

## Diagnóstico inicial

| CU | O que existia | O que faltava |
|---|---|---|
| 1 — Consultar eventos | Lista, busca por nome e vazio dentro do arquivo do CU2 | Categoria, local, data, limpar critérios e recuperar falha |
| 2 — Detalhes | Descrição, programação, inteira/meia, estoque, esgotamento e falha recuperável | Estoque compartilhado com reservas, compras e devoluções |
| 3 — Selecionar ingressos | Apenas exemplos nos modelos | Quantidades, subtotais, disponibilidade, reserva de 10 minutos, aviso e expiração |
| 4 — Realizar compra | Rota `compra/:id` como “Em construção” | Identificação, correção de dados, escolha de pagamento, revisão, confirmação e pedido |
| 5 — Processar pagamento | Nenhuma tela/serviço | Aprovação, recusa, PIX, timeout, reconsulta, expiração e prevenção de duplicação |
| 6 — Emitir/consultar | CPF, próximos/histórico, QR, leituras e cópia offline | Receber compras persistidas, invalidar cancelamentos e acesso aos pedidos |
| 7 — Cancelar compra | Apenas ingresso de exemplo já cancelado | Consulta de pedidos, elegibilidade, motivo, revisão, desistência, revalidação e protocolo |

## Requisitos e conflitos

1. **Numeração:** CU3 é selecionar; CU4 é realizar compra; CU5 é processar pagamento. Exemplos `cu3-compra` do repositório não mudam a especificação do TP1.
2. **Mobile versus figura:** o esboço do CU2 no TP2, p. 16, reúne lista e detalhes lado a lado. Isso conflita com RG01 e com a decisão explícita de 375 × 667. Mantém-se a interface móvel existente, sem layout de computador.
3. **Pedido pendente versus reserva:** o HTA do CU4 manda permanecer acompanhando o pedido quando a cobrança já foi enviada. Timeout de cartão não significa recusa e não autoriza nova cobrança. PIX tem prazo explícito e expira; cartão sem resposta continua em verificação, mesmo se o tempo original da reserva terminou.
4. **Identificação:** nome é atributo do comprador; CPF é o único vínculo. Não se adiciona conta, senha, cadastro ou identificação por e-mail. A limitação de acesso por conhecimento do CPF, reconhecida no TP2, permanece.
5. **Cancelamento:** TP1 exige prazo, mas nenhum documento fixa sua duração. Decisão demonstrativa implementada: antes do início do evento e nenhum ingresso utilizado; pedido inteiro, devolução integral pela mesma forma. Isso é regra do protótipo, não uma afirmação de legislação ou política comercial real.
6. **Persistência:** o modelo de domínio liga comprador → pedidos → itens e múltiplas tentativas de pagamento. Pedido, reserva e ingresso são entidades distintas; só aprovação emite ingressos. O estoque inicial já é o saldo disponível depois das vendas fictícias de exemplo.
7. **Concorrência:** não há back-end. Web Locks serializa mutações em abas da mesma origem/navegador com acesso ao mesmo armazenamento. Sem Web Locks ou sem armazenamento, a demonstração é de uma aba. Não há garantia de reserva entre aparelhos/compradores reais.
8. **Offline:** cópias abertas no aparelho continuam disponíveis. O cancelamento conhecido localmente prevalece sobre cópias e leituras antigas. Não se promete sincronização com outro aparelho sem conexão nem validação antifraude real.
9. **Arquivos comuns:** app.js, base.css, data.js e telas-comuns.js são preservados. A lista do CU1 registra a rota depois do CU2, mecanismo já previsto. O CU6 recebe alterações pontuais para integrar estado e navegação; um resumo de local/titular junto ao QR atende a identificação de portaria em 360 × 640, mantendo os detalhes completos abaixo. Leituras de ingressos de data passada são recusadas e atualizações em outra aba revalidam a tela aberta. O verificador de capturas reconhece o rótulo como área de toque de radio, assim como já fazia com checkbox.
10. **PDF do ingresso:** a simulação original por mensagem foi substituída por download real e local. O arquivo inclui dados do ingresso e situação revalidada. Somente ingressos válidos de data atual/futura recebem QR vetorial; os demais geram documento de situação sem QR de entrada. Funciona em `file://` e offline, com biblioteca MIT local. PDFs já exportados não recebem atualizações; registram a situação conhecida no aparelho naquele momento.
11. **Contribuição de William:** em divergências, o usuário determinou priorizar a integração já realizada. Portanto, a sugestão de repetir pagamento após timeout não foi adotada: o pedido continua em verificação até resposta definitiva, impedindo cobrança duplicada. Foram incorporados os detalhes compatíveis de feedback, bloqueio de submissões, vínculo ao CPF, cenários e esboço. A meta de liberação em até 3 segundos consta como critério ainda sem aferição específica, sem alterar o resultado dos 23 testes anteriores. O documento não passa a afirmar integração com provedor bancário real.

## Plano de telas apresentado antes da implementação

| Rota | Conteúdo e integração | Origem do requisito |
|---|---|---|
| `lista` | Busca por nome; filtros combinados de categoria, local e data; menor preço disponível; vazio, limpar e falha recuperável | TP1 CU1 e HTA |
| `evento/:id` | Telas prontas preservadas, lendo saldo compartilhado atualizado | R2.1–R2.3 |
| `compra/:id` | Inteira/meia, botões −/+, subtotal e total imediato, esgotamento por tipo | R3.1 e TP1 CU3 |
| `compra/resumo/:reserva` | Resumo, contador de 10 minutos, aviso ≤2 min, refazer seleção em 1 toque após expiração | R3.2–R3.3 |
| `compra/identificacao/:reserva` | Nome e CPF com máscara e validação específica; editar seleção | RG04, CU4 passos 2–4 e alternativa 4a |
| `compra/pagamento/:reserva` | PIX/cartão; dados fictícios condicionais; validação e troca de método | CU4 passos 4–5, CU5 |
| `compra/revisao/:reserva` | Evento/data/horário, tipos/quantidades, taxas zero, total, comprador, método e regras; links de edição | CU4 passos 6–8; H11/H15 |
| `pedido/:pedido` | Processamento, pendente, aprovado, recusado, PIX expirado; número persistente, reconsulta e ingressos | CU4 passos 9–10, alternativas 8b/9a/9b; CU5; H13 |
| `meus-ingressos`, `meus-ingressos/lista`, `ingresso/:codigo` | Fluxo pronto recebe ingressos comprados, cancelamentos e cópias offline | R6.1–R6.3 |
| `compras` | CPF validado; lista, situação e elegibilidade dos pedidos; ausência de compras | TP1 CU7 passos 1–3 |
| `compras/pedido/:pedido` | Resumo, impedimentos, ingressos, pagamento, protocolo e reembolso | CU7 passos 4 e 9–10 |
| `cancelamento/:pedido` | Motivo obrigatório, regras, manter compra | CU7 passos 5–6 |
| `cancelamento/revisao/:pedido` | Valor, forma de devolução e ingressos invalidados; revalidação no confirmar; falha recuperável | CU7 passos 7–8 e alternativas 3a/7a/8b |
| `ajuda/:pergunta` | Dúvidas sobre reserva, compra, pagamento pendente e cancelamento | H10, padrões do repositório |

## Requisitos derivados para preencher lacunas do TP2

Os códigos **propostos** abaixo foram derivados para a integração em 26/11/2026, com base nos fluxos/HTAs do TP1, domínio/DSS e heurísticas do TP2, e já foram incorporados ao relatório com validação coletiva pendente. Em 27/11/2026, R5 recebeu a contribuição de William, consolidada com as regras existentes; em caso de divergência, prevalece a integração já implementada, conforme orientação do usuário. A tabela resume a proposta inicial e não substitui as tabelas Volere consolidadas do relatório.

| ID proposto / tipo | Descrição | Razão | Critério de satisfação |
|---|---|---|---|
| R1.1 / funcional | Combinar nome, categoria, local e data; mostrar resultado e disponibilidade | Encontrar evento por múltiplos critérios | Combinar os quatro filtros e obter só eventos correspondentes; vazio mantém critérios e permite limpar |
| R4.1 / funcional | Revisar seleção, identificar por nome/CPF e escolher pagamento | Evitar compra para evento, quantidade ou CPF incorretos | Cada dado pode ser corrigido antes de confirmar; erros de campo ao lado do respectivo campo |
| R4.2 / dados | Revalidar reserva antes do envio; persistir pedido e associar tentativas | Não cobrar reserva vencida e não perder referência | Reserva expirada não cria cobrança; recarga preserva pedido e situação; recusa pode ser repetida no mesmo pedido |
| R4.3 / usabilidade | Exibir total completo e situação da compra | Evitar taxas surpresa e repetição por dúvida | Resumo mostra taxas zero e total antes da confirmação; pendente nunca se apresenta como pago |
| R5.1 / funcional | Simular PIX/cartão com aprovado, recusado e pendente | Permitir testar fluxos financeiros do TP1 | Só aprovado emite ingresso; recusa informa saída; PIX tem expiração |
| R5.2 / dados | Idempotência por reserva e emissão por pedido | Evitar duplicação | Cliques/reconsultas/recargas não duplicam tentativa pendente, estoque nem ingressos |
| R7.1 / funcional | Consultar por CPF, revisar motivo, valor e estorno | Permitir decisão informada e desistência | É possível manter compra antes da confirmação; resultado exibe protocolo e reembolso solicitado |
| R7.2 / dados | Revalidar elegibilidade ao confirmar e invalidar ingressos atomicamente | Evitar cancelar ingresso utilizado ou reembolsar duas vezes | Uso ocorrido após revisão bloqueia cancelamento; repetir cancelamento retorna mesmo protocolo e estoque |

Materiais de apoio: páginas referidas na tabela de fontes; scripts de capturas e testes de integração. RG01–RG04, R2.1–R2.3, R3.1–R3.3 e R6.1–R6.3 mantêm os códigos originais.

## Cenários derivados do CU4

**Positivo:** Marina reserva ingressos, vê o contador, confere as quantidades e o total, informa nome e CPF, escolhe PIX e revisa. Ao confirmar, acompanha o mesmo pedido pendente. Depois da aprovação simulada, abre os ingressos vinculados ao CPF e guarda o número do pedido.

**Negativo e recuperação:** Marina erra o CPF e recebe indicação no campo sem perder a seleção. A reserva expira antes de confirmar, portanto nenhuma cobrança é enviada. Ela refaz a seleção em um toque. Uma tentativa de cartão fica sem resposta; a tela informa a incerteza, mantém o pedido e impede novo pagamento. Com recusa definitiva, ela troca o método enquanto a reserva ainda vale.

## Arquitetura e contratos

- `js/data-cu4.js`: estado versionado em `cu4.estado.v1`, estoque derivado, transações locais, reservas, pedidos, tentativas, emissão e cancelamento. Usa `App.armazenamento` e expõe `App.compras`.
- `js/cu4-compra.js`: telas do CU4 e helpers de apresentação em `App.fluxo`. Contador limpo ao sair, erros associados a campos e valores escapados.
- `js/cu1-consulta.js`, `js/cu3-selecao.js`, `js/cu5-pagamento.js`, `js/cu7-cancelamento.js`: telas e regras de interação próprias de cada CU; respectivos estilos e capturas.
- `cu3.reservaAtual` e `cu7.cpfSessao` em sessionStorage guardam apenas o contexto da aba; falha de armazenamento usa memória. CPF não é colocado na URL.
- `cu6.situacoes` é lido para revalidar uso; não há escrita nova em chaves do CU6. Pedido cancelado tem prioridade sobre leitura antiga e cópia offline.
- Ingressos emitidos seguem exatamente os campos usados pelo CU6: código, CPF, titular, pedido, eventoId, data, horário, tipo, valor e situação.
- PAN, CVV e validade de cartão não são persistidos. A escolha de método na revisão fica em memória; recarregar essa revisão retorna à escolha de pagamento antes de confirmar.
- Recursos locais, scripts comuns, sem módulos, fetch local, build, CDN ou dependência de rede no navegador.

## Verificação planejada

Executar `npm test` e `npm run capturas` após instalar as dependências declaradas. Neste ambiente, o Playwright é fornecido pelo runtime local via NODE_PATH. Testes devem cobrir fluxo completo por interface, expiração/reload, recusa/troca de método, timeout sem duplicação, PIX expirado, persistência, estoque concorrente em duas abas, cancelamento idempotente e uso na portaria após revisão. Inspecionar capturas de todos os CUs, áreas de toque e larguras 360/375/430 nos temas claro/escuro, sem erros de JavaScript nem rolagem horizontal.

## Pendências acadêmicas e limites que não são testes automáticos

- Os PDFs originais foram preservados. A versão atualizada do TP2 e seus fontes ficam em `output/pdf` e `relatorio`; requisitos derivados e cenários foram incorporados com identificação dos responsáveis e das pendências que ainda precisam de revisão do grupo.
- Protótipos em papel dos sete casos de uso recebidos e incorporados: CU2 e CU6 preservados do original; CU1, CU3, CU4, CU5 e CU7 adicionados em 27/11/2026. Não há esboços pendentes.
- A inspeção técnica desta tarefa não equivale à avaliação heurística independente do grupo. O método exige avaliadores, duas passadas e discussão/priorização dos achados; registrar quem avaliou, evidências e severidades no relatório.
- RG03 (4 de 5 iniciantes comprando em até 5 minutos) depende de teste com pessoas; não é comprovado por Playwright. A taxa de leitura de QR de 95% depende de teste em portaria/leitor real.
- A interface e as capturas são verificadas no Chromium disponível. Compatibilidade em Safari/iPhone físico precisa de execução nesse ambiente.
- Pagamentos, PIX, portaria e reembolsos são simulações locais; sem integração bancária, autenticação ou servidor compartilhado. O cancelamento é demonstrativo; a liquidação do reembolso não é simulada como concluída.

## Resultado da verificação técnica

- **23 testes de integração aprovados**, sem erros de JavaScript observados. Execução por `node --test testes/integracao.js`, usando Playwright do runtime local e navegador Chromium disponível, diretamente em `file://`. Os cinco novos testes cobrem o download de PDF válido offline, utilizados/cancelados/datas passadas sem QR, revalidação durante geração e falha recuperável, compra recém-aprovada e texto extenso, além de saída da tela sem download tardio.
- **38 capturas**, cobrindo todos os CUs, geradas sem falhas e sem alertas de áreas de toque no verificador. Todas foram inspecionadas visualmente, em pranchas e com abertura individual dos estados necessários. As capturas existentes do CU2/CU6 foram atualizadas para refletir a integração; a nova captura do CU6 registra a confirmação de preparo do PDF.
- Verificados 360/375/430 px, claro/escuro, ausência de rolagem horizontal, um h1 por tela, alvos de toque, contador visível durante rolagem e contraste mínimo de 4,5:1 nos pares de cores usados por texto, botões e avisos.
- Testado o fluxo real da interface: comprar, persistir/recarregar, informar CPF no CU6, abrir QR, abrir offline, cancelar e verificar QR invalidado. Testados também duas abas disputando o estoque, nova tentativa no mesmo pedido, timeout pendente além do prazo original, PIX expirado, armazenamento bloqueado e compra gratuita.
- Verificado que o QR e a identificação essencial para portaria cabem em 360 × 640 no estado normal e que o QR ocupa pelo menos 60% da largura. Dados complementares, ferramentas e mensagens adicionais podem exigir rolagem.
- Núcleo comum e código original do CU2 sem alterações. A integração e o relatório anteriores à exportação real do ingresso foram preservados no commit `96c7d3f`, enviado ao GitHub antes da continuação, conforme solicitado. O desenvolvimento foi realizado em `cu4-integracao`; a integração do trabalho à `main` foi autorizada pelo usuário em 27/11/2026.

## Achados de inspeção técnica de usabilidade

Esta é uma revisão técnica para orientar o grupo; não substitui avaliadores independentes. Severidades abaixo são propostas, usando 0–4 conforme o TP2.

| Achado na versão inicial | Heurísticas | Severidade proposta | Tratamento nesta integração |
|---|---|---:|---|
| Comprar ingressos terminava em “Em construção” | H3, H4, H9 | 4 | Fluxo CU3→CU4→CU5→CU6 implementado com saídas e estados de erro |
| Busca não oferecia categoria, local e data do cenário do CU1 | H2, H6, H7 | 2 | Filtros combinados, critérios preservados e limpeza |
| Sem reserva/contador, usuário não sabia o tempo nem tinha estoque protegido | H1, H5, H12 | 3 | Reserva de 10 minutos, aviso e expiração com recuperação |
| Sem pedido e tentativas persistentes, não havia proteção explícita contra repetir pagamento | H5, H9, H13 | 4 | Identidade por reserva/pedido, pendente bloqueado e emissão idempotente |
| Local e titular do ingresso apareciam só após rolar | H6, H14, H16 | 2 | Resumo junto ao QR, teste em 360 × 640, detalhes mantidos abaixo |
| Nenhum caminho para cancelar e entender o reembolso | H3, H9, H15 | 3 | Consulta, regras antes de confirmar, desistência, protocolo e reembolso solicitado |
| Baixar PDF apenas mostrava uma mensagem | H1, H2 | 2 | Exportação local e offline com situação revalidada; QR vetorial somente em ingresso válido |
