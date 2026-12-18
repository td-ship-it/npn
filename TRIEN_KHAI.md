# HRM nghỉ phép – bản v7 (HRM_V360)

## Mới trong v7: đăng nhập bằng mật khẩu
- Tên đăng nhập: số CCCD. Mật khẩu lần đầu: số CCCD → bắt buộc đổi ngay (máy chủ chặn mọi thao tác cho tới khi đổi).
- Mật khẩu mới: ≥ 8 ký tự, có chữ và số, không chứa số CCCD. Sai 5 lần → khóa 15 phút.
- Mật khẩu lưu dạng băm + salt trong Thuộc tính tập lệnh (PW_<cccd>), không nằm trong Google Sheet.
- Mọi người: nút "🔑 Đổi mật khẩu" ở thanh bên.
- HR: trang Nhân viên có cột "Mật khẩu" (Đã đổi/Chưa đổi) và nút 🔑 đặt lại mật khẩu về số CCCD
  (đăng xuất người đó, buộc đổi lại). HR không đặt lại được tài khoản admin và của chính mình.
- HR không tự xác nhận / trả lại đơn của chính mình.
- Phiên đăng nhập cũ tự hết hiệu lực sau khi cập nhật: mọi người đăng nhập lại.
- Phải cập nhật CẢ Code.gs VÀ index.html cùng lúc (giao diện cũ không gửi mật khẩu).

---
# Bản v6 (HRM_V350)

## Mới trong v6: người duyệt đơn của trưởng đơn vị
- Sheet UNITS thêm cột F `nguoi_duyet_truong_cccd`, G `nguoi_duyet_truong_ten` (đã điền: Nguyễn Đức Tuấn cho 14 đơn vị).
- Trưởng đơn vị tạo đơn → nếu cột F có CCCD: chờ người đó duyệt → HR xác nhận. Cột F trống: tự duyệt → HR như trước.
- Người duyệt thấy đơn của trưởng đơn vị trong "Chờ phê duyệt", nhận email, xem được phép và thống kê của các trưởng đó.
- "Kiểm tra dữ liệu" báo khi người duyệt không có trong EMPLOYEES.
- Chỉ thay đổi apps-script/Code.gs. index.html giữ nguyên bản v5.

---
# Bản v5 (HRM_V340)

Bản này gồm toàn bộ thay đổi của v4 (nghỉ hè/ngày lễ/nghỉ bù hè, bỏ trần 18 ngày, bỏ chọn đơn vị) và thêm:

## Vai trò chỉ ghi một nơi
| Thông tin | Ghi ở |
|---|---|
| Họ tên, email, ngày vào làm | EMPLOYEES |
| Quyền hệ thống | EMPLOYEES `role`: employee / hr / admin |
| Đơn vị chính, kiêm nhiệm | ASSIGNMENTS |
| Giảng viên hay nhân viên | ASSIGNMENTS `vai_tro`: giảng viên / nhân viên |
| Trưởng đơn vị | UNITS `head_cccd` (trưởng bộ môn tự động là giảng viên) |

- Bỏ bước chọn đơn vị khi đăng nhập.
- Trưởng đơn vị (theo UNITS) duyệt, xem thống kê, xem phép nhân viên dù cột role ghi employee.
- Trang Nhân viên (HR): hiện vai trò theo phân công, đơn vị chính, số đơn vị kiêm nhiệm.
  Thêm nhân viên mới tự tạo dòng ASSIGNMENTS. Sửa tên/CCCD/đơn vị chính tự cập nhật ASSIGNMENTS và UNITS.
  Không xóa được người đang là trưởng đơn vị.
- Nút "🔍 Kiểm tra dữ liệu" (trang Nhân viên): báo lỗi giữa EMPLOYEES, UNITS, ASSIGNMENTS.

## Đã sửa sẵn trong Google Sheet
- ASSIGNMENTS: 15 dòng "trưởng đơn vị" → trưởng bộ môn thành "giảng viên"; 3 dòng trưởng phòng kiêm nhiệm (Tươi, Tú Anh, Thành) thành "nhân viên".
- HOLIDAY_SETTINGS: nghỉ hè GV 07/06–25/06/2027; đã xóa nghỉ Tết riêng GV.
- LEAVE_REQUESTS: thêm tiêu đề cột R–T.

## Chưa sửa (chỉ làm SAU khi đã triển khai v5)
- EMPLOYEES: đổi role manager → employee, gộp dòng trùng. Chạy `chayMigration4_GonVaiTro` (có sao lưu).

## Kiểm thử
backend 75/75 · units 25/25 · holidays 22/22 · roles 38/38 · headapprover 28/28 · backend (có mật khẩu) 84/84. Đã chạy thử giao diện trên trình duyệt với dữ liệu giả.
