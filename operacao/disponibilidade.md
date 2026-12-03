# Disponibilidade do cardápio

1. Na conta Google da Arena, crie uma planilha privada chamada **Disponibilidade do Cardápio**.
2. Abra **Extensões → Apps Script**, substitua o código inicial pelo conteúdo de [disponibilidade.gs](disponibilidade.gs), salve e execute `sincronizarCardapio`. Autorize o acesso solicitado. A aba **Disponibilidade** será preenchida a partir do cardápio público.
3. No Apps Script, abra **Implantar → Nova implantação → App da Web**, execute como **Eu** e selecione **Qualquer pessoa** para acesso ao aplicativo. Copie o link que termina em `/exec`. A planilha permanece privada. O aplicativo só retorna os códigos dos itens esgotados.
4. Envie o link `/exec` ao responsável pelo site para preencher `data-stock-endpoint` em `cardapio/index.html`. Compartilhe a planilha como editora apenas com a equipe. A coluna **Esgotado** é a única aberta à edição da equipe.

Marque a caixa quando o item acabar e desmarque quando ele voltar. O cardápio consulta a disponibilidade ao abrir, ao voltar para a aba e a cada minuto enquanto estiver aberto. Execute `sincronizarCardapio` novamente quando houver novos itens. As marcações existentes são mantidas. Se o nome ou o preço de um item mudar, ajuste a célula correspondente com a conta proprietária e preserve seu ID.
