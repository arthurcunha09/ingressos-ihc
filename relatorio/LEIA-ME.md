# Relatório TP2 atualizado

O PDF final está em `output/pdf/TP2_IHC_atualizado.pdf`. O original em Downloads foi preservado.

## Conteúdo

- Capa e folha de rosto extraídas do TP2 original, sem redesenho.
- Corpo em A4, Times/Nimbus Roman, 12 pt, entrelinha de 1,5 e margens de 3 cm à esquerda e no topo e 2 cm à direita e na base.
- 13 requisitos originais preservados e 11 requisitos complementares em tabelas Volere. Os três requisitos R5 incorporam a contribuição de William, consolidada com a integração existente em 27/11/2026.
- Cenários positivos/negativos dos sete casos de uso, sete esboços (CU1 a CU7) e as 38 capturas disponíveis, incluindo o download real do PDF do ingresso.
- Responsáveis conforme TP1 em cada caso de uso e legenda; sumário, lista de figuras, verificação funcional, inspeção técnica preliminar e conclusão atualizados.
- Baixa fidelidade dos sete casos de uso documentada. Sessões de avaliação heurística independente e seus resultados continuam pendentes, assim como a validação coletiva das complementações.

Em 27/11/2026 foram incorporados o desenho fornecido de Pedro (CU3) e o conteúdo compatível da parte de William (CU5): requisitos, cenários e desenho. As imagens foram preservadas; o texto usa o padrão do TP2, sem importar a diagramação do documento de William. Em divergências, prevalece o comportamento já integrado: timeout mantém o pedido em verificação e bloqueia outra cobrança. A meta de liberação em até 3 segundos foi registrada sem afirmar uma medição ainda não realizada. Nenhum arquivo do software foi alterado nesta inclusão documental.

`contribuicoes/william.json` preserva a transcrição do documento recebido, sua identificação e hash, além da orientação de consolidação. As figuras recebidas ficam em `assets/baixa-cu3-0.png` e `assets/baixa-cu5-0.png`.

Também em 27/11/2026 foi incluído o desenho de Arthur Pinheiro Brandão Silva para CU4 (Realizar compra), com as telas de identificação, correção de dados, pagamento e revisão final. A imagem original recebida foi preservada em `assets/baixa-cu4-0.png`, acompanhada de descrição e legenda no padrão do TP2. Esta inclusão atualiza somente o relatório e seus fontes.

Na mesma data foram incluídos os desenhos de Charlie Magri Ferreira Brasil (CU1) e João Miguel Barros de Lacerda (CU7), preservados em `assets/baixa-cu1-0.png` e `assets/baixa-cu7-0.png`. Ambos receberam descrição e legenda no padrão do relatório. As datas e os valores ilustrativos dos desenhos não alteram os dados do software. No CU7, a indicação visual de motivo opcional foi preservada na imagem; o texto esclarece que a implementação integrada mantém o motivo obrigatório, priorizando as regras já adotadas.

## Fonte editável

`TP2_IHC.tex` é o fonte LaTeX consolidado. A pasta `assets` contém as figuras, os sete esboços e as páginas de abertura originais. É possível editar o `.tex` e recompilar sem ter o PDF original completo.

Na raiz do repositório ou do pacote de fontes:

```powershell
New-Item -ItemType Directory -Force output/pdf
tectonic --outdir output/pdf relatorio/TP2_IHC.tex
python relatorio/gerar_relatorio.py --finalizar
```

Tectonic precisa dos pacotes LaTeX da primeira compilação. A etapa `--finalizar` usa `pypdf` para acrescentar as páginas de abertura originais ao corpo recompilado. `TP2_IHC.pdf` é somente o corpo intermediário; entregue o arquivo com sufixo `_atualizado`.

`gerar_relatorio.py` também pode recriar o `.tex` e as pranchas a partir do conteúdo estruturado no próprio script e dos PNGs em `screenshots`. Essa etapa usa `pypdf`, `reportlab`, `Pillow` e o PDF original no caminho indicado por `ORIGINAL`. Executar sem `--finalizar` **sobrescreve** o `.tex`; portanto, para preservar uma edição manual do LaTeX, apenas compile o fonte existente e finalize.

`figuras.json` relaciona cada uma das 38 capturas aos recortes de visualização nas pranchas. As imagens do CU6 foram novamente capturadas após a exportação real do PDF; os recortes do relatório não alteram os PNGs. As telas altas são mostradas em vistas sequenciais, conservando o enquadramento móvel e o conteúdo.

O pacote `TP2_IHC_fontes.zip` inclui este diretório e as capturas necessárias à regeneração das figuras.
