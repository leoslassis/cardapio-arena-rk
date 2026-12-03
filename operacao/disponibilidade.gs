const CARDAPIO_URL = 'https://arenarkitaquera.com.br/cardapio/';
const ABA_DISPONIBILIDADE = 'Disponibilidade';
const CHAVE_PLANILHA = 'PLANILHA_DISPONIBILIDADE';
const CABECALHO = ['Esgotado', 'Item', 'Categoria', 'Valor', 'ID'];
const PADRAO_ID = /^[a-z0-9-]+--[a-z0-9-]+$/;

function sincronizarCardapio() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  if (!planilha) throw new Error('Abra o Apps Script a partir da planilha da Arena.');

  const resposta = UrlFetchApp.fetch(CARDAPIO_URL + '?disponibilidade=' + Date.now());
  const itens = lerItens(resposta.getContentText());
  if (!itens.length) throw new Error('O catálogo de disponibilidade ainda não está no ar.');

  const aba = planilha.getSheetByName(ABA_DISPONIBILIDADE) || planilha.insertSheet(ABA_DISPONIBILIDADE);
  const ultimaLinha = aba.getLastRow();
  if (ultimaLinha && aba.getRange(1, 1, 1, 5).getValues()[0].join('|') !== CABECALHO.join('|')) {
    throw new Error('Já existe uma aba Disponibilidade com outro formato.');
  }
  const ids = new Set(ultimaLinha > 1 ? aba.getRange(2, 5, ultimaLinha - 1, 1).getValues().flat() : []);
  const novos = itens.filter(item => !ids.has(item[4]));
  if (!ultimaLinha) aba.getRange(1, 1, 1, 5).setValues([CABECALHO]);
  if (novos.length) {
    const inicio = aba.getLastRow() + 1;
    const fim = inicio + novos.length - 1;
    if (fim > aba.getMaxRows()) aba.insertRowsAfter(aba.getMaxRows(), fim - aba.getMaxRows());
    aba.getRange(inicio, 1, novos.length, 5).setValues(novos);
    aba.getRange(inicio, 1, novos.length, 1).insertCheckboxes();
  }

  aba.setFrozenRows(1);
  aba.setColumnWidth(1, 100);
  aba.setColumnWidth(2, 230);
  aba.setColumnWidth(3, 150);
  aba.setColumnWidth(4, 90);
  aba.hideColumns(5);
  const descricao = 'Arena RK — editar apenas Esgotado';
  const protecao = aba.getProtections(SpreadsheetApp.ProtectionType.SHEET)
    .find(item => item.getDescription() === descricao) || aba.protect().setDescription(descricao);
  protecao.setUnprotectedRanges([aba.getRange(2, 1, aba.getMaxRows() - 1, 1)]);
  protecao.addEditor(Session.getEffectiveUser());
  protecao.removeEditors(protecao.getEditors().filter(editor => editor.getEmail() !== Session.getEffectiveUser().getEmail()));
  if (protecao.canDomainEdit()) protecao.setDomainEdit(false);

  PropertiesService.getScriptProperties().setProperty(CHAVE_PLANILHA, planilha.getId());
}

function doGet() {
  let resultado = { ok: false };
  try {
    const id = PropertiesService.getScriptProperties().getProperty(CHAVE_PLANILHA);
    const aba = SpreadsheetApp.openById(id).getSheetByName(ABA_DISPONIBILIDADE);
    const total = aba.getLastRow() - 1;
    const marcados = total > 0 ? aba.getRange(2, 1, total, 5).getValues() : [];
    resultado = {
      ok: true,
      soldOut: marcados.filter(([esgotado, , , , itemId]) => esgotado === true && PADRAO_ID.test(itemId))
        .map(row => row[4]),
    };
  } catch (erro) {
    console.error(erro.message);
  }
  return ContentService.createTextOutput(JSON.stringify(resultado)).setMimeType(ContentService.MimeType.JSON);
}

function lerItens(html) {
  const itens = [];
  for (const [, trecho] of html.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/g)) {
    const titulo = trecho.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
    if (!titulo) continue;
    const categoria = texto(titulo[1].replace(/<span\b[^>]*>[\s\S]*?<\/span>/g, ''));
    for (const [, id, artigo] of trecho.matchAll(/<article\b[^>]*\bdata-item-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)) {
      const nome = artigo.match(/<h3>([^<]+)<\/h3>/);
      const valor = artigo.match(/<strong>([^<]+)<\/strong>/);
      if (nome && valor && PADRAO_ID.test(id)) itens.push([false, texto(nome[1]), categoria, texto(valor[1]), id]);
    }
  }
  if (new Set(itens.map(item => item[4])).size !== itens.length) throw new Error('IDs de produtos duplicados.');
  return itens;
}

function texto(valor) {
  const entidades = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
  return valor.replace(/&(amp|quot|apos|lt|gt|nbsp|#39);/g, (_, chave) => chave === '#39' ? "'" : entidades[chave]).trim();
}
