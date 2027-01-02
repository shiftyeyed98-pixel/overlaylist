function soopMenu() {
  SpreadsheetApp.getUi().createMenu('숲 채팅').addItem('선택 영역 변환','soopOpen').addToUi();
}
function soopOpen() {
  SpreadsheetApp.getUi().showModelessDialog(
    HtmlService.createHtmlOutputFromFile('SOOP_Converter_UI').setWidth(940).setHeight(680),
    '숲 채팅 변환기');
}
function soopRows() {
  const list = SpreadsheetApp.getActive().getActiveRangeList();
  if (!list || list.getRanges().length !== 1) throw Error('연속된 범위 하나를 선택하세요.');
  const range = list.getRanges()[0];
  if (!range || range.getSheet().getName() !== '챗봇') throw Error('챗봇 시트에서 사용할 영역을 선택해 주세요.');
  const sheet = range.getSheet();
  const count = Math.min(range.getLastRow(), sheet.getLastRow()) - range.getRow() + 1;
  if (count < 1) throw Error('빈 영역입니다.');
  return sheet.getRange(range.getRow(),range.getColumn(),count,range.getNumColumns()).getDisplayValues();
}
