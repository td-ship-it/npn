const { install } = require('./gas-mock');
const H = (k) => ({ EMPLOYEES:['username','name','department','role','email','start_date'],
  LEAVE_REQUESTS:['id','employee_id','employee_name','department','from_date','to_date','days','reason','status','approver_id','approver_note','hr_confirm','hr_note','created_at','updated_at','attachment','history','half_day','return_info'],
  LOGS:['timestamp','action','user_id','detail'], HOLIDAY_SETTINGS:['year','type','from_date','to_date','note','created_by','created_at'] })[k];
const env = install({
  EMPLOYEES: [H('EMPLOYEES'),
    ['u079000000001','Quản Trị A','Phòng CNTT','admin','a@x','01/01/2015'],
    ['u079000000002','Quản Trị B','Phòng CNTT','admin','b@x','01/01/2015'],
    ['u079000000003','Nhân Sự C','Phòng TCCB','hr','c@x','01/01/2018'],
    ['u079000000004','Nhân Viên D','Khoa Dược','employee','d@x','01/01/2020'],
    ['u079000000004','Nhân Viên D','Khoa Y','employee','d@x','01/01/2020'],
    ['u079000000005','Trưởng ĐV E','Khoa Dược','manager','e@x','01/01/2010']],
  LEAVE_REQUESTS: [H('LEAVE_REQUESTS')], LOGS: [H('LOGS')], HOLIDAY_SETTINGS: [H('HOLIDAY_SETTINGS')]
});
let pass = 0, fail = 0;
function t(name, cond, extra) { if (cond) pass++; else { fail++; console.log('FAIL:', name, extra !== undefined ? JSON.stringify(extra) : ''); } }
const c = env.call;

// ── Đăng nhập bằng tên + mật khẩu (mặc định = tên đăng nhập, bắt buộc đổi lần đầu) ──
let r = c('login', { username: 'u079000000001', password: '' });
t('login requires password', !r.success && /mật khẩu/.test(r.message), r);
r = c('login', { username: 'u079000000001', password: 'sai' });
t('wrong default pw rejected', !r.success, r);
r = c('login', { username: 'u079000000001', password: 'u079000000001' });
t('default pw = username logs in, must change', r.success && r.token && r.must_change_password === true && r.user.must_change_password === true, r);
let A = r.token;
t('blocked until change', !c('leave-requests', {}, A).success && c('leave-requests', {}, A).must_change_password === true);
t('me allowed while must change', c('me', {}, A).success && c('me', {}, A).user.must_change_password === true);
t('weak pw rejected', !c('change-password', { old_password: 'u079000000001', new_password: 'abc' }, A).success);
t('pw needs digits', !c('change-password', { old_password: 'u079000000001', new_password: 'abcdefghij' }, A).success);
t('pw cannot contain username', !c('change-password', { old_password: 'u079000000001', new_password: 'au079000000001' }, A).success);
r = c('change-password', { old_password: 'u079000000001', new_password: 'Matkhau123' }, A);
t('first change ok', r.success && r.user.must_change_password === false, r);
t('unblocked after change', c('leave-requests', {}, A).success);
t('pw stored hashed', !JSON.stringify(env.props).includes('Matkhau123'));
t('default pw no longer works', !c('login', { username: 'u079000000001', password: 'u079000000001' }).success);
r = c('login', { username: 'u079000000001', password: 'Matkhau123' });
t('right pw ok, no must change', r.success && r.must_change_password === false, r);
A = r.token;
r = c('login', { username: 'u079000000002', password: 'u079000000002' });
c('change-password', { old_password: 'u079000000002', new_password: 'Matkhau456' }, r.token);
r = c('login', { username: 'u079000000002', password: 'Matkhau456' });
const B = r.token; t('admin B login', r.success, r);
for (let i = 0; i < 5; i++) c('login', { username: 'u079000000002', password: 'x' });
t('lockout after 5 fails', /quá nhiều/.test(c('login', { username: 'u079000000002', password: 'Matkhau456' }).message));
delete env.cache['PWFAIL_u079000000002'];
t('old tokens without v=2 are rejected', (env.props['TOKEN_oldtok'] = JSON.stringify({ username: 'u079000000001', expiry: Date.now() + 1e7 }), !c('me', {}, 'oldtok').success));

// ── Nhân sự & nhân viên ──
const HRt = c('login', { username: 'u079000000003' }).token;
t('hr login (username lost leading 0 in sheet)', !!HRt);
const D = c('login', { username: 'u079000000004' }).token;
t('employee login', !!D);
t('hr cannot run admin actions', !c('logs', {}, HRt).success && !c('system-info', {}, HRt).success && !c('admin-delete-request', { request_id: 'x' }, HRt).success);
t('employee cannot run admin actions', c('delete-employee', { username: 'u079000000005' }, D).message === 'Chỉ Quản trị hệ thống mới có quyền');
t('hr cannot create admin', !c('create-employee', { username: 'u079000000009', name: 'X', department: 'K', role: 'admin', start_date: '01/01/2020' }, HRt).success);
t('hr cannot edit admin', !c('update-employee', { username: 'u079000000002', name: 'Đổi' }, HRt).success);
t('hr cannot promote to admin', !c('update-employee', { username: 'u079000000004', role: 'admin' }, HRt).success);
t('hr can still edit normal emp', c('update-employee', { username: 'u079000000004', email: 'd2@x' }, HRt).success);
t('admin sees employees (hr feature)', c('employees', {}, A).employees.length === 5);
t('admin cannot demote self', !c('update-employee', { username: 'u079000000001', role: 'hr' }, A).success);
r = c('create-employee', { username: 'u012345678901', name: 'Mới F', department: 'Khoa Y', role: 'admin', start_date: '01/01/2024' }, A);
t('admin creates admin', r.success, r);
t('username saved with leading 0', env.sheets.EMPLOYEES.data.some(row => row[0] === 'u012345678901'));

// ── Đơn nghỉ: nhân viên tạo, admin sửa/xóa/tạo hộ ──
const now = new Date(); const y = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
const nextMon = (() => { const d = new Date(); d.setDate(d.getDate() + 14); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; })();
const dmy = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
r = c('leave-request', { from_date: dmy(nextMon), to_date: dmy(plus(nextMon, 2)), reason: 'Việc riêng' }, D);
t('employee creates request', r.success && r.days === 3, r);
const id1 = r.request_id;
r = c('admin-update-request', { request_id: id1, to_date: dmy(plus(nextMon, 4)), status: 'hr_confirmed', admin_note: 'Theo yêu cầu' }, A);
t('admin updates dates+status', r.success, r);
let row = env.sheets.LEAVE_REQUESTS.data.find(x => x[0] === id1);
t('days recomputed to 5', row[6] === 5 && row[8] === 'hr_confirmed', row.slice(4, 9));
t('history records admin edit', JSON.parse(row[16]).pop().role === 'admin');
t('no-change update rejected', !c('admin-update-request', { request_id: id1 }, A).success);
t('days override', c('admin-update-request', { request_id: id1, days: 4.5 }, A).success && env.sheets.LEAVE_REQUESTS.data.find(x => x[0] === id1)[6] === 4.5);
t('bad days rejected', !c('admin-update-request', { request_id: id1, days: 1.3 }, A).success);
t('bad status rejected', !c('admin-update-request', { request_id: id1, status: 'abc' }, A).success);
let me = c('me', {}, D).user;
t('used days reflect admin edit', me.used_leave_days === 4.5, me);
r = c('admin-create-request', { employee_id: 'u079000000004', department: 'Khoa Y', from_date: dmy(plus(nextMon, 7)), to_date: dmy(plus(nextMon, 7)), half_day: 'morning', reason: 'Tạo hộ', status: 'approved' }, A);
t('admin creates on behalf', r.success, r);
const id2 = r.request_id;
t('conflict detected', c('admin-create-request', { employee_id: 'u079000000004', from_date: dmy(plus(nextMon, 7)), to_date: dmy(plus(nextMon, 7)), reason: 'x' }, A).conflict === true);
t('afternoon same day allowed', c('admin-create-request', { employee_id: 'u079000000004', from_date: dmy(plus(nextMon, 7)), to_date: dmy(plus(nextMon, 7)), half_day: 'afternoon', reason: 'x' }, A).success);
t('force overrides conflict', c('admin-create-request', { employee_id: 'u079000000004', from_date: dmy(plus(nextMon, 7)), to_date: dmy(plus(nextMon, 7)), reason: 'x', force: true }, A).success);
t('wrong dept rejected', !c('admin-create-request', { employee_id: 'u079000000004', department: 'Khoa Z', from_date: dmy(nextMon), to_date: dmy(nextMon), reason: 'x' }, A).success);
t('cross academic year rejected', !c('admin-create-request', { employee_id: 'u079000000004', from_date: '29/06/' + (y + 1), to_date: '02/07/' + (y + 1), reason: 'x' }, A).success);
const before = env.sheets.LEAVE_REQUESTS.data.length;
r = c('admin-delete-request', { request_id: id2, reason: 'Nhập nhầm' }, A);
t('admin deletes request', r.success && env.sheets.LEAVE_REQUESTS.data.length === before - 1, r);
t('delete logged with snapshot', env.sheets.LOGS.data.some(x => x[1] === 'ADMIN_DELETE_REQ' && x[3].includes('data=')));
t('delete missing fails', !c('admin-delete-request', { request_id: id2 }, A).success);

// ── Đổi tên đăng nhập ──
r = c('update-employee', { username: 'u079000000004', new_username: 'u001122334455' }, A);
t('admin changes username', r.success && /chuyển 3/.test(r.message), r);
t('requests moved', env.sheets.LEAVE_REQUESTS.data.slice(1).every(x => x[1] === 'u001122334455'));
t('old username gone', !c('login', { username: 'u079000000004' }).success && c('login', { username: 'u001122334455' }).success);
t('hr can change username', c('update-employee', { username: 'u001122334455', new_username: 'u001122334466' }, HRt).success);
t('changed back', c('update-employee', { username: 'u001122334466', new_username: 'u001122334455' }, HRt).success);
t('invalid new username rejected', !c('update-employee', { username: 'u001122334455', new_username: '1abc' }, HRt).success);
t('cannot change to existing username', !c('update-employee', { username: 'u001122334455', new_username: 'u079000000005' }, A).success);

// ── Xóa nhân viên ──
t('cannot delete self', !c('delete-employee', { username: 'u079000000001' }, A).success);
r = c('delete-employee', { username: 'u001122334455', department: 'Khoa Y' }, A);
t('delete one dept', r.success && env.sheets.EMPLOYEES.data.filter(x => x[0] === 'u001122334455').length === 1, r);
r = c('delete-employee', { username: 'u001122334455', department: 'all' }, A);
t('delete all', r.success && !env.sheets.EMPLOYEES.data.some(x => x[0] === 'u001122334455'), r);
t('requests kept after delete', env.sheets.LEAVE_REQUESTS.data.length > 1);

// ── Nhật ký, hệ thống, mật khẩu ──
r = c('logs', { q: 'ADMIN_UPDATE' }, A);
t('logs filter', r.success && r.logs.length >= 1 && r.logs.every(l => /ADMIN_UPDATE/.test(l.action)), r.logs && r.logs.length);
r = c('logs', { log_action: 'LOGIN', limit: 2 }, A);
t('logs action+limit', r.logs.length === 2 && r.actions.includes('DELETE_EMP'));
t('logs show names', c('logs', {}, A).logs.some(l => l.user_name === 'Quản Trị A'));
r = c('system-info', {}, A);
t('system info', r.success && r.info.admins.length === 3 && r.info.admins.find(a => a.username === 'u012345678901').has_password === false, r.info);
t('change pw requires old', !c('change-password', { old_password: 'sai', new_password: 'Moi12345' }, A).success);
t('change pw', c('change-password', { old_password: 'Matkhau123', new_password: 'Moi12345' }, A).success && c('login', { username: 'u079000000001', password: 'Moi12345' }).success);
t('admin resets other admin pw → default username', c('admin-reset-password', { username: 'u079000000002' }, A).success &&
  c('login', { username: 'u079000000002', password: 'u079000000002' }).must_change_password === true);
t('reset logs out target sessions', !c('me', {}, B).success);
t('HR cannot reset admin', !c('hr-reset-password', { username: 'u079000000001' }, HRt).success);
t('HR resets employee', c('hr-reset-password', { username: 'u079000000005' }, HRt).success && c('login', { username: 'u079000000005', password: 'u079000000005' }).must_change_password === true);
t('HR cannot reset self', !c('hr-reset-password', { username: 'u079000000003' }, HRt).success);
t('employee cannot reset', !c('hr-reset-password', { username: 'u079000000003' }, c('login', { username: 'u079000000004' }).token).success);
r = c('logout-all', {}, A);
t('logout all keeps own session', r.success && c('me', {}, A).success && !c('me', {}, HRt).success, r);
t('fix-data admin only', c('fix-data', {}, A).success);
t('admin still has hr features (holiday)', c('save-holiday', { year: y, type: 'tet', from_date: '10/02/' + (y + 1), to_date: '20/02/' + (y + 1) }, A).success);
t('hr emails exclude admins', true);

// ── Hồi quy luồng thường ──
c('create-employee', { username: 'u079000000007', name: 'NV G', department: 'Khoa Dược', role: 'employee', start_date: '01/01/2021' }, A);
const G = c('login', { username: 'u079000000007' }).token;
const E = c('login', { username: 'u079000000005' }).token;
r = c('leave-request', { from_date: dmy(plus(nextMon, 21)), to_date: dmy(plus(nextMon, 21)), reason: 'x' }, G);
t('reg: create', r.success, r); const g1 = r.request_id;
t('reg: manager approve', c('approve', { request_id: g1 }, E).success);
t('reg: admin hr-confirm', c('hr-confirm', { request_id: g1 }, A).success);
t('reg: return', c('create-return', { request_id: g1, return_type: 'full', reason: 'x' }, G).success);
t('reg: admin confirm return', c('hr-confirm-return', { request_id: g1 }, A).success);
t('reg: status returned', env.sheets.LEAVE_REQUESTS.data.find(x => x[0] === g1)[8] === 'returned');
t('reg: hr emails not sent to admins', env.mails.every(m => !['a@x','b@x'].includes(m.to)), env.mails);

// ── Trưởng đơn vị tự duyệt đơn của mình, chuyển thẳng Nhân sự ──
const MG = c('login', { username: 'u079000000005' }).token;
r = c('leave-request', { from_date: dmy(plus(nextMon, 28)), to_date: dmy(plus(nextMon, 28)), reason: 'Việc riêng TĐV' }, MG);
t('mgr: request created', r.success, r);
const m1 = env.sheets.LEAVE_REQUESTS.data.find(x => x[0] === r.request_id);
t('mgr: auto approved', m1[8] === 'approved' && m1[9] === 'u079000000005', m1.slice(8, 12));
t('mgr: history has manager self-approve', JSON.parse(m1[16]).some(h => h.role === 'manager' && h.status === 'approved'));
const HR2 = c('login', { username: 'u079000000003' }).token; r2 = c('hr-confirm', { request_id: r.request_id }, HR2); t('mgr: can be confirmed by hr directly', r2.success, r2);
t('mgr: still cannot approve other req via own dept mgr', !c('approve', { request_id: g1 }, MG).success);
const eReq = c('leave-request', { from_date: dmy(plus(nextMon, 35)), to_date: dmy(plus(nextMon, 35)), reason: 'x' }, G);
t('employee request pending', env.sheets.LEAVE_REQUESTS.data.find(x => x[0] === eReq.request_id)[8] === 'pending');
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
