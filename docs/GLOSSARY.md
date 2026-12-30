# Bảng thuật ngữ miền nghiệp vụ

Quy ước: tài liệu sản phẩm và giao diện dùng thuật ngữ tiếng Việt; mã nguồn, SQL và API dùng định danh tiếng Anh tương ứng.

| Thuật ngữ tiếng Việt | Định danh tiếng Anh (code/DB) | Giải nghĩa |
|---|---|---|
| Nhà | `household` (`households`) | Đơn vị cô lập và chia sẻ dữ liệu cao nhất. Một tài khoản có thể thuộc nhiều nhà. |
| Thành viên | `member` (`household_members`) | Tài khoản đã đăng nhập thuộc một nhà, mang một trong bốn vai trò: `owner`, `admin`, `member`, `viewer`. |
| Người dùng đồ | `person` (`persons`) | Đối tượng mà món đồ phục vụ (người lớn, trẻ em, em bé, thú cưng). Có thể gắn hoặc không gắn với tài khoản qua `linked_user_id`. |
| Món | `item` (`items`) | Đồ dùng mà nhà theo dõi (ví dụ: "Dầu gội của Ba"). Lưu thông tin mặc định, ngưỡng tối thiểu và trạng thái theo dõi hạn. |
| Lô | `lot` (`stock_lots`) | Nhóm bao bì cùng hạn sử dụng và cùng trạng thái mở. Luôn tồn tại ít nhất một lô khi còn hàng, kể cả món không theo dõi hạn. |
| Biến động kho | `movement` (`stock_movements`) | Một dòng sổ cái ghi lại mỗi lần nhập (`purchase`), dùng (`consume`), mở (`open`), bỏ (`discard`), kiểm kê (`adjust`) hoặc hoàn tác (`undo`). |
| Danh mục | `category` (`categories`) | Chiều phân loại "loại gì", tổ chức thành cây 2 cấp (`parent_id`), sao chép từ `category_templates` khi tạo nhà. |
| Vị trí | `location` (`locations`) | Chiều phân loại "để ở đâu" (ví dụ: Bếp, Phòng tắm chính, Tủ thuốc), sao chép từ `location_templates`. |
| Cửa hàng | `store` (`stores`) | Nơi mua hàng, gắn vào lô (`stock_lots.store_id`) và hóa đơn (`purchases.store_id`) để thống kê chi tiêu. |
| Hóa đơn / Lần mua | `purchase` (`purchases`) | Nhóm các lô nhập trong cùng một lần đi chợ, lưu `store_id`, `purchased_at` và tổng tiền thực trả (`total_paid`). |
| Danh sách mua sắm | `shopping list` (`shopping_list_items`) | Các món cần mua, gồm mục tự động (`source = 'auto'`) khi chạm ngưỡng và mục nhập tay (`source = 'manual'`). Đồng bộ realtime. |
| Hạn dùng sau khi mở (PAO) | `pao_days` | Period After Opening: số ngày được dùng an toàn kể từ khi mở nắp bao bì (ví dụ sữa công thức 21 ngày, mascara 90 ngày). |
| Hạn hiệu lực | `effective_expiry` | Ngày (`date`) hết hạn thực tế của lô: `min(expiry_date, (opened_at theo múi giờ nhà)::date + pao_days)` (bỏ qua giá trị `NULL`). |
| Ngưỡng tối thiểu | `min_quantity` | Mức tồn kho để coi là "sắp hết hàng" và tự động thêm vào danh sách mua (khi `quantity <= min_quantity`). |
| Mức mua bù | `restock_to` | Số lượng mục tiêu khi mua bổ sung (`restock_to IS NULL OR restock_to > min_quantity`). Nếu để trống, mức cần đạt là `min_quantity + 1`. |
| Mã thao tác phía máy khách | `client_op_id` | UUID do client sinh cho mỗi thao tác kho; có ràng buộc `UNIQUE (household_id, client_op_id)` trên `stock_movements` để gửi lại không bị thực thi hai lần. |
| Bản chụp dữ liệu nhà | `snapshot` (`get_household_snapshot`) | Một RPC tải toàn bộ dữ liệu hoạt động của nhà (món, lô, danh mục, vị trí, người, danh sách mua) khi mở app (~100–200 KB). |
| Đơn vị bao bì | `unit_label` | Đơn vị đếm nguyên của món (chai, gói, hộp, tuýp). |
| Dung tích / Quy cách | `size_value`, `size_unit` | Dung tích hoặc khối lượng của một bao bì (ví dụ `650`, `'ml'`), dùng để hiển thị và tính giá theo đơn vị, không dùng để trừ tồn kho lẻ. |
| Phiên bản món | `version` | Bộ đếm dùng để kiểm soát xung đột (optimistic concurrency) khi hai người cùng sửa thông tin một món. |
| Lưu trữ mềm | `archived_at` (hoặc `deleted_at` cho nhà) | Đánh dấu ngừng sử dụng thay vì xóa cứng bản ghi để không làm gãy lịch sử biến động và thống kê. |
| Bản tin thông báo | `digest` (`digest_hour`, `notification_log`) | Thông báo web push tổng hợp gửi một lần mỗi ngày theo giờ địa phương của nhà. |
| Lời mời | `invite` (`household_invites`) | Liên kết `https://<domain>/join/<token>` (hoặc QR) chỉ lưu `token_hash` SHA-256 trong database. |
