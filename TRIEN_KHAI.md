# HRM nghỉ phép – bản v8 (HRM_V400): đăng nhập bằng tên người dùng, bỏ CCCD

## Thay đổi
- Tên đăng nhập = chữ cái đầu của họ và tên đệm + tên, không dấu, chữ thường (Nguyễn Thành Tân → `nttan`).
  Gõ hoa/thường đều được. Trùng → viết đủ tên đệm cuối (`nthonggiang`, `nthuonggiang`). Quản trị: `admin`.
- Mật khẩu lần đầu (và sau khi HR bấm 🔑 đặt lại) = chính tên đăng nhập → bắt buộc đổi ngay.
  Mật khẩu mới: ≥ 8 ký tự, có chữ và số, không chứa tên đăng nhập.
- Người đã đổi mật khẩu ở bản v7: GIỮ NGUYÊN mật khẩu, chỉ đổi cách gõ tên đăng nhập.
- Tên đăng nhập là mã của mỗi người ở mọi sheet (EMPLOYEES, ASSIGNMENTS, UNITS, LEAVE_REQUESTS, LOGS,
  HOLIDAY_SETTINGS). Không còn CCCD trong dữ liệu, giao diện, file Excel xuất ra.
- UNITS: cột C đổi tên `head_user`, cột F `nguoi_duyet_truong_user`.
- Thêm nhân viên: hệ thống tự gợi ý tên đăng nhập từ họ tên, HR sửa được. HR đổi được tên đăng nhập
  (đơn nghỉ, đơn vị, mật khẩu chuyển theo).

## Đã chuẩn bị sẵn
- Sheet EMPLOYEES cột G `username_moi`: tên đăng nhập mới của 171 người (hàm chuyển đổi đọc cột này,
  xong sẽ tự xóa cột). Muốn đổi tên nào thì sửa thẳng ở cột G TRƯỚC khi chạy bước 3.

## Các bước triển khai (làm buổi tối, khoảng 15 phút)
1. Apps Script → mở Code.gs → xóa hết → dán `apps-script/Code.gs` mới → 💾 Lưu.
   CHƯA bấm Triển khai.
2. Ở ô chọn hàm (cạnh nút ▷ Chạy) chọn `chuyenDoi1_KiemTra` → ▷ Chạy.
   Nhật ký thực thi phải ghi "Sẵn sàng: 171 người ...". Nếu báo lỗi: sửa theo danh sách rồi chạy lại.
3. Chọn `chuyenDoi2_ThucHien` → ▷ Chạy. Hàm tự sao lưu 6 sheet (BK_V8_...), rồi chuyển toàn bộ dữ liệu,
   chuyển mật khẩu và đăng xuất mọi người. Chỉ chạy được một lần.
4. Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản: Phiên bản mới → Triển khai.
   (Địa chỉ Web App giữ nguyên.)
5. GitHub `td-ship-it/npn`: thay `public/index.html` (và thư mục `tests/`) → Commit. Cloudflare tự cập nhật.
6. Thử đăng nhập: `nttan` + mật khẩu hiện tại của anh; một người chưa đổi mật khẩu: tên + mật khẩu = tên.
   Trang Nhân viên → 🔍 Kiểm tra dữ liệu: không còn lỗi.
7. Chọn `chuyenDoi3_TimMaCu` → ▷ Chạy: phải ghi "Không còn mã cũ trong các sheet dữ liệu".
8. Sau vài ngày chạy ổn: chọn `chuyenDoi4_XoaSaoLuu` → ▷ Chạy (xóa mọi sheet BK_, kể cả các bản sao lưu cũ
   từ bản v5 vẫn còn CCCD).

## Xóa sạch hoàn toàn (tùy chọn)
Lịch sử phiên bản của Google Sheet vẫn giữ dữ liệu cũ có CCCD. Muốn sạch hẳn:
Tệp → Tạo bản sao (bản sao không mang lịch sử phiên bản) → đổi `SPREADSHEET_ID` trong Code.gs sang file mới
→ Lưu → Triển khai phiên bản mới → kiểm tra → xóa file cũ (hoặc cất nơi chỉ anh truy cập).

## Nếu có sự cố
Không tự khôi phục từ sheet BK_ (mật khẩu đã được chuyển sang tên mới). Chụp nhật ký thực thi và báo lại.

## Kiểm thử
`node tests/backend.test.js` (86), `units` (25), `holidays` (22), `roles` (32), `headapprover` (28),
`migration` (16) — tất cả đạt. Chuyển đổi đã chạy thử trên bản sao dữ liệu thật: 894 ô mã, 243 chỗ trong
lịch sử/nhật ký, mật khẩu chuyển đúng, không còn mã cũ, luồng duyệt (trưởng ĐV → ndtuan) chạy đúng.
