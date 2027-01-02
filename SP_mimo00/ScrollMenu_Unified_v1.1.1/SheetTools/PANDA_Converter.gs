function pandaChatMenu() {
  SpreadsheetApp.getUi().createMenu('팬더티비')
    .addItem('선택 영역 정렬 및 복사', 'pandaChatOpen').addToUi();
}

function pandaChatOpen() {
  const ss = SpreadsheetApp.getActive();
  const ui = SpreadsheetApp.getUi();
  const list = ss.getActiveRangeList();
  if (!list || list.getRanges().length !== 1)
    return ui.alert('연속된 범위 하나를 선택하세요.');
  const r = ss.getActiveRange();
  if (r.getSheet().getName() !== '챗봇' || r.getNumColumns() > 2)
    return ui.alert('챗봇 시트에서 1열 또는 2열 범위를 선택하세요.');
  const last = Math.min(r.getLastRow(), r.getSheet().getLastRow());
  if (last < r.getRow()) return ui.alert('빈 영역입니다.');
  const rows = r.getSheet().getRange(r.getRow(), r.getColumn(),
    last-r.getRow()+1, r.getNumColumns()).getDisplayValues();
  if (!rows.some(row => row.some(v => v.trim())))
    return ui.alert('빈 영역입니다.');
  const tpl = HtmlService.createTemplateFromFile('PANDA_Converter_UI');
  tpl.payload = Utilities.base64Encode(JSON.stringify({
    rows, range:r.getA1Notation(),
    prefs:PropertiesService.getUserProperties().getProperty('pandaChatV11')
  }), Utilities.Charset.UTF_8);
  ui.showModalDialog(tpl.evaluate().setWidth(1090).setHeight(680),'팬더티비  ·  채팅 정렬 1.1');
}

function pandaSavePrefs(prefs) {
  PropertiesService.getUserProperties().setProperty('pandaChatV11', JSON.stringify(prefs));
}
