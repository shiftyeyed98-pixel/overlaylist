function normalizeMenuDirection_(value) {
  const arrow = String(value || '').trim().replace(/[\uFE0E\uFE0F]/g, '');
  return ['⬆','⬇','➡','⬅'].includes(arrow) ? arrow + '\uFE0F' : '';
}
function readMenuDirection_(sheet) {
  const code = sheet || SpreadsheetApp.getActiveSpreadsheet().getSheetByName('CODE');
  return normalizeMenuDirection_(code.getRange('Z1').getDisplayValue());
}
function setupMenuDirection() {
  const code = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('CODE');
  const options = code.getRange('C13:F13');
  const cell = code.getRange('Z1');
  const current = readMenuDirection_(code);
  options.setValues([['⬆️','⬇️','➡️','⬅️']]);
  cell.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInRange(options, true).setAllowInvalid(false).build());
  if (current) cell.setValue(current);
}
