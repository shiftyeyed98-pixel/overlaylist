/** 메뉴판 API — JSON / JSONP */
function doGet(e) {
  const params = (e && e.parameter) || {};
  const mode = String(params.mode || 'data').toLowerCase();
  const callback = String(params.callback || '').trim();
  if (callback && !/^[A-Za-z_$][0-9A-Za-z_$]{0,95}$/.test(callback)) {
    return menuApiOutput_({schema:'menu-l1-v2', editMode:true,
      error:'잘못된 callback 이름입니다.'}, '');
  }
  try {
    return menuApiOutput_(menuApiData_(mode), callback);
  } catch (error) {
    return menuApiOutput_({schema:'menu-l1-v2', editMode:true,
      error: String(error && error.message || error)}, callback);
  }
}

function menuApiData_(mode) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('연결된 스프레드시트를 찾을 수 없습니다.');
  const codeSheet = ss.getSheetByName('CODE');
  if (!codeSheet) throw new Error('CODE 시트를 찾을 수 없습니다.');

  const text = v => String(v == null ? '' : v).trim();
  const checked = v => v === true || text(v).toUpperCase() === 'TRUE';
  const editMode = checked(codeSheet.getRange('L1').getValue());
  const schema = 'menu-l1-v2';
  if (mode === 'status') return {schema, editMode};
  if (editMode) return {schema, editMode, locked:true};

  // A1 제목, B1 배경색, C1 반투명 설정을 읽고 기존 C열 기준 인덱스를 유지한다.
  const range = codeSheet.getRange('A1:Z12');
  const shown = range.getDisplayValues();
  const config = range.getValues().map(row => row.slice(2));
  const display = shown[0].slice(2);
  const arrow = text(display[23]).replace(/[\uFE0E\uFE0F]/g, '');
  const result = {
    schema, editMode,
    menuTitle: shown[0][0], // A1의 줄바꿈과 앞뒤 공백 유지
    menuTitleDirection: text(shown[0][9]), // J1, 공백이면 정지
    menuTitleBackground: text(shown[0][1]),
    menuTitleTextEffect: text(shown[0][3]), // CODE!D1
    menuTitleTranslucent: checked(config[0][0]), // CODE!C1
    scrollDirection: ['⬆','⬇','➡','⬅'].includes(arrow) ? arrow + '\uFE0F' : '⬆️',
    fixedPages: [],
    fixedPagePositions: Object.create(null),
    pageIconEnabled: Object.create(null),
    pageTitleVisible: Object.create(null),
    pages: Object.create(null)
  };
  const titleColors = Object.create(null);

  function numberValue(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    const raw = text(value).replace(/(?:초|s|배|x)$/i, '').trim();
    return raw ? Number(raw) : NaN;
  }
  function percentValue(i) {
    const value = text(display[i]);
    const raw = value.endsWith('%')
      ? Number(value.slice(0,-1).replace(/,/g,'').trim())
      : numberValue(config[0][i]);
    return Number.isFinite(raw) && raw > 0 && raw <= 100 ? raw : 85;
  }

  // N1 시간, R1 배율, U1과 W1 고정 영역 너비
  const speed = numberValue(config[0][11]);
  result.scrollSeconds = !text(config[0][11]) || speed === 0 ? 0
    : Number.isFinite(speed) && speed > 0 ? speed : 60;
  const scaleDisplay = text(display[15]);
  const scale = scaleDisplay.endsWith('%')
    ? Number(scaleDisplay.slice(0,-1).replace(/,/g,'').trim()) / 100
    : numberValue(config[0][15]);
  result.scale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  result.fixedTopWidthPercent = percentValue(18);
  result.fixedBottomWidthPercent = percentValue(20);

  // C3:Z3 페이지 키
  for (let i = 0; i < config[2].length; i++) {
    const key = text(config[2][i]);
    if (!key) continue;
    result.pageIconEnabled[key] = checked(config[1][i]);
    result.pageTitleVisible[key] = checked(config[11][i]);
    if (checked(config[4][i])) {
      if (!result.fixedPages.includes(key)) result.fixedPages.push(key);
      const pos = text(config[10][i]).toLowerCase();
      result.fixedPagePositions[key] = pos === 'top' || pos === '상단' ? 'top' : 'bottom';
    }
    const color = text(config[5][i]);
    if (color) titleColors[key] = color;
  }

  const dataSheet = ss.getSheetByName('DATA');
  if (!dataSheet) throw new Error('DATA 시트를 찾을 수 없습니다.');
  const values = dataSheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const key = text(row[0]);
    const enabled = text(row[11]).toLowerCase();
    if (!key || !enabled || enabled === 'false' || enabled === '0') continue;
    let page = result.pages[key];
    if (!page) {
      page = result.pages[key] = {
        title:'', categoryEffect:'', categoryIcon:'',
        titleColor: titleColors[key] || 'blue',
        titleVisible: result.pageTitleVisible[key] === true,
        enabled:true, rows:[]
      };
    }
    if (!page.title) page.title = text(row[1]);
    if (!page.categoryEffect) page.categoryEffect = text(row[2]);
    if (!page.categoryIcon) page.categoryIcon = text(row[3]);
    // 단가, 시그명, 아이콘, 각주, 강조, 단가 색상, 취소선
    page.rows.push([text(row[4]), text(row[5]), text(row[8]), text(row[6]),
      text(row[7]), text(row[9]) || 'blue', checked(row[10])]);
  }
  return result;
}

function menuApiOutput_(data, callback) {
  const json = JSON.stringify(data)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
