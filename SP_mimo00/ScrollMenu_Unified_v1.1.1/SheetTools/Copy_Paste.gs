const CP_CONFIG = {
  SHEET_NAME:'챗봇', MENU_NAME:'챗봇가로', MENU_ITEM:'2열 변환 붙여넣기',
  DIALOG_WIDTH:480, DIALOG_HEIGHT:680, PREVIEW_ROWS:10, MODE_KEY:'CP_LAST_WRITE_MODE'
};

// 설치된 변환기만 메뉴에 등록합니다.
function onOpen() {
  cpCreateMenu();
  if (typeof pandaChatMenu === 'function') pandaChatMenu();
  if (typeof soopMenu === 'function') {
    soopMenu();
    if (typeof checkSoopMenu === 'function')
      SpreadsheetApp.getUi().createMenu('숲 메뉴판').addItem('기존 시트 연동 확인','checkSoopMenu').addToUi();
  }
}

function cpCreateMenu() {
  SpreadsheetApp.getUi().createMenu(CP_CONFIG.MENU_NAME)
    .addItem(CP_CONFIG.MENU_ITEM,'copyToTwoColumns').addToUi();
}

function cpReadSource_(sheet, range) {
  const start = range.getRow();
  const end = Math.min(range.getLastRow(), sheet.getLastRow());
  if (end < start) return {values:[], displayValues:[]};
  const block = sheet.getRange(start,range.getColumn(),end-start+1,1);
  const values = block.getValues().flat();
  const displayValues = block.getDisplayValues().flat();
  while (values.length && String(values[values.length-1] ?? '').trim() === '') {
    values.pop();
    displayValues.pop();
  }
  return {values, displayValues};
}

function cpConvertValues_(values, mode, limit) {
  if (!['horizontal','vertical'].includes(mode)) throw Error('붙여넣기 방향을 확인하세요.');
  const rows = Math.ceil(values.length/2);
  return Array.from({length:Math.min(limit || rows,rows)}, (_,i) =>
    mode === 'horizontal' ? [values[2*i] ?? '',values[2*i+1] ?? ''] :
      [values[i] ?? '',values[i+rows] ?? '']);
}

function copyToTwoColumns() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const ui = SpreadsheetApp.getUi();
  if (sheet.getName() !== CP_CONFIG.SHEET_NAME) return ui.alert('챗봇 시트에서만 사용할 수 있습니다.');
  const list = sheet.getActiveRangeList();
  if (!list || list.getRanges().length !== 1) return ui.alert('연속된 한 영역을 선택하세요.');
  const range = sheet.getActiveRange();
  if (!range || range.getNumColumns() !== 1) return ui.alert('한 열만 선택하세요.');
  const source = cpReadSource_(sheet,range);
  const dataCount = source.values.length;
  if (!dataCount) return ui.alert('선택 영역에 데이터가 없습니다.');
  const data = {
    sheetId:sheet.getSheetId(), sourceRange:range.getA1Notation(),
    selectedRows:range.getNumRows(), dataCount, resultRows:Math.ceil(dataCount/2),
    removedRows:range.getNumRows()-dataCount,
    lastMode:PropertiesService.getUserProperties().getProperty(CP_CONFIG.MODE_KEY) || 'horizontal',
    maxRows:sheet.getMaxRows(), maxColumns:sheet.getMaxColumns(),
    horizontalPreview:cpConvertValues_(source.displayValues,'horizontal',CP_CONFIG.PREVIEW_ROWS),
    verticalPreview:cpConvertValues_(source.displayValues,'vertical',CP_CONFIG.PREVIEW_ROWS)
  };
  const template = HtmlService.createTemplateFromFile('Dialog');
  template.initialData = JSON.stringify(data).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  ui.showModalDialog(template.evaluate().setWidth(CP_CONFIG.DIALOG_WIDTH)
    .setHeight(CP_CONFIG.DIALOG_HEIGHT),CP_CONFIG.MENU_ITEM);
}

function cpExecutePaste(request) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(5000)) throw Error('다른 작업이 실행 중입니다. 잠시 후 다시 시도해주세요.');
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(CP_CONFIG.SHEET_NAME);
    if (!sheet || sheet.getSheetId() !== request.sheetId) throw Error('원본 시트를 확인하세요.');
    const address = String(request.address || '').trim().toUpperCase();
    if (!/^[A-Z]+[1-9]\d*$/.test(address)) throw Error('시작 셀 주소를 확인하세요. 예시 D3');
    const source = sheet.getRange(request.sourceRange);
    if (source.getNumColumns() !== 1 || source.getSheet().getSheetId() !== sheet.getSheetId())
      throw Error('챗봇 시트에서 한 열만 선택하세요.');
    const values = cpReadSource_(sheet,source).values;
    if (!values.length || values.length !== request.dataCount) throw Error('원본 개수가 변경되었습니다. 창을 다시 열어주세요.');
    const result = cpConvertValues_(values,request.mode);
    const target = sheet.getRange(address);
    const r = target.getRow(), c = target.getColumn(), end = r+result.length-1;
    if (end > sheet.getMaxRows() || c+1 > sheet.getMaxColumns()) throw Error('시트 범위를 초과합니다.');
    const dest = sheet.getRange(r,c,result.length,2);
    if (dest.isPartOfMerge()) throw Error('대상 셀 병합을 해제하세요.');
    const overlap = r <= source.getLastRow() && end >= source.getRow() &&
      c <= source.getLastColumn() && c+1 >= source.getColumn();
    const targetRange = dest.getA1Notation();
    if (request.overwrite !== true && (overlap || !dest.isBlank())) return {status:'confirm',targetRange,overlap};
    dest.setValues(result.map(row => row.map(v => typeof v === 'string' && v.startsWith('=') ? "'" + v : v)));
    SpreadsheetApp.flush();
    PropertiesService.getUserProperties().setProperty(CP_CONFIG.MODE_KEY,request.mode);
    ss.toast(targetRange+' / 2열 × '+result.length+'행',(request.mode === 'horizontal' ? '가로쓰기' : '세로쓰기')+' 붙여넣기 완료',4);
    return {status:'success',targetRange,resultRows:result.length};
  } finally {
    lock.releaseLock();
  }
}
