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

  const range = codeSheet.getRange(1, 1, 12, Math.min(32, codeSheet.getMaxColumns()));
  const shown = range.getDisplayValues();
  const valuesCode = range.getValues();
  const config = valuesCode.map(row => row.slice(2,26)); // 페이지 설정 C:Z 유지
  const display = shown[0].slice(2,26);
  const arrow = text(display[23]).replace(/[\uFE0E\uFE0F]/g, '');
  const result = {
    schema, editMode,
    iconOutline: menuIconOutline_(valuesCode[0]),
    menuTitle: shown[0][0],
    menuTitleSpeed: text(shown[0][8]),
    menuTitleDirection: text(shown[0][9]),
    menuTitleBackground: text(shown[0][1]),
    menuTitleTextEffect: text(shown[0][3]),
    menuTitleTranslucent: checked(config[0][0]),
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
  let images;
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const key = text(row[0]);
    const enabled = text(row[12]).toLowerCase();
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
    const defaultName = /^page[1-6]$/.test(key) ? '별' : key === 'page7' ? '듀얼하트' : '';
    const name = text(row[4]) || defaultName;
    if (name && !images) images = menuImageMap_(ss, text);
    const itemUrl = name ? (images.get(name) || '') : null;
    // F 단가, G 시그명, J 아이콘, H 각주, I 강조, K 단가 색상, L 취소선
    page.rows.push([text(row[5]), text(row[6]), text(row[9]), text(row[7]),
      text(row[8]), text(row[10]) || 'blue', checked(row[11]), itemUrl]);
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
