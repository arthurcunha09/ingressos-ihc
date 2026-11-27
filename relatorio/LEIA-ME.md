# Relatório TP2 atualizado

O PDF final está em `output/pdf/TP2_IHC_atualizado.pdf`. O original em Downloads foi preservado.

## Conteúdo

- Capa e folha de rosto extraídas do TP2 original, sem redesenho.
- Corpo em A4, Times/Nimbus Roman, 12 pt, entrelinha de 1,5 e margens de 3 cm à esquerda e no topo e 2 cm à direita e na base.
- 13 requisitos originais preservados e 11 requisitos complementares derivados do TP1, em tabelas Volere.
- Cenários positivos/negativos dos sete casos de uso, dois esboços originais e as 38 capturas disponíveis, incluindo o download real do PDF do ingresso.
- Responsáveis conforme TP1 em cada caso de uso e legenda; sumário, lista de figuras, verificação funcional, inspeção técnica preliminar e conclusão atualizados.
- Esboços em papel ausentes e sessões de avaliação independente continuam explicitamente pendentes.

## Fonte editável

`TP2_IHC.tex` é o fonte LaTeX consolidado. A pasta `assets` contém as figuras, os dois esboços e as páginas de abertura originais. É possível editar o `.tex` e recompilar sem ter o PDF original completo.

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
