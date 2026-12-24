// Chuyển đổi v8: mã cũ dạng số → tên đăng nhập (dữ liệu giả)
const { install } = require('./gas-mock');
const env = install({
  EMPLOYEES: [['cccd','name','department','role','email','start_date','username_moi'],
    ['079000000001','Nguyễn Văn An','Phòng A','hr','an@x','01/01/2015','nvan'],
    [79000000002,'Trần Thị Bình','Phòng A','employee','binh@x','01/01/2018','ttbinh'],      // mất số 0
    ['079000000003','Lê Cường','Bộ môn B','employee','cuong@x','01/01/2010','lcuong']],
  ASSIGNMENTS: [['cccd','ho_ten','unit_name','vai_tro','la_chinh','ghi_chu'],
    ['079000000001','Nguyễn Văn An','Phòng A','nhân viên','có',''],
    ['079000000002','Trần Thị Bình','Phòng A','nhân viên','có',''],
    ['079000000003','Lê Cường','Bộ môn B','giảng viên','có','']],
  UNITS: [['unit_name','loai','head_cccd','head_name','ghi_chu','nguoi_duyet_truong_cccd','nguoi_duyet_truong_ten'],
    ['Phòng A','phòng','079000000001','Nguyễn Văn An','','079000000003','Lê Cường'],
    ['Bộ môn B','bộ môn','079000000003','Lê Cường','','','']],
  LEAVE_REQUESTS: [['id','employee_id','employee_name','department','from_date','to_date','days','reason','status','approver_id','approver_note','hr_confirm','hr_note','created_at','updated_at','attachment','history','half_day','return_info','leave_type'],
    ['LR079000000002','079000000002','Trần Thị Bình','Phòng A','01/03/2027','01/03/2027',1,'Việc riêng, gọi 0909123456','approved','079000000001','','','','','','',
     '[{"status":"pending","actor_id":"079000000002"},{"status":"approved","actor_id":"079000000001"}]','','','annual']],
  LOGS: [['timestamp','action','user_id','detail'], ['2026-12-01T00:00:00Z','LOGIN','079000000002','dept=Phòng A'],
         ['2026-12-02T00:00:00Z','APPROVE','079000000001','LR079000000002']],
  HOLIDAY_SETTINGS: [['year','type','from_date','to_date','note','created_by','created_at'], ['2026','summer','07/06/2027','25/06/2027','',79000000001,'']]
});
let pass = 0, fail = 0;
const t = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const G = global, c = env.call;
G.setPw_('079000000001', 'AnPass2026');
env.props['TOKEN_x'] = JSON.stringify({ cccd: '079000000001', expiry: Date.now() + 1e7, v: 2 });

G.__reset(); t('kiểm tra ok', G.chuyenDoi1_KiemTra().success);
env.sheets.EMPLOYEES.data[3][6] = 'Lê Cường'; G.__reset();
let r = G.chuyenDoi1_KiemTra(); t('user sai định dạng bị báo', !r.success && /không hợp lệ/.test(r.loi.join()), r);
env.sheets.EMPLOYEES.data[3][6] = 'lcuong'; G.__reset();
r = G.chuyenDoi2_ThucHien(); t('chuyển đổi', r.success, r);
G.__reset(); t('không chạy lại', !G.chuyenDoi2_ThucHien().success);
const L = env.sheets.LEAVE_REQUESTS.data[1];
t('đơn', L[0] === 'LRttbinh' && L[1] === 'ttbinh' && L[9] === 'nvan', L);
t('số điện thoại trong lý do giữ nguyên', /0909123456/.test(L[7]));
t('lịch sử', L[16] === '[{"status":"pending","actor_id":"ttbinh"},{"status":"approved","actor_id":"nvan"}]', L[16]);
t('nhật ký', env.sheets.LOGS.data[1][2] === 'ttbinh' && env.sheets.LOGS.data[2][3] === 'LRttbinh');
t('UNITS', env.sheets.UNITS.data[1][2] === 'nvan' && env.sheets.UNITS.data[1][5] === 'lcuong' && env.sheets.UNITS.data[0][2] === 'head_user');
t('ngày nghỉ hè created_by', env.sheets.HOLIDAY_SETTINGS.data[1][5] === 'nvan');
t('EMPLOYEES', env.sheets.EMPLOYEES.data.slice(1).map(x => x[0]).join() === 'nvan,ttbinh,lcuong' && env.sheets.EMPLOYEES.data[0][0] === 'username' && env.sheets.EMPLOYEES.data[0][6] === '');
t('mật khẩu giữ', c('login', { username: 'nvan', password: 'AnPass2026' }).success);
t('mặc định = user', c('login', { username: 'TTBinh', password: 'ttbinh' }).must_change_password === true);
t('phiên cũ bị xóa', !env.props['TOKEN_x']);
G.__reset(); r = G.chuyenDoi3_TimMaCu(); t('không còn mã cũ', r.tong_o === 0, r);
G.__reset(); t('xóa sao lưu', G.chuyenDoi4_XoaSaoLuu().sheets.length === 6);
console.log(`migration: ${pass} passed, ${fail} failed`);
