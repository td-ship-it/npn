// Kiểm thử: giảng viên theo ASSIGNMENTS, ngày lễ chung, nghỉ bù hè, bỏ trần 18 ngày. Dữ liệu giả.
const { install } = require('./gas-mock');
const H = (k) => ({ EMPLOYEES:['username','name','department','role','email','start_date'],
  LEAVE_REQUESTS:['id','employee_id','employee_name','department','from_date','to_date','days','reason','status','approver_id','approver_note','hr_confirm','hr_note','created_at','updated_at','attachment','history','half_day','return_info','leave_type'],
  LOGS:['timestamp','action','user_id','detail'], HOLIDAY_SETTINGS:['year','type','from_date','to_date','note','created_by','created_at'],
  UNITS:['unit_name','loai','head_user','head_name','ghi_chu'], ASSIGNMENTS:['username','ho_ten','unit_name','vai_tro','la_chinh','ghi_chu'] })[k];

const pad = n => String(n).padStart(2, '0');
const dmy = d => pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = new Date(); today.setHours(0, 0, 0, 0);
const ly = today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1;   // năm học hiện tại
const Y = ly + 1;                                                                    // năm có tháng 6 nghỉ hè
const nextMon = (() => { let d = plus(today, 21); while (d.getDay() !== 1) d = plus(d, 1); return d; })();
const holidayWed = plus(nextMon, 2);   // một ngày lễ chung giả định (thứ tư)

const env = install({
  EMPLOYEES: [H('EMPLOYEES'),
    ['u001000000001','An','Bộ môn Bào chế','manager','an@x','01/01/2010'],         // trưởng BM → GV
    ['u001000000002','Thành','Phòng ĐBCL','manager','thanh@x','01/01/2008'],        // trưởng phòng + GV BM
    ['u001000000003','Hoa','Phòng ĐBCL','employee','hoa@x','01/01/2019'],           // nhân viên
    ['u001000000006','Khánh','Phòng Đào tạo','manager','khanh@x','01/01/2009'],     // trưởng phòng không GV
    ['u001000000009','Lão','Bộ môn Bào chế','employee','lao@x','01/01/1990'],       // thâm niên lâu
    ['u001000000007','Yên','Phòng QTTH','hr','yen@x','01/01/2012']],
  UNITS: [H('UNITS'),
    ['Bộ môn Bào chế','bộ môn','u001000000001','An',''], ['Phòng ĐBCL','phòng','u001000000002','Thành',''],
    ['Phòng Đào tạo','phòng','u001000000006','Khánh',''], ['Phòng QTTH','phòng','u001000000007','Yên','']],
  ASSIGNMENTS: [H('ASSIGNMENTS'),
    ['u001000000001','An','Bộ môn Bào chế','trưởng đơn vị','có',''],
    ['u001000000002','Thành','Bộ môn Bào chế','giảng viên','có',''],
    ['u001000000002','Thành','Phòng ĐBCL','trưởng đơn vị','không',''],
    ['u001000000003','Hoa','Phòng ĐBCL','nhân viên','có',''],
    ['u001000000006','Khánh','Phòng Đào tạo','trưởng đơn vị','có',''],
    ['u001000000009','Lão','Bộ môn Bào chế','nhân viên','có',''],
    ['u001000000007','Yên','Phòng QTTH','nhân viên','có','']],
  HOLIDAY_SETTINGS: [H('HOLIDAY_SETTINGS'),
    [ly, 'summer', `07/06/${Y}`, `25/06/${Y}`, '', 'x', ''],
    [ly, 'le_khac', dmy(holidayWed), dmy(holidayWed), 'Ngày lễ giả định', 'x', '']],
  LEAVE_REQUESTS: [H('LEAVE_REQUESTS')], LOGS: [H('LOGS')]
});
let pass = 0, fail = 0;
function t(name, cond, extra) { if (cond) pass++; else { fail++; console.log('FAIL:', name, extra !== undefined ? JSON.stringify(extra) : ''); } }
const c = env.call;
const login = username => c('login', { username });
const tok = username => login(username).token;
const An = tok('u001000000001'), Thanh = tok('u001000000002'), Hoa = tok('u001000000003'), Khanh = tok('u001000000006');
const req = (token, extra) => c('leave-request', Object.assign({ reason: 'Việc riêng' }, extra), token);
const rowOf = id => env.sheets.LEAVE_REQUESTS.data.find(x => x[0] === id);

// 1. Giảng viên theo người
t('Thành (dòng giảng viên) là GV', login('u001000000002').user.is_lecturer === true);
t('An (trưởng bộ môn) là GV', login('u001000000001').user.is_lecturer === true);
t('Khánh (trưởng phòng, không dòng GV) không là GV', login('u001000000006').user.is_lecturer === false);
t('Hoa (nhân viên) không là GV', login('u001000000003').user.is_lecturer === false);

// 2. Bỏ trần 18 ngày
const lao = login('u001000000009').user;
t('thâm niên ~36 năm → 12 + 7 = 19 ngày (không bị chặn 18)', lao.annual_leave_days === 12 + Math.floor(lao.seniority_years / 5) && lao.annual_leave_days > 18, lao.annual_leave_days);

// 3. Ngày lễ chung không tính vào số ngày phép
let r = req(Hoa, { from_date: dmy(nextMon), to_date: dmy(plus(nextMon, 4)) });
t('Thứ 2–6 có 1 ngày lễ → 4 ngày', r.success && r.days === 4, r);
r = req(Hoa, { from_date: dmy(holidayWed), to_date: dmy(holidayWed), half_day: 'morning' });
t('nửa ngày rơi vào ngày lễ bị chặn', !r.success && /lễ/.test(r.message), r);
r = req(Khanh, { from_date: dmy(holidayWed), to_date: dmy(holidayWed) });
t('đơn chỉ gồm ngày lễ bị chặn', !r.success && /lễ/.test(r.message), r);

// 4. Nghỉ hè: GV bị chặn phép năm; nhân viên vẫn tạo được
r = req(Thanh, { from_date: `08/06/${Y}`, to_date: `09/06/${Y}` });
t('GV tạo phép năm trong kỳ nghỉ hè bị chặn', !r.success && r.is_holiday_block, r);
r = req(Khanh, { from_date: `08/06/${Y}`, to_date: `09/06/${Y}` });
t('trưởng phòng không GV vẫn xin phép trong tháng 6', r.success, r);

// 5. Nghỉ bù hè
const before = login('u001000000002').user;
r = req(Thanh, { leave_type: 'summer_comp', from_date: `01/06/${Y}`, to_date: `04/06/${Y}` });
t('GV nghỉ bù trong tháng 6, ngoài kỳ hè → thành công', r.success && r.leave_type === 'summer_comp', r);
const idComp = r.request_id;
t('đơn nghỉ bù lưu leave_type', rowOf(idComp)[19] === 'summer_comp');
t('đơn nghỉ bù đi qua trưởng BM (pending)', rowOf(idComp)[8] === 'pending' && rowOf(idComp)[3] === 'Bộ môn Bào chế');
const after = login('u001000000002').user;
t('nghỉ bù không trừ phép năm', after.pending_leave_days === before.pending_leave_days && after.used_leave_days === before.used_leave_days, [before.pending_leave_days, after.pending_leave_days]);
t('đếm số ngày nghỉ bù', after.summer_comp_days === r.days, after.summer_comp_days);
t('trưởng BM duyệt được đơn nghỉ bù', c('approve', { request_id: idComp }, An).success);
t('sau duyệt vẫn không trừ phép năm', login('u001000000002').user.used_leave_days === before.used_leave_days);
r = req(Thanh, { leave_type: 'summer_comp', from_date: `10/06/${Y}`, to_date: `11/06/${Y}` });
t('nghỉ bù trùng kỳ hè bị chặn', !r.success && /ngoài thời gian nghỉ hè/.test(r.message), r);
r = req(Thanh, { leave_type: 'summer_comp', from_date: dmy(plus(nextMon, 14)), to_date: dmy(plus(nextMon, 14)) });
t('nghỉ bù ngoài tháng 6 bị chặn', !r.success && /tháng 6/.test(r.message), r);
r = req(Hoa, { leave_type: 'summer_comp', from_date: `01/06/${Y}`, to_date: `01/06/${Y}` });
t('nhân viên không được nghỉ bù hè', !r.success && /giảng viên/.test(r.message), r);
r = req(Thanh, { leave_type: 'summer_comp', from_date: `28/06/${Y}`, to_date: `30/06/${Y}` });
t('nghỉ bù cuối tháng 6 thành công', r.success, r);
t('danh sách đơn có leave_type', (c('leave-requests', { scope: 'mine' }, Thanh).requests || []).some(x => x.leave_type === 'summer_comp'));

console.log(`holidays: ${pass} passed, ${fail} failed`);
