# Como colaborar no protótipo

## Resumo (leia isto primeiro)

Cada caso de uso fica em arquivos próprios: `js/cuN-*.js`, `css/cuN-*.css`, `js/data-cuN.js` e `capturas/cuN.js`. Para ligar a sua parte, basta acrescentar as tags no `index.html`. Registre as suas telas com `App.rota('nome/:param', render)` e monte-as só com as classes do `css/base.css` (`.botao`, `.secao`, `.aviso`, `.selo`, `.campo`…). Assim o cabeçalho, o link Ajuda, a área de toque de 44 px e o contraste de 4,5:1 continuam iguais em todas as telas. Não use `import`, CDN nem build: o protótipo precisa abrir com duplo clique e funcionar sem internet. Use os eventos de `App.dados.eventos` em vez de inventar outros. Toda chave de localStorage começa com `cuN.`. Os textos ficam em português do Brasil ("usuário", nunca "utilizador"). Não há login: a identificação é só pelo CPF, e existem só dois tipos de ingresso, inteira e meia-entrada. Mudanças em `app.js`, `base.css`, `data.js` ou `telas-comuns.js` precisam ser combinadas com o grupo. Trabalhe num branch `cuN-nome`, rode `npm run capturas` e abra um pull request.

## Passo a passo

1. **Acesso:** peça ao dono do repositório para adicionar você como colaborador. Ele roda `gh api -X PUT repos/arthurcunha09/ingressos-ihc/collaborators/SEU_USUARIO`, e você aceita o convite que chega por e-mail.
2. **Clonar e criar o branch:**
   ```powershell
   git clone https://github.com/arthurcunha09/ingressos-ihc.git
   ```
   ```powershell
   cd ingressos-ihc; git checkout -b cu3-compra
   ```
3. **Copiar os modelos:** `modelos/cuN-modelo.js` → `js/cu3-compra.js`, e `modelos/capturas-cuN.js` → `capturas/cu3.js`. Crie `css/cu3-compra.css` se precisar de estilos próprios.
4. **Ligar no `index.html`:** acrescente as suas tags no bloco marcado "CU3, CU4…". O seu `<script>` fica **depois** dos comuns.
5. **Testar:** abra o `index.html` com duplo clique, no modo celular 375 × 667, nos temas claro e escuro.
6. **Capturar:** `npm install` (uma vez) e `npm run capturas`. O script avisa no terminal quando algum botão tem área de toque menor que 44 × 44 px.
7. **Enviar:** faça o commit em português e `git push -u origin cu3-compra`, depois abra o pull request com `gh pr create` ou pelo site. O dono revisa e faz o merge.
8. **Manter atualizado:** antes de continuar a trabalhar, rode `git pull origin main`.

## Regras do projeto (vêm do TP1 — não mudam)

- Exclusivamente mobile: viewport de 375 × 667. Não faça layout de computador.
- Não existe login nem cadastro: a identificação é só pelo CPF (use `App.cpf.valido`, `App.cpf.formatar`, `App.cpf.limpar`).
- Dois tipos de ingresso: **inteira** e **meia-entrada**.
- Todo texto em português do Brasil, sempre "usuário".
- Cabeçalho igual em todas as telas (Voltar, logo, Ajuda, Meus ingressos). Ele já é montado pelo `app.js`: não crie outro.
- Botões e links com área de toque de pelo menos 44 × 44 px e texto com contraste de pelo menos 4,5:1.
- Link "Ajuda" visível em todas as telas (já está no cabeçalho). Para perguntas do seu caso de uso, use `App.ajuda.perguntas.push(...)`.

## O que já existe para você usar

| Recurso | Uso |
|---|---|
| `App.rota(padrao, render, { titulo, voltarPara })` | registra uma tela; `render(params, tela)` preenche `tela` e pode devolver uma função de limpeza |
| `App.ir('rota')`, `App.ir('rota', { substituir: true })` | navega (substituir = não cria entrada no histórico) |
| `App.dados.eventos`, `App.dados.buscarEvento(id)` | os 6 eventos comuns |
| `App.dados.ingressos` | ingressos de exemplo (CU6); a compra pode fazer `push` de novos no mesmo formato |
| `App.simularRequisicao(fn, ms)` | simula uma chamada ao servidor (Promise) |
| `App.armazenamento.ler/gravar/remover` | localStorage com try/catch |
| `App.util.preco`, `dataCurta`, `dataLonga`, `dataRelativa`, `horaAgora`, `escapar` | formatação |
| `App.icone(nome)` | ícones SVG (voltar, ingresso, ajuda, calendario, relogio, local, alerta, erro, ok, busca, download, sol, offline, pessoa, ferramenta, obras) |
| `App.toast(mensagem)` | mensagem rápida |
| Classes CSS | `.titulo-tela`, `.subtitulo`, `.secao`, `.botao`, `.botao--secundario`, `.botao--bloco`, `.grupo-botoes`, `.aviso` (`--erro`, `--sucesso`, `--info`), `.selo` (`--sucesso`, `--erro`, `--hoje`), `.campo`, `.campo__erro`, `.checkbox`, `.carregando`, `.estado-vazio`, `.ferramentas-teste` |

## Rotas já ocupadas

`lista`, `evento/:id` (CU2) · `meus-ingressos`, `meus-ingressos/lista`, `ingresso/:codigo` (CU6) · `ajuda`, `ajuda/:pergunta`, `em-construcao`, `nao-encontrada`, `compra/:id` (comuns).

A rota **`compra/:id`** hoje mostra "Em construção". É para lá que o botão "Comprar ingressos" dos detalhes do evento leva. O colega da compra registra a mesma rota no arquivo dele, e a tela dele passa a valer, porque é carregada depois. Se precisar de outra rota de entrada, combine com o grupo.

## Simulações de teste

Coloque botões de simulação (falhas, leituras, sem internet…) dentro de
`<details class="ferramentas-teste"><summary>Ferramentas do protótipo</summary>…</details>`, no fim da tela, como nas telas do CU2 e do CU6.
