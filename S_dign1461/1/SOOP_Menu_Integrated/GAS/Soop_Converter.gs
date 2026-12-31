function soopMenu() {
  SpreadsheetApp.getUi().createMenu('숲 채팅').addItem('선택 영역 변환','soopOpen').addToUi();
}
function soopOpen() {
  SpreadsheetApp.getUi().showModelessDialog(
    HtmlService.createHtmlOutputFromFile('SOOP_Converter_UI').setWidth(940).setHeight(680),
    '숲 채팅 변환기');
}
function soopRows() {
  const range = SpreadsheetApp.getActiveRange();
  if (!range || range.getSheet().getName() !== '챗봇') throw Error('챗봇 시트에서 사용할 영역을 선택해 주세요.');
  return range.getDisplayValues();
}
