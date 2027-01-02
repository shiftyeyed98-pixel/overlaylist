// 시트 연결형 메뉴판 1.3. 편집기에서 해당 시트에 맞는 초기화 함수 하나를 실행하세요.
// onOpen은 Converter.gs에서 관리합니다.
function setupPandaMenu() { return registerMenu_('panda'); }
function setupSoopMenu() { return registerMenu_('soop'); }

function registerMenu_(board) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss || !ss.getSheetByName('CODE') || !ss.getSheetByName('DATA'))
    throw Error('CODE와 DATA 탭이 있는 시트의 Apps Script에서 실행하세요.');
  const config = {id:ss.getId(), board};
  const book = SpreadsheetApp.openById(config.id);
  const data = readMenuBook_(book, 'data', board);
  PropertiesService.getScriptProperties().setProperty('SCROLL_MENU_V13', JSON.stringify(config));
  const summary = ss.getName() + ' / ' + menuSummary_(data);
  console.log(summary);
  return summary;
}

function menuSummary_(data) {
  if (data.editMode) return data.board + ' / CODE!L1 잠금 중 (데이터 검사 생략)';
  const pages = Object.values(data.pages);
  const rows = pages.reduce((sum, page) => sum + page.rows.length, 0);
  return data.board + ' / 사용 열 ' + data.useColumn + ' / ' + pages.length +
    '페이지 / ' + rows + '행 / ' + (data.scrollSeconds ? data.scrollDirection : '정지');
}

function checkMenuConnection() {
  const ui = SpreadsheetApp.getUi();
  try { ui.alert(menuSummary_(menuApiData_('data'))); }
  catch (error) { ui.alert(error.message); }
}
// 이전 SOOP 메뉴 호출 호환
function checkSoopMenu() { checkMenuConnection(); }

function menuApiData_(mode, requestedBoard) {
  if (!['data','status'].includes(mode)) throw Error('mode 오류');
  const cfg = JSON.parse(PropertiesService.getScriptProperties().getProperty('SCROLL_MENU_V13') || '{}');
  if (!cfg.id || !['panda','soop'].includes(cfg.board))
    throw Error('편집기에서 setupPandaMenu 또는 setupSoopMenu를 실행하세요.');
  if (requestedBoard && requestedBoard !== cfg.board)
    throw Error('호출한 플랫폼과 이 웹 앱의 플랫폼이 다릅니다.');
  return readMenuBook_(SpreadsheetApp.openById(cfg.id), mode, cfg.board);
}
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
    return menuApiOutput_(menuApiData_(mode, String(params.board || '').trim().toLowerCase()), callback);
  } catch (error) {
    return menuApiOutput_({schema:'menu-l1-v2', editMode:true,
      error: String(error && error.message || error)}, callback);
  }
}

// img!A 목록명 → C 이미지 주소. 중복 목록명은 첫 행 우선.
function menuImageMap_(ss, text) {
  const map = new Map();
  const sheet = ss.getSheetByName('img');
  if (!sheet) return map;
  const count = sheet.getLastRow() - 1;
  if (count < 1) return map;
  const rows = sheet.getRange(2, 1, count, 3).getDisplayValues();
  const links = rows.some(([name,,url]) => text(name) && !/^https?:\/\//i.test(text(url)))
    ? sheet.getRange(2, 3, count, 1).getRichTextValues() : null;
  rows.forEach(([name,,url], i) => {
    const key = text(name);
    if (!key || map.has(key)) return;
    const rich = links && links[i][0];
    const src = text((rich && rich.getLinkUrl()) || url);
    map.set(key, /^https?:\/\/[^\s<>"']+$/i.test(src) ? src : '');
  });
  return map;
}

// CODE 1행 원본값 사용. 백분율 서식 셀의 90%는 숫자 0.9로 전달된다.
function menuIconOutline_(row) {
  const str = i => String(row[i] == null ? '' : row[i]).trim();
  const radius = str(27); // AB1
  const color = str(29);  // AD1
  const raw = str(31);    // AF1
  const opacity = raw.endsWith('%') ? Number(raw.slice(0,-1))/100 : Number(raw);
  return {
    radius: /^[0-3]$/.test(radius) ? Number(radius) : 1,
    color: /^#[a-f\d]{6}$/i.test(color) ? color.toUpperCase() : '#000000',
    opacity: /^(?:\d+\.?\d*|\.\d+)%?$/.test(raw) && opacity >= 0 && opacity <= 1 ? opacity : 1
  };
}

function readMenuBook_(ss, mode, board) {
  if (!ss) throw new Error('연결된 스프레드시트를 찾을 수 없습니다.');
  const codeSheet = ss.getSheetByName('CODE');
  if (!codeSheet) throw new Error('CODE 시트를 찾을 수 없습니다.');

  const text = v => String(v == null ? '' : v).trim();
  const checked = v => v === true || text(v).toUpperCase() === 'TRUE';
  const editMode = checked(codeSheet.getRange('L1').getValue());
  const schema = 'menu-l1-v2';
  if (mode === 'status') return {schema, board, editMode};
  if (editMode) return {schema, board, editMode, locked:true};

  const range = codeSheet.getRange(1, 1, 12, Math.min(32, codeSheet.getMaxColumns()));
  const shown = range.getDisplayValues();
  const valuesCode = range.getValues();
  const config = valuesCode.map(row => row.slice(2,26)); // 페이지 설정 C:Z 유지
  const display = shown[0].slice(2,26);
  const arrow = text(display[23]).replace(/[\uFE0E\uFE0F]/g, '');
  const result = {
    schema, board, editMode,
    iconOutline: menuIconOutline_(valuesCode[0]),
    menuTitle: shown[0][0],
    menuTitleSpeed: text(shown[0][8]),
    menuTitleDirection: text(shown[0][9]),
    menuTitleBackground: text(shown[0][1]),
    menuTitleTextEffect: text(shown[0][3]),
    menuTitleTranslucent: checked(config[0][0]),
    scrollDirection: ['⬆','⬇','➡','⬅'].includes(arrow) ? arrow + '\uFE0F' : '',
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
  const speed = numberValue(config[0][11]);
  result.scrollSeconds = !result.scrollDirection || !text(config[0][11]) || speed === 0 ? 0
    : Number.isFinite(speed) && speed > 0 ? speed : 60;
  const scaleDisplay = text(display[15]);
  const scale = scaleDisplay.endsWith('%')
    ? Number(scaleDisplay.slice(0,-1).replace(/,/g,'').trim()) / 100
    : numberValue(config[0][15]);
  result.scale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  result.fixedTopWidthPercent = percentValue(18);
  result.fixedBottomWidthPercent = percentValue(20);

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
  const width = Math.min(13, dataSheet.getMaxColumns());
  if (width < 12) throw new Error('DATA A:L 이상이 필요합니다.');
  const values = dataSheet.getRange(1,1,Math.max(1,dataSheet.getLastRow()),width).getValues();
  result.useColumn = menuUseColumn_(values, text);
  const legacy = result.useColumn === 'L';
  if (!legacy && width < 13) throw new Error('DATA M열이 없습니다.');
  let images;
  for (let i = 1; i < values.length; i++) {
    const raw = values[i];
    const row = legacy ? [...raw.slice(0,4), '', ...raw.slice(4,12)] : raw;
    const key = text(row[0]);
    const enabled = text(row[12]).toLowerCase();
    if (!key || ['__proto__','constructor','prototype'].includes(key) || !['true','1','y','사용'].includes(enabled)) continue;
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
    const defaultName = /^page[1-6]$/.test(key) ? '별' : key === 'page7' ? '듀얼하트' : '';
    const name = text(row[4]) || defaultName;
    const direct = /^https?:\/\/[^\s<>"']+$/i.test(name);
    if (name && !direct && !images) images = menuImageMap_(ss, text);
    const itemUrl = direct ? name : name ? (images.get(name) || '') : null;
    // F 단가, G 시그명, J 아이콘, H 각주, I 강조, K 단가 색상, L 취소선
    page.rows.push([text(row[5]), text(row[6]), text(row[9]), text(row[7]),
      text(row[8]), text(row[10]) || 'blue', checked(row[11]), itemUrl]);
  }
  if (checked(codeSheet.getRange('L1').getValue()))
    return {schema, board, editMode:true, locked:true};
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

// AUTO는 헤더와 데이터 형식을 검사합니다. 필요하면 'L' 또는 'M'으로 고정하세요.
const MENU_USE_COLUMN = 'AUTO';
function menuUseColumn_(values, text) {
  if (['L','M'].includes(MENU_USE_COLUMN)) return MENU_USE_COLUMN;
  const header = (values[0] || []).map(v => text(v).replace(/\s/g,'').toLowerCase());
  const use = /사용여부|^사용$|노출여부|표시여부|활성|^use$|^enabled$/;
  if (use.test(header[12])) return 'M';
  if (use.test(header[11])) return 'L';
  if (/취소선|strike/.test(header[11]) || /이미지|image|하트|아이콘/.test(header[4]) || /시그/.test(header[6])) return 'M';
  if (/취소선|strike/.test(header[10]) || /단가|금액/.test(header[4]) || /시그/.test(header[5])) return 'L';
  if (values.slice(1).some(r => text(r[0]) && /^(true|false|y|n|0|1|사용|미사용)$/i.test(text(r[12])))) return 'M';
  throw new Error('DATA 사용여부 열을 확인하세요.');
}
