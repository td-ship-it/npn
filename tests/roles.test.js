// Kiểm thử v5: vai trò chỉ ghi một nơi (EMPLOYEES.role = quyền hệ thống; ASSIGNMENTS = giảng viên; UNITS = trưởng đơn vị)
const { install } = require('./gas-mock');
const H = (k) => ({ EMPLOYEES:['username','name','department','role','email','start_date'],
  LEAVE_REQUESTS:['id','employee_id','employee_name','department','from_date','to_date','days','reason','status','approver_id','approver_note','hr_confirm','hr_note','created_at','updated_at','attachment','history','half_day','return_info','leave_type'],
  LOGS:['timestamp','action','user_id','detail'], HOLIDAY_SETTINGS:['year','type','from_date','to_date','note','created_by','created_at'],
  UNITS:['unit_name','loai','head_user','head_name','ghi_chu'], ASSIGNMENTS:['username','ho_ten','unit_name','vai_tro','la_chinh','ghi_chu'] })[k];
const env = install({
  EMPLOYEES: [H('EMPLOYEES'),
    ['u001000000001','An','Bộ môn Bào chế','manager','an@x','01/01/2010'],          // role cũ, sẽ gộp
    ['u001000000002','Thành','Phòng ĐBCL','manager','thanh@x','01/01/2008'],
    ['u001000000002','Thành','Bộ môn Bào chế','lecturer','thanh@x','01/01/2008'],  // dòng trùng cũ
    ['u001000000003','Hoa','Phòng ĐBCL','lecturer','hoa@x','01/01/2019'],          // role cũ nói GV nhưng ASSIGNMENTS là nhân viên
    ['u001000000004','Đức','Bộ môn Bào chế','employee','duc@x','01/01/2021'],
    ['u001000000006','Khánh','Phòng Đào tạo','employee','khanh@x','01/01/2009'],   // trưởng phòng, role employee
    ['u001000000007','Yên','Phòng QTTH','hr','yen@x','01/01/2012'],
    ['u001000000010','Không phân công','Phòng QTTH','employee','x@x','01/01/2020']],
  UNITS: [H('UNITS'),
    ['Bộ môn Bào chế','bộ môn','u001000000001','An',''], ['Phòng ĐBCL','phòng','u001000000002','Thành',''],
    ['Phòng Đào tạo','phòng','u001000000006','Khánh',''], ['Phòng QTTH','phòng','u001000000007','Yên','']],
  ASSIGNMENTS: [H('ASSIGNMENTS'),
    ['u001000000001','An','Bộ môn Bào chế','giảng viên','có',''],
    ['u001000000002','Thành','Bộ môn Bào chế','giảng viên','có',''],
    ['u001000000002','Thành','Phòng ĐBCL','nhân viên','không',''],
    ['u001000000003','Hoa','Phòng ĐBCL','nhân viên','có',''],
    ['u001000000004','Đức','Bộ môn Bào chế','nhân viên','có',''],
    ['u001000000006','Khánh','Phòng Đào tạo','nhân viên','có',''],
    ['u001000000007','Yên','Phòng QTTH','nhân viên','có',''],
    ['u001000000004','Đức','Phong Dao tao','nhân viên','không','gõ sai tên']],
  LEAVE_REQUESTS: [H('LEAVE_REQUESTS')], LOGS: [H('LOGS')], HOLIDAY_SETTINGS: [H('HOLIDAY_SETTINGS')]
});
let pass = 0, fail = 0;
function t(name, cond, extra) { if (cond) pass++; else { fail++; console.log('FAIL:', name, extra !== undefined ? JSON.stringify(extra) : ''); } }
const c = env.call;
const login = username => c('login', { username });
const pad = n => String(n).padStart(2, '0'), dmy = d => pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
const nextMon = (() => { const d = new Date(); d.setDate(d.getDate() + 21); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; })();

// 1. Đăng nhập: không còn chọn đơn vị dù EMPLOYEES có 2 dòng
const lt = login('u001000000002');
t('Thành đăng nhập thẳng, không hỏi đơn vị', lt.success && !lt.needSelectDept && lt.token, lt);
t('Thành: giảng viên + trưởng đơn vị', lt.user.is_lecturer && lt.user.is_manager);
t('Hoa: role cũ "lecturer" bị bỏ qua → không GV', login('u001000000003').user.is_lecturer === false);
t('An: trưởng bộ môn → GV', login('u001000000001').user.is_lecturer === true);
const K = login('u001000000006');
t('Khánh role employee nhưng là trưởng phòng → is_manager, không GV', K.user.is_manager && !K.user.is_lecturer);

// 2. Trưởng đơn vị role employee vẫn duyệt, xem thống kê, xem phép nhân viên
const Yen = login('u001000000007').token;
env.sheets.ASSIGNMENTS.data.push(['u001000000011','Lan','Phòng Đào tạo','nhân viên','có','']);
env.sheets.EMPLOYEES.data.push(['u001000000011','Lan','Phòng Đào tạo','employee','lan@x','01/01/2015']);
const Lan = login('u001000000011').token;
const r = c('leave-request', { from_date: dmy(nextMon), to_date: dmy(nextMon), reason: 'x' }, Lan);
t('Lan tạo đơn', r.success, r);
t('Khánh (role employee) duyệt được', c('approve', { request_id: r.request_id }, K.token).success);
t('Khánh xem thống kê', c('stats', {}, K.token).success);
t('Khánh xem phép nhân viên', c('employee-leave-info', { username: 'u001000000011' }, K.token).success);
t('Hoa (nhân viên) không xem thống kê', !c('stats', {}, login('u001000000003').token).success);

// 3. Danh sách nhân viên cho HR có vị trí suy ra
const list = c('employees', {}, Yen);
const th = list.employees.find(e => e.username === 'u001000000002');
t('HR list: Thành đơn vị chính BM Bào chế, GV, trưởng ĐV', th.department === 'Bộ môn Bào chế' && th.is_lecturer && th.is_manager, th);

// 4. Kiểm tra dữ liệu
const chk = c('data-check', {}, Yen);
const muc = (chk.issues || []).map(i => i.muc);
t('data-check chạy được cho HR', chk.success && chk.ok === false);
t('báo người chưa có phân công', muc.some(m => /Chưa có phân công/.test(m)), muc);
t('báo tên đơn vị gõ sai', muc.some(m => /không khớp UNITS/.test(m)), muc);
t('báo role cũ', muc.some(m => /role cũ/.test(m)), muc);
t('báo một người nhiều dòng', muc.some(m => /nhiều dòng/.test(m)), muc);
t('nhân viên không gọi được data-check', !c('data-check', {}, Lan).success);

// 5. Thêm nhân viên mới từ trang HR
let res = c('employees', { username: 'u001000000020', name: 'Mới', department: 'Bộ môn Bào chế', role: 'lecturer', email: 'm@x', start_date: '01/09/2026' }, Yen);
t('HR thêm nhân viên', res.success, res);
const eRow = env.sheets.EMPLOYEES.data.find(x => x[0] === 'u001000000020');
const aRow = env.sheets.ASSIGNMENTS.data.find(x => x[0] === 'u001000000020');
t('EMPLOYEES lưu role employee', eRow && eRow[3] === 'employee', eRow);
t('ASSIGNMENTS có dòng chính, giảng viên', aRow && aRow[2] === 'Bộ môn Bào chế' && aRow[3] === 'giảng viên' && aRow[4] === 'có', aRow);
t('nhân viên mới tạo được đơn', c('leave-request', { from_date: dmy(nextMon), to_date: dmy(nextMon), reason: 'x' }, login('u001000000020').token).success);
t('đơn vị không có trong UNITS bị chặn', !c('employees', { username: 'u001000000021', name: 'X', department: 'Khoa ABC', role: 'employee', start_date: '01/09/2026' }, Yen).success);
t('tên đăng nhập đã có bị chặn', !c('employees', { username: 'u001000000020', name: 'X', department: 'Phòng ĐBCL', role: 'employee', start_date: '01/09/2026' }, Yen).success);

// 6. Sửa nhân viên: đồng bộ ASSIGNMENTS / UNITS
res = c('update-employee', { username: 'u001000000006', name: 'Khánh Mới', role: 'manager_lecturer' }, Yen);
t('HR sửa Khánh', res.success, res);
t('EMPLOYEES role vẫn employee', env.sheets.EMPLOYEES.data.find(x => x[0] === 'u001000000006')[3] === 'employee');
t('ASSIGNMENTS đổi tên + vai trò GV', (a => a[1] === 'Khánh Mới' && a[3] === 'giảng viên')(env.sheets.ASSIGNMENTS.data.find(x => x[0] === 'u001000000006')));
t('UNITS đổi tên trưởng', env.sheets.UNITS.data.find(x => x[2] === 'u001000000006')[3] === 'Khánh Mới');
res = c('update-employee', { username: 'u001000000004', department: 'Phòng ĐBCL' }, Yen);
t('đổi đơn vị chính của Đức', res.success && env.sheets.ASSIGNMENTS.data.find(x => x[0] === 'u001000000004' && x[4] === 'có')[2] === 'Phòng ĐBCL', res);
t('đổi sang đơn vị không có bị chặn', !c('update-employee', { username: 'u001000000004', department: 'Khoa ABC' }, Yen).success);

// 7. Xóa: không xóa trưởng đơn vị; xóa người thường xóa cả phân công
res = global.deleteEmployee({ username: 'u001000000007', role: 'admin' }, { username: 'u001000000002' });
t('không xóa được trưởng đơn vị', !res.success && /trưởng đơn vị/.test(res.message), res);
global.__reset();
res = global.deleteEmployee({ username: 'u001000000007', role: 'admin' }, { username: 'u001000000020' });
t('xóa nhân viên thường', res.success, res);
t('phân công cũng bị xóa', !env.sheets.ASSIGNMENTS.data.some(x => x[0] === 'u001000000020'));

console.log(`roles: ${pass} passed, ${fail} failed`);
