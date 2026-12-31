# 📱 Cẩm Nang Sử Dụng "Kho Nhà" (Dành Cho Cả Gia Đình)

Chào mừng bạn đến với **Kho Nhà**! Đây là ứng dụng giúp gia đình mình cùng nhau quản lý đồ đạc, đồ ăn, gia vị, đồ dùng sinh hoạt trong nhà để **không bao giờ bị quên đồ, hết hạn hay mua trùng lặp**.

Ứng dụng được thiết kế cực kỳ đơn giản: **không cần nhớ mật khẩu**, thao tác chỉ bằng **1–2 lần chạm**, chữ to rõ ràng và hoàn toàn bằng tiếng Việt.

---

```mermaid
flowchart TD
    A["📱 1. Cài vào màn hình điện thoại"] --> B["🔑 2. Đăng nhập 1 lần bằng mã OTP"]
    B --> C{"Gia đình mình cùng làm gì?"}
    C --> D["📦 Kiểm tra xem nhà còn đồ gì"]
    C --> E["🛒 Đi chợ - Xem món cần mua"]
    C --> F["➕ Thêm đồ mới & Quét mã vạch"]
    C --> G["⏱️ Báo hạn dùng & Đồ sắp hết"]
```

---

## 🖼️ Tóm Tắt Nhanh (Infographic A4 Cho Cả Gia Đình)

![Hướng dẫn bắt đầu Kho Nhà A4](user-journey-a4.png)

*(File ảnh chất lượng cao để in ấn dán tủ lạnh hoặc gửi Zalo: [docs/user-journey-a4.png](user-journey-a4.png) hoặc tải từ [homestock-7gx.pages.dev/user-journey-a4.png](https://homestock-7gx.pages.dev/user-journey-a4.png)).*

---

## 1. Cài đặt ứng dụng lên màn hình chính (Dùng như Zalo, Facebook)

Bạn không cần lên App Store hay CH Play tìm kiếm, chỉ cần mở đường link trên trình duyệt và làm theo 2 bước sau:

### 👉 Dành cho iPhone / iPad (Trình duyệt Safari)

```
┌──────────────────────────────────────────────┐
│  1. Mở link: https://homestock-7gx.pages.dev  │
│  2. Bấm vào nút [ Chia sẻ ] (hình vuông có   │
│     mũi tên hướng lên ⎋ ở cạnh dưới màn hình)│
│  3. Vuốt xuống, chọn:                         │
│     [ ➕ Thêm vào MH chính / Add to Home Screen ]│
│  4. Bấm "Thêm" (Add) ở góc trên bên phải.     │
└──────────────────────────────────────────────┘
```
> [!TIP]
> Biểu tượng **Kho Nhà** sẽ xuất hiện ngay trên màn hình chính của bạn. Từ lần sau, bạn chỉ cần bấm vào biểu tượng này là mở app toàn màn hình, mượt mà và không có thanh địa chỉ web.

---

### 👉 Dành cho điện thoại Android (Samsung, Oppo, Xiaomi,... qua Chrome)

```
┌──────────────────────────────────────────────┐
│  1. Mở link: https://homestock-7gx.pages.dev  │
│  2. Bấm vào dấu [ Ba chấm ⋮ ] ở góc trên     │
│     bên phải màn hình                        │
│  3. Chọn dòng: [ Cài đặt ứng dụng ] hoặc      │
│     [ Thêm vào màn hình chính ]              │
│  4. Bấm "Cài đặt" xác nhận.                  │
└──────────────────────────────────────────────┘
```

---

## 2. Đăng nhập lần đầu (Không cần nhớ mật khẩu!)

Để tránh việc phải ghi nhớ mật khẩu rườm rà, Kho Nhà dùng hình thức gửi **Mã xác thực 6 số (OTP)** vào Email của bạn.

```mermaid
sequenceDiagram
    autonumber
    actor Người_Dùng as Bạn
    participant App as Ứng dụng Kho Nhà
    participant Mail as Hộp thư Email
    
    Người_Dùng->>App: Nhập địa chỉ Email
    App->>Mail: Gửi mã 6 chữ số (Ví dụ: 123456)
    Người_Dùng->>Mail: Mở thư lấy mã 6 số
    Người_Dùng->>App: Nhập 6 số vào ô
    App-->>Người_Dùng: Đăng nhập thành công! (Lưu mãi mãi)
```

> [!NOTE]
> Bạn chỉ cần đăng nhập **1 lần duy nhất**. Ứng dụng sẽ tự động ghi nhớ tài khoản trên điện thoại của bạn mãi mãi.

---

## 3. Làm quen với 5 mục chính ở dưới đáy màn hình

Khi mở ứng dụng, bạn sẽ thấy 5 biểu tượng quen thuộc ở cạnh dưới cùng:

| Biểu tượng | Tên mục | Dùng để làm gì? |
|:---:|:---:|---|
| 📦 | **Kho đồ** | Nơi xem tất cả đồ đạc trong nhà. Tìm kiếm nhanh một món xem đang cất ở đâu, còn mấy cái. |
| 🛒 | **Đi chợ** | Danh sách những món đã hết hoặc sắp hết. Khi đi siêu thị, tích vào món đã mua để tự cộng lại vào kho. |
| ➕ | **Thêm đồ** | Cất đồ mới mua về nhà: gõ tên món đồ hoặc quét camera mã vạch trên vỏ hộp. |
| 📊 | **Thống kê** | Xem nhà mình tháng này tiêu bao nhiêu tiền đi chợ, món nào dùng nhiều nhất. |
| ⚙️ | **Cài đặt** | Mời người thân vào dùng chung, đổi chế độ ban đêm (Dark mode), cài đặt phòng ốc. |

---

## 4. Các việc bạn làm hàng ngày (Chỉ cần 1 chạm)

### 🥣 Tình huống 1: Lấy đồ ra dùng (Ăn, uống, giặt giũ...)
* **Bước 1:** Vào tab **Kho đồ 📦**, tìm món cần dùng (ví dụ: *"Nước giặt"* hoặc *"Sữa tươi"*).
* **Bước 2:** Bấm vào món đó, rồi bấm nút **"Dùng 1 cái"** (hoặc nút dấu trừ **`-`**).
* **Kết quả:** Số lượng trong kho tự động giảm đi 1.

---

### 🧴 Tình huống 2: Mở nắp một chai/lọ mới (Theo dõi hạn sau khi mở)
Có những đồ đạc trước khi mở nắp thì để được cả năm, nhưng sau khi mở nắp thì chỉ dùng được trong 1–2 tháng (như sữa bột, mỹ phẩm, nước mắm, sốt mayonnaise):
* Bấm vào món đồ $\rightarrow$ Bấm nút **"Mở 1 cái"** (UI có biểu tượng mở nắp).
* Ứng dụng sẽ tự tính ngày hết hạn dựa theo ngày mở nắp và nhắc bạn dùng kịp thời trước khi hỏng!

---

### 🛒 Tình huống 3: Đi chợ hoặc siêu thị
* Khi ở siêu thị, bạn mở tab **Đi chợ 🛒**.
* Toàn bộ những đồ sắp hết ở nhà (do ai đó đã dùng bớt) sẽ **tự động nằm sẵn ở đây**!
* Khi bạn nhặt món nào vào giỏ hàng, chỉ cần chạm ngón tay vào ô tròn trước tên món đó.
* Khi thanh toán xong: bấm **"Hoàn thành chuyến đi"** $\rightarrow$ Các món bạn vừa mua sẽ tự động được cộng trở lại vào Kho đồ của gia đình!

```mermaid
graph LR
    A["Ở nhà: Dùng gần hết dầu ăn"] --> B["Tab Đi chợ: Tự động hiện 'Dầu ăn'"]
    B --> C["Ra siêu thị: Mua xong, bấm tích chọn ✓"]
    C --> D["Bấm Hoàn thành: Tự cộng lại vào Kho đồ!"]
```

---

### 📷 Tình huống 4: Quét mã vạch trên bao bì
* Mỗi khi mua dầu gội, bánh kẹo, đồ hộp về nhà:
* Bấm vào nút **Quét mã vạch 📷** ở góc tìm kiếm.
* Đưa camera điện thoại hướng vào dãy vạch đen trắng trên vỏ hộp.
* Điện thoại sẽ tự động nhận diện món đồ và hỏi bạn muốn thêm mấy gói/hộp vào tủ!

---

## 5. Hướng dẫn mời người thân trong nhà vào dùng chung

Để cả nhà cùng quản lý chung 1 kho (chồng đi chợ thấy đồ vợ báo hết, con lấy sữa ba mẹ đều biết):

1. **Người tạo nhà (Chủ nhà):**
   - Vào mục **Cài đặt ⚙️** $\rightarrow$ Chọn **Thành viên & Lời mời**.
   - Bấm nút **"Tạo lời mời"**.
   - Chọn vai trò:
     - **Thành viên (Member):** Cho vợ/chồng, con cái lớn (được lấy đồ, đi chợ, thêm đồ).
     - **Chỉ xem (Viewer):** Chỉ được nhìn xem nhà còn đồ gì, không được bấm xóa/sửa số lượng.
   - Bấm **Sao chép liên kết** rồi gửi qua Zalo/Tin nhắn cho người thân.

2. **Người thân nhận lời mời:**
   - Chỉ cần bấm vào đường link được gửi trong Zalo.
   - Nhập Email của mình để nhận mã OTP đăng nhập.
   - Ngay lập tức người thân sẽ được vào chung một ngôi nhà và nhìn thấy toàn bộ đồ đạc!

---

## 💡 3 Mẹo Nhỏ Giúp Dễ Dùng Hơn

1. **Tìm đồ bằng giọng nói hoặc gõ không dấu:**
   - Bạn chỉ cần gõ `dau goi` app vẫn tìm ra `"Dầu gội"`, gõ `sua` ra `"Sữa tươi"`.
2. **Không lo mất dữ liệu khi mất mạng:**
   - Dù bạn đang ở dưới tầng hầm hoặc siêu thị sóng chập chờn, app vẫn mở xem đồ và cho phép tích chọn mua bình thường. Khi có mạng trở lại, ứng dụng sẽ tự động đồng bộ lên mạng.
3. **Màu sắc nhắc nhở hạn dùng:**
   - 🟢 **Màu xanh lá:** Còn hạn dài, yên tâm dùng.
   - 🟡 **Màu vàng:** Sắp hết hạn trong vài ngày tới (ưu tiên dùng trước).
   - 🔴 **Màu đỏ:** Đã hết hạn.
