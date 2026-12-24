// Kiểm thử luồng phân định đơn vị (UNITS + ASSIGNMENTS). Dữ liệu giả.
const { install } = require('./gas-mock');
const H = (k) => ({ EMPLOYEES:['username','name','department','role','email','start_date'],
  LEAVE_REQUESTS:['id','employee_id','employee_name','department','from_date','to_date','days','reason','status','approver_id','approver_note','hr_confirm','hr_note','created_at','updated_at','attachment','history','half_day','return_info'],
  LOGS:['timestamp','action','user_id','detail'], HOLIDAY_SETTINGS:['year','type','from_date','to_date','note','created_by','created_at'],
  UNITS:['unit_name','loai','head_user','head_name','ghi_chu'],
  ASSIGNMENTS:['username','ho_ten','unit_name','vai_tro','la_chinh','ghi_chu'] })[k];
const env = install({
  EMPLOYEES: [H('EMPLOYEES'),
    ['u001000000001','An','Bộ môn Bào chế','manager','an@x','01/01/2010'],
    ['u001000000002','Thành','Phòng ĐBCL','manager','thanh@x','01/01/2008'],
    ['u001000000003','Hoa','Phòng ĐBCL','employee','hoa@x','01/01/2019'],
    ['u001000000004','Đức','Bộ môn Bào chế','employee','duc@x','01/01/2021'],
    ['u001000000005','Lan','Bộ môn Hóa dược','manager','lan@x','01/01/2012'],
    ['u001000000006','Khánh','Phòng Đào tạo','manager','khanh@x','01/01/2009'],
    ['u001000000007','Yên','Phòng QTTH','hr','yen@x','01/01/2012']],
  UNITS: [H('UNITS'),
    ['Bộ môn Bào chế','bộ môn','u001000000001','An',''],
    ['Phòng ĐBCL','phòng','u001000000002','Thành',''],
    ['Bộ môn Hóa dược','bộ môn','u001000000005','Lan',''],
    ['Phòng Đào tạo','phòng','u001000000006','Khánh',''],
    ['Phòng QTTH','phòng','u001000000007','Yên',''],
    ['Bộ môn Trống','bộ môn','','','Chưa có trưởng']],
  ASSIGNMENTS: [H('ASSIGNMENTS'),
    ['u001000000001','An','Bộ môn Bào chế','trưởng đơn vị','có',''],
    ['u001000000002','Thành','Phòng ĐBCL','trưởng đơn vị','không','Trưởng phòng kiêm'],
    ['u001000000002','Thành','Bộ môn Bào chế','giảng viên','có',''],
    ['u001000000003','Hoa','Phòng ĐBCL','nhân viên','có',''],
    ['u001000000004','Đức','Bộ môn Bào chế','nhân viên','có',''],
    ['u001000000004','Đức','Bộ môn Trống','nhân viên','không','Kiêm nhiệm'],
    ['u001000000005','Lan','Bộ môn Hóa dược','trưởng đơn vị','có',''],
    ['u001000000005','Lan','Phòng Đào tạo','nhân viên','không','Kiêm nhiệm'],
    ['u001000000006','Khánh','Phòng Đào tạo','trưởng đơn vị','có',''],
    ['u001000000007','Yên','Phòng QTTH','nhân viên','có','HR']],
  LEAVE_REQUESTS: [H('LEAVE_REQUESTS')], LOGS: [H('LOGS')], HOLIDAY_SETTINGS: [H('HOLIDAY_SETTINGS')]
});
let pass = 0, fail = 0;
function t(name, cond, extra) { if (cond) pass++; else { fail++; console.log('FAIL:', name, extra !== undefined ? JSON.stringify(extra) : ''); } }
const c = env.call;
const tok = (username) => c('login', { username }).token;
const An = tok('u001000000001'), Thanh = tok('u001000000002'), Hoa = tok('u001000000003'), Duc = tok('u001000000004'),
      Lan = tok('u001000000005'), Khanh = tok('u001000000006'), Yen = tok('u001000000007');
t('all logins ok', [An, Thanh, Hoa, Duc, Lan, Khanh, Yen].every(Boolean));
let me = c('login', { username: 'u001000000005' }).user;
t('login returns units for kiêm nhiệm', me.units.length === 2 && me.units.some(u => u.primary && u.unit === 'Bộ môn Hóa dược'), me.units);
t('login returns headed_units + is_manager', me.headed_units.join() === 'Bộ môn Hóa dược' && me.is_manager === true, me);
me = c('login', { username: 'u001000000003' }).user;
t('staff is not manager', me.is_manager === false && me.units.length === 1, me);

const nextMon = (() => { const d = new Date(); d.setDate(d.getDate() + 21); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; })();
const dmy = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const req = (token, extra = {}) => c('leave-request', Object.assign({ from_date: dmy(nextMon), to_date: dmy(plus(nextMon, 1)), reason: 'Việc riêng' }, extra), token);
const rowOf = (id) => env.sheets.LEAVE_REQUESTS.data.find(x => x[0] === id);
const reqsSeenBy = (token) => (c('leave-requests', { scope: 'team' }, token).requests || []).map(r => r.employee_name);

// 1. Đơn vị mặc định = đơn vị chính
let r = req(Thanh);
t('Thành (giảng viên BM Bào chế, trưởng phòng ĐBCL) default unit = BM Bào chế', r.success && rowOf(r.request_id)[3] === 'Bộ môn Bào chế', r);
t('Thành không tự duyệt đơn giảng viên → pending', rowOf(r.request_id)[8] === 'pending');
const idThanh = r.request_id;

// 2. Trưởng BM tự duyệt đơn của BM mình
r = req(An);
t('An (trưởng BM Bào chế) self-approves', r.success && rowOf(r.request_id)[8] === 'approved' && rowOf(r.request_id)[9] === 'u001000000001', r);

// 3. Phân quyền duyệt
const idHoa = req(Hoa).request_id;
t('Thành (trưởng ĐBCL) approves staff Hoa', c('approve', { request_id: idHoa }, Thanh).success);
t('An cannot approve Hoa (not head of ĐBCL)', !c('approve', { request_id: idHoa }, An).success);
t('Thành cannot approve Thành BM request (head is An)', !c('approve', { request_id: idThanh }, Thanh).success);
t('An approves Thành BM request', c('approve', { request_id: idThanh }, An).success);
const idDuc = req(Duc).request_id;
t('Thành cannot approve Đức (BM Bào chế)', !c('approve', { request_id: idDuc }, Thanh).success);
t('An approves Đức', c('approve', { request_id: idDuc }, An).success);
t('canApprove: Thành can approve (head of ĐBCL)', c('leave-requests', { scope: 'team' }, Thanh).success);

// 4. Đơn luôn đứng tên đơn vị chính: unit_name gửi lên bị bỏ qua
r = req(Lan, { unit_name: 'Phòng Đào tạo' });
t('unit_name ignored → Lan stays on primary Hóa dược (self-approved)', r.success && rowOf(r.request_id)[3] === 'Bộ môn Hóa dược' && rowOf(r.request_id)[8] === 'approved', r);
const idLan = r.request_id;
t('Khánh (head of Lan kiêm nhiệm unit) cannot approve Lan', !c('approve', { request_id: idLan }, Khanh).success);
r = req(Thanh, { unit_name: 'Phòng ĐBCL', from_date: dmy(plus(nextMon, 10)), to_date: dmy(plus(nextMon, 10)) });
t('Thành cannot self-approve via kiêm nhiệm unit (goes to BM Bào chế, pending)', r.success && rowOf(r.request_id)[3] === 'Bộ môn Bào chế' && rowOf(r.request_id)[8] === 'pending', r);

// 5. Đơn vị chính chưa có trưởng → không tạo được đơn
env.sheets.EMPLOYEES.data.push(['u001000000008','Mai','Bộ môn Trống','employee','mai@x','01/01/2020']);
env.sheets.ASSIGNMENTS.data.push(['u001000000008','Mai','Bộ môn Trống','nhân viên','có','']);
r = req(tok('u001000000008'));
t('primary unit without head blocks filing', !r.success && /chưa có trưởng/.test(r.message), r);


// 7. Phạm vi xem
const seenByAn = reqsSeenBy(An), seenByThanh = reqsSeenBy(Thanh);
t('An sees BM Bào chế requests (Đức, Thành)', seenByAn.indexOf('Đức') !== -1 && seenByAn.indexOf('Thành') !== -1, seenByAn);
t('An does NOT see Hoa (ĐBCL)', seenByAn.indexOf('Hoa') === -1, seenByAn);
t('Thành sees Hoa (ĐBCL)', seenByThanh.indexOf('Hoa') !== -1, seenByThanh);
t('Thành does NOT see Đức (BM Bào chế)', seenByThanh.indexOf('Đức') === -1, seenByThanh);

// 8. Thông báo kiêm nhiệm khi trưởng BM Hóa dược tự duyệt → gửi cho trưởng Phòng Đào tạo
env.mails.length = 0;
r = req(Lan, { from_date: dmy(plus(nextMon, 30)), to_date: dmy(plus(nextMon, 31)) });
const kiemNhiem = env.mails.filter(m => /Thông báo kiêm nhiệm/.test(m.subj));
t('self-approved Lan notifies Khánh (Phòng Đào tạo) as kiêm nhiệm', kiemNhiem.some(m => m.to === 'khanh@x'), env.mails);
t('no notice to Lan herself', !kiemNhiem.some(m => m.to === 'lan@x'));

// 9. Đơn chờ duyệt của nhân viên đi tới đúng trưởng đơn vị
env.mails.length = 0;
req(Duc, { from_date: dmy(plus(nextMon, 60)), to_date: dmy(plus(nextMon, 61)) });
t('Đức request emails An (head BM Bào chế)', env.mails.some(m => m.to === 'an@x' && /Cần duyệt/.test(m.subj)), env.mails);

console.log(`units: ${pass} passed, ${fail} failed`);
