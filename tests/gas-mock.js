// Mô phỏng tối thiểu các dịch vụ Google Apps Script để chạy Code.gs trong Node
const crypto = require('crypto');
const fs = require('fs');
function makeSheet(name, rows) {
  const sh = { name, data: rows.map(r => r.slice()) };
  sh.getName = () => sh.name;
  sh.copyTo = () => { const cp = makeSheet(sh.name + '_copy', sh.data); cp.setName = n => { cp.name = n; sh._registry[n] = cp; return cp; }; return cp; };
  const width = () => Math.max(1, ...sh.data.map(r => r.length));
  const ensure = (r, c) => { while (sh.data.length < r) sh.data.push([]); const row = sh.data[r - 1]; while (row.length < c) row.push(''); };
  sh.getDataRange = () => ({ getValues: () => sh.data.map(r => { const o = r.slice(); while (o.length < width()) o.push(''); return o; }) });
  sh.getLastRow = () => sh.data.length;
  sh.getMaxRows = () => Math.max(sh.data.length, 1000);
  sh.setFrozenRows = () => sh;
  sh.deleteRow = r => { sh.data.splice(r - 1, 1); };
  sh.getRange = (r, c, nr = 1, nc = 1) => {
    const rg = {
      setNumberFormat: () => rg, setFontWeight: () => rg, setBackground: () => rg, setFontColor: () => rg,
      setValue: v => { ensure(r, c); sh.data[r - 1][c - 1] = v; return rg; },
      setValues: vals => { vals.forEach((row, i) => row.forEach((v, j) => { ensure(r + i, c + j); sh.data[r + i - 1][c + j - 1] = v; })); return rg; },
      getValues: () => { const out = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) row.push((sh.data[r + i - 1] || [])[c + j - 1] ?? ''); out.push(row); } return out; }
    };
    return rg;
  };
  return sh;
}
function install(initial) {
  const sheets = {};
  Object.keys(initial).forEach(k => sheets[k] = makeSheet(k, initial[k]));
  const reg = () => Object.values(sheets).forEach(x => { x._registry = sheets; });
  reg();
  const props = {}, cache = {}, mails = [];
  global.SpreadsheetApp = { openById: () => ({
    getSheetByName: n => sheets[n] || null,
    insertSheet: n => { sheets[n] = makeSheet(n, []); reg(); return sheets[n]; },
    getSheets: () => { reg(); return Object.values(sheets); },
    deleteSheet: x => { delete sheets[x.name]; },
    getSpreadsheetTimeZone: () => 'Asia/Ho_Chi_Minh', getUrl: () => 'https://docs.google.com/spreadsheets/d/x'
  }) };
  global.Session = { getScriptTimeZone: () => 'Asia/Ho_Chi_Minh' };
  global.PropertiesService = { getScriptProperties: () => ({
    getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); },
    deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) };
  global.CacheService = { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) };
  global.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) };
  global.Logger = { log: () => {} };
  global.GmailApp = { sendEmail: (to, subj) => mails.push({ to, subj }) };
  global.Utilities = {
    getUuid: () => crypto.randomUUID(),
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (alg, str) => Array.from(crypto.createHash(alg).update(str, 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)),
    formatDate: (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  };
  global.ContentService = { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => ({ text: t }) }) };
  global.HtmlService = { createHtmlOutput: h => ({ setTitle: () => ({ html: h }) }) };
  const src = fs.readFileSync(process.env.CODE_GS || require('path').join(__dirname, '../apps-script/Code.gs'), 'utf8');
  (0, eval)(src + '\n;global.__route = route; global.__reset = function(){ _rowsCache = {}; };');
  // Tiện cho test: 'login' không kèm mật khẩu → tự đặt mật khẩu thử nghiệm rồi đăng nhập (bỏ qua bước bắt đổi lần đầu)
  const TEST_PW = 'TestPass123';
  const call = (action, data = {}, token = '') => {
    global.__reset();
    if (action === 'login' && data && data.password === undefined && data.username) {
      const c = String(data.username).trim().toLowerCase();
      if (!props['PW_' + c] && !props['ADMINPW_' + c]) global.setPw_(c, TEST_PW);
      data = Object.assign({}, data, { password: TEST_PW });
      global.__reset();
    }
    return global.__route(action, data, token);
  };
  return { sheets, props, cache, mails, call, TEST_PW };
}
module.exports = { install };
