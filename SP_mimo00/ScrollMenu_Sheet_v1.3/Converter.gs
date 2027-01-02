// 두 시트에서 동일한 파일을 사용합니다. 이 프로젝트의 onOpen은 하나만 둡니다.
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('채팅 변환기')
    .addItem('팬더티비', 'openPandaConverter')
    .addItem('SOOP', 'openSoopConverter')
    .addToUi();
  if (typeof cpCreateMenu === 'function') cpCreateMenu();
  if (typeof checkMenuConnection === 'function')
    ui.createMenu('메뉴판').addItem('연동 확인','checkMenuConnection').addToUi();
}

function openPandaConverter() { openConverter_('panda'); }
function openSoopConverter() { openConverter_('soop'); }

function converterSelection(platform) {
  if (!['panda','soop'].includes(platform)) throw Error('플랫폼을 확인하세요.');
  const list = SpreadsheetApp.getActive().getActiveRangeList();
  const ranges = list ? list.getRanges() : [];
  if (ranges.length !== 1) throw Error('연속된 범위 하나를 선택하세요.');
  const r = ranges[0], sheet = r.getSheet();
  if (sheet.getName() !== '챗봇') throw Error('챗봇 시트에서 사용할 영역을 선택하세요.');
  if (platform === 'panda' && r.getNumColumns() > 2)
    throw Error('팬더티비는 1열 또는 2열을 선택하세요.');
  const count = Math.min(r.getLastRow(), sheet.getLastRow()) - r.getRow() + 1;
  if (count < 1) throw Error('빈 영역입니다.');
  const block = sheet.getRange(r.getRow(), r.getColumn(), count, r.getNumColumns());
  const rows = block.getDisplayValues();
  if (!rows.some(row => row.some(v => v.trim()))) throw Error('빈 영역입니다.');
  return {rows, range:block.getA1Notation()};
}

function openConverter_(platform) {
  const ui = SpreadsheetApp.getUi();
  const panda = platform === 'panda';
  try {
    const data = {platform, rows:[], range:'', prefs:null};
    if (panda) {
      Object.assign(data, converterSelection(platform));
      data.prefs = PropertiesService.getUserProperties().getProperty('pandaChatV11');
    }
    const tpl = HtmlService.createTemplateFromFile('Converter_UI');
    tpl.isPanda = panda;
    tpl.payload = Utilities.base64Encode(JSON.stringify(data), Utilities.Charset.UTF_8);
    const view = tpl.evaluate().setWidth(panda ? 1090 : 940).setHeight(680);
    if (panda) ui.showModalDialog(view, '채팅 변환기 · 팬더티비');
    else ui.showModelessDialog(view, '채팅 변환기 · SOOP');
  } catch (error) { ui.alert(error.message || String(error)); }
}

function converterSavePrefs(prefs) {
  PropertiesService.getUserProperties().setProperty('pandaChatV11', JSON.stringify(prefs));
}
