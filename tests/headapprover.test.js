// Kiểm thử v6: người duyệt đơn của trưởng đơn vị (UNITS cột F). Dữ liệu giả.
const { install } = require('./gas-mock');
const H = (k) => ({ EMPLOYEES:['username','name','department','role','email','start_date'],
  LEAVE_REQUESTS:['id','employee_id','employee_name','department','from_date','to_date','days','reason','status','approver_id','approver_note','hr_confirm','hr_note','created_at','updated_at','attachment','history','half_day','return_info','leave_type'],
  LOGS:['timestamp','action','user_id','detail'], HOLIDAY_SETTINGS:['year','type','from_date','to_date','note','created_by','created_at'],
  UNITS:['unit_name','loai','head_user','head_name','ghi_chu','nguoi_duyet_truong_user','nguoi_duyet_truong_ten'],
  ASSIGNMENTS:['username','ho_ten','unit_name','vai_tro','la_chinh','ghi_chu'] })[k];
const T = 'u001000000009';  // Tuấn: trưởng BM PTKN, người duyệt mọi trưởng đơn vị
const env = install({
  EMPLOYEES: [H('EMPLOYEES'),
    ['u001000000001','Hải','Bộ môn Bào chế','employee','hai@x','01/01/2010'],
    ['u001000000002','Thành','Bộ môn Bào chế','employee','thanh@x','01/01/2008'],
    ['u001000000003','Huế','Phòng ĐBCL','employee','hue@x','01/01/2019'],
    ['u001000000004','Tú Anh','Bộ môn Vi sinh','employee','tuanh@x','01/01/2002'],
    ['u001000000005','Cẩm','Bộ môn Vi sinh','employee','cam@x','01/01/2001'],
    [T,'Tuấn','Bộ môn PTKN','employee','tuan@x','01/01/1994'],
    ['u001000000010','Khuyên','Bộ môn PTKN','employee','khuyen@x','01/01/2024'],
    ['u001000000011','Quân','Bộ môn CNDP','employee','quan@x','01/01/2007'],
    ['u001000000007','Yên','Phòng QTTH','hr','yen@x','01/01/2012']],
  UNITS: [H('UNITS'),
    ['Bộ môn Bào chế','bộ môn','u001000000001','Hải','',T,'Tuấn'],
    ['Phòng ĐBCL','phòng','u001000000002','Thành','',T,'Tuấn'],
    ['Phòng KH','phòng','u001000000004','Tú Anh','',T,'Tuấn'],
    ['Bộ môn Vi sinh','bộ môn','u001000000004','Tú Anh','',T,'Tuấn'],
    ['Bộ môn PTKN','bộ môn',T,'Tuấn','',T,'Tuấn'],          // tự là người duyệt → tự duyệt
    ['Bộ môn CNDP','bộ môn','u001000000011','Quân','','',''],  // để trống → tự duyệt
    ['Phòng QTTH','phòng','u001000000007','Yên','',T,'Tuấn']],
  ASSIGNMENTS: [H('ASSIGNMENTS'),
    ['u001000000001','Hải','Bộ môn Bào chế','giảng viên','có',''],
    ['u001000000002','Thành','Bộ môn Bào chế','giảng viên','có',''],
    ['u001000000002','Thành','Phòng ĐBCL','nhân viên','không',''],
    ['u001000000003','Huế','Phòng ĐBCL','nhân viên','có',''],
    ['u001000000004','Tú Anh','Bộ môn Vi sinh','giảng viên','có',''],
    ['u001000000004','Tú Anh','Phòng KH','nhân viên','không',''],
    ['u001000000005','Cẩm','Bộ môn Vi sinh','nhân viên','có',''],
    [T,'Tuấn','Bộ môn PTKN','giảng viên','có',''],
    ['u001000000010','Khuyên','Bộ môn PTKN','nhân viên','có',''],
    ['u001000000011','Quân','Bộ môn CNDP','giảng viên','có',''],
    ['u001000000007','Yên','Phòng QTTH','nhân viên','có','']],
  LEAVE_REQUESTS: [H('LEAVE_REQUESTS')], LOGS: [H('LOGS')], HOLIDAY_SETTINGS: [H('HOLIDAY_SETTINGS')]
});
let pass = 0, fail = 0;
function t(name, cond, extra) { if (cond) pass++; else { fail++; console.log('FAIL:', name, extra !== undefined ? JSON.stringify(extra) : ''); } }
const c = env.call, tok = x => c('login', { username: x }).token;
const pad = n => String(n).padStart(2, '0'), dmy = d => pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
let day = new Date(); day.setDate(day.getDate() + 21); while (day.getDay() !== 1) day.setDate(day.getDate() + 1);
const mk = username => c('leave-request', { from_date: dmy(day), to_date: dmy(day), reason: 'x' }, tok(username));
const row = id => env.sheets.LEAVE_REQUESTS.data.find(x => x[0] === id);

env.mails.length = 0;
const rHai = mk('u001000000001');
t('trưởng BM Bào chế (có người duyệt) → chờ duyệt', rHai.success && row(rHai.request_id)[8] === 'pending', rHai);
t('email gửi người duyệt trưởng', env.mails.some(m => m.to === 'tuan@x' && /Cần duyệt/.test(m.subj)), env.mails);
t('không email cho chính Hải', !env.mails.some(m => m.to === 'hai@x' && /Cần duyệt/.test(m.subj)));
const rTuAnh = mk('u001000000004');
t('Tú Anh (trưởng 2 nơi) → chờ Tuấn duyệt', row(rTuAnh.request_id)[8] === 'pending');
const rThanh = mk('u001000000002');
t('Thành (GV Bào chế) vẫn chờ trưởng BM Hải', row(rThanh.request_id)[8] === 'pending');
const rTuan = mk(T);
t('Tuấn (người duyệt là chính mình) → tự duyệt', row(rTuan.request_id)[8] === 'approved');
const rQuan = mk('u001000000011');
t('đơn vị để trống cột F → trưởng tự duyệt như cũ', row(rQuan.request_id)[8] === 'approved');
const rHue = mk('u001000000003'), rCam = mk('u001000000005'), rKhuyen = mk('u001000000010');
const rYen = mk('u001000000007');
t('HR là trưởng QTTH → chờ Tuấn', row(rYen.request_id)[8] === 'pending');

const pend = username => (c('leave-requests', { scope: 'team', status: 'pending' }, tok(username)).requests || []).map(r => r.employee_name).sort();
const tuan = pend(T);
t('Tuấn thấy đơn các trưởng + nhân viên BM mình', ['Hải', 'Khuyên', 'Tú Anh', 'Yên'].every(n => tuan.includes(n)), tuan);
t('Tuấn không thấy đơn nhân viên đơn vị khác', !tuan.includes('Cẩm') && !tuan.includes('Huế') && !tuan.includes('Thành'), tuan);
t('Hải thấy đơn Thành, không thấy đơn của mình', pend('u001000000001').includes('Thành') && !pend('u001000000001').includes('Hải'));
t('Tú Anh thấy đơn Cẩm', pend('u001000000004').includes('Cẩm'));

t('Hải không tự duyệt được đơn mình', !c('approve', { request_id: rHai.request_id }, tok('u001000000001')).success);
t('Tuấn không duyệt được đơn nhân viên BM Vi sinh', !c('approve', { request_id: rCam.request_id }, tok(T)).success);
t('Tú Anh duyệt được đơn Cẩm', c('approve', { request_id: rCam.request_id }, tok('u001000000004')).success);
t('Thành (trưởng ĐBCL) duyệt đơn Huế', c('approve', { request_id: rHue.request_id }, tok('u001000000002')).success);
t('Tuấn duyệt đơn Hải', c('approve', { request_id: rHai.request_id }, tok(T)).success);
t('Tuấn duyệt đơn Tú Anh', c('approve', { request_id: rTuAnh.request_id }, tok(T)).success);
t('Tuấn duyệt đơn Khuyên (nhân viên BM mình)', c('approve', { request_id: rKhuyen.request_id }, tok(T)).success);
t('HR xác nhận đơn Hải sau khi Tuấn duyệt', c('hr-confirm', { request_id: rHai.request_id }, tok('u001000000007')).success);
t('Tuấn xem phép của trưởng', c('employee-leave-info', { username: 'u001000000001' }, tok(T)).success);
t('Tuấn có thống kê', c('stats', {}, tok(T)).success);
t('login: approves_heads_of', c('login', { username: T }).user.approves_heads_of.length === 5);

// HR không tự xác nhận đơn của mình
t('Tuấn duyệt đơn Yên (HR)', c('approve', { request_id: rYen.request_id }, tok(T)).success);
let hr = c('hr-confirm', { request_id: rYen.request_id }, tok('u001000000007'));
t('HR không tự xác nhận đơn của mình', !hr.success && /chính mình/.test(hr.message), hr);
t('HR không tự trả lại đơn của mình', !c('hr-return', { request_id: rYen.request_id, note: 'x' }, tok('u001000000007')).success);
// Danh sách nhân viên có cờ đã đổi mật khẩu
const el = c('employees', {}, tok('u001000000007')).employees;
t('employees có has_password', el.every(e => typeof e.has_password === 'boolean') && el.find(e => e.username === T).has_password === true, el.map(e => e.has_password));
env.sheets.UNITS.data[1][5] = 'u009999999999';
const chk = c('data-check', {}, tok('u001000000007'));
t('data-check báo người duyệt không có trong EMPLOYEES', (chk.issues || []).some(i => /người duyệt trưởng/.test(i.muc)), chk.issues);
console.log(`headapprover: ${pass} passed, ${fail} failed`);
