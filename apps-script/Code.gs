/**
 * CareHub patient experience: web app backed by this Google Sheet.
 * Every user of the web app reads and writes the same tabs:
 * Records, Actions, Plans and Heads.
 */
const SHEET_ID = '1PytWBf4-i7P-q8mhJLMT6bf6ShvWfHn4PjIUwak_F9g';

const SCHEMA = {
  records: { sheet: 'Records', cols: [
    ['id', 'ID'], ['date', 'Survey date'], ['city', 'City'], ['area', 'Area'],
    ['name', 'Patient name'], ['phone', 'Contact number'], ['service', 'Service'],
    ['serviceRaw', 'Service detail'], ['status', 'Outcome'], ['category', 'Complaint category'],
    ['department', 'Department'], ['issue', 'Specific issue'], ['note', 'Patient comment'],
    ['staff', 'Staff mentioned'], ['escalated', 'Escalated'], ['admission', 'Admission'],
    ['discharge', 'Discharge'], ['updatedAt', 'Updated at']] },
  actions: { sheet: 'Actions', cols: [
    ['id', 'ID'], ['problem', 'Problem'], ['category', 'Complaint category'], ['issue', 'Specific issue'],
    ['dept', 'Department'], ['owner', 'Responsible'], ['status', 'Status'], ['due', 'Due date'],
    ['corrective', 'Corrective action'], ['preventive', 'Preventive action']] },
  plans: { sheet: 'Plans', cols: [
    ['key', 'Issue key'], ['issue', 'Issue'], ['reason', 'Reason'], ['solution', 'Solution'],
    ['time', 'Time needed'], ['updatedAt', 'Updated at']] },
  heads: { sheet: 'Heads', cols: [
    ['id', 'Department ID'], ['name', 'Department'], ['head', 'Head responsible']] }
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('CareHub patient experience')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_(c) {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SCHEMA[c].sheet);
  if (!sh) throw new Error('Missing tab: ' + SCHEMA[c].sheet);
  return sh;
}

function cell_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return v === null || v === undefined ? '' : String(v);
}

function headers_(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
}

function read_(c) {
  const sh = sheet_(c), last = sh.getLastRow();
  if (last < 2) return [];
  const hdr = headers_(sh);
  const idx = SCHEMA[c].cols.map(([f, h]) => [f, hdr.indexOf(h)]);
  return sh.getRange(2, 1, last - 1, hdr.length).getValues()
    .filter(r => String(r[idx[0][1]]).trim() !== '')
    .map(r => { const o = {}; idx.forEach(([f, i]) => { o[f] = i < 0 ? '' : cell_(r[i]); }); return o; });
}

/** All data for the page, as a JSON string. */
function getAll() {
  return JSON.stringify({
    records: read_('records'), actions: read_('actions'),
    plans: read_('plans'), heads: read_('heads'), at: new Date().toISOString()
  });
}

function findRow_(sh, keyCol, id) {
  const last = sh.getLastRow();
  if (last < 2) return -1;
  const vals = sh.getRange(2, keyCol + 1, last - 1, 1).getValues();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]) === String(id)) return i + 2;
  return -1;
}

/** Insert or update one row, matched on the first column of its schema. */
function upsert(c, obj) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_(c), hdr = headers_(sh), cols = SCHEMA[c].cols;
    const keyField = cols[0][0], keyCol = hdr.indexOf(cols[0][1]);
    const byHeader = {}; cols.forEach(([f, h]) => { byHeader[h] = f; });
    let row = findRow_(sh, keyCol, obj[keyField]);
    const current = row > 0 ? sh.getRange(row, 1, 1, hdr.length).getValues()[0] : hdr.map(() => '');
    const out = hdr.map((h, i) => {
      const f = byHeader[h];
      if (!f || !(f in obj)) return current[i];
      const v = obj[f];
      return typeof v === 'boolean' ? (v ? 'Yes' : '') : (v === null || v === undefined ? '' : String(v));
    });
    if (row < 0) row = sh.getLastRow() + 1;
    const rng = sh.getRange(row, 1, 1, hdr.length);
    rng.setNumberFormat('@');
    rng.setValues([out]);
    return true;
  } finally { lock.releaseLock(); }
}

function remove(c, id) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_(c), hdr = headers_(sh);
    const row = findRow_(sh, hdr.indexOf(SCHEMA[c].cols[0][1]), id);
    if (row > 0) sh.deleteRow(row);
    return true;
  } finally { lock.releaseLock(); }
}

/** heads: { ops: 'name', fin: 'name', ... } */
function saveHeads(heads) {
  Object.keys(heads).forEach(id => upsert('heads', { id: id, head: heads[id] }));
  return true;
}
