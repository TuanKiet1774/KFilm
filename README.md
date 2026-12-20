# K'Film - Nền Tảng Xem Phim Trực Tuyến Hiện Đại

<p align="center">
  <img src="https://i.postimg.cc/prjyNvgt/kfilm.jpg" alt="K'Film Banner" width="100px" style="border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
</p>

<p align="center">
  <strong>K'Film</strong> là ứng dụng xem phim trực tuyến hiện đại, tối ưu trải nghiệm người dùng với giao diện điện ảnh chuẩn <em>Dark Theme / Glassmorphism</em>, phát video mượt mà chất lượng cao, đồng bộ lịch sử xem, danh sách yêu thích.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/React_Router-7.18-CA4245?style=for-the-badge&logo=react-router&logoColor=white" alt="React Router" />
  <img src="https://img.shields.io/badge/Oxlint-1.9-FF6B6B?style=for-the-badge&logo=rust&logoColor=white" alt="Oxlint" />
  <img src="https://img.shields.io/badge/OAuth_2.0-Google%20%7C%20Facebook-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="OAuth 2.0" />
</p>

---

## Tính Năng Nổi Bật

### 1.Trải Nghiệm Khám Phá & Xem Phim
- **Trang chủ điện ảnh**: Banner Hero Slider tự động trình chiếu các phim bom tấn mới nhất, kèm trailer xem trước và lối tắt xem ngay.
- **Bảng xếp hạng xu hướng**: Danh sách phim thịnh hành với huy hiệu xếp hạng Top 10 bắt mắt.
- **Phân loại & điều hướng đa dạng**: Phim mới cập nhật, Phim bộ, Phim lẻ, Hoạt hình / Anime, kèm dropdown **Thể loại** và **Quốc gia** trên thanh điều hướng & `SideMenu` di động.
- **Bộ lọc & Tìm kiếm thông minh**:
  - Tìm kiếm phim theo tên phim và **tên diễn viên**, kết hợp lọc theo thể loại và quốc gia.
  - Tự động điều chỉnh hiển thị **25 card** trên màn hình lớn và **24 card** trên màn hình nhỏ.
- **Trang chi tiết phim & diễn viên**:
  - Trang chi tiết phim (`FilmDetail`) hiển thị đầy đủ thông tin, bảng thông số phim, **Danh Sách Server** (`ServerSelector`), **Danh Sách Tập Phim** và lưới **Diễn Viên** lấy từ TMDB (8 thẻ/hàng trên màn hình lớn, 4 thẻ/hàng trên màn hình nhỏ, nút **Xem thêm / Ẩn bớt**).
  - Trang chi tiết diễn viên (`ActorDetail` - `/dien-vien/:id`) hiển thị ảnh chân dung (tự động hiện tên diễn viên bên dưới ảnh khi cuộn xuống), bảng **Thông Tin Chi Tiết Về Diễn Viên**, **Tiểu Sử** và **Timeline Phim Đã Tham Gia**.
- **Trình phát video tự thiết lập (`VideoPlayer`) & trang xem phim (`FilmPlay`)**:
  - Phát luồng video HLS (`.m3u8`) với `hls.js` và iframe dự phòng; hỗ trợ chọn chất lượng, tốc độ phát, Picture-in-Picture, tua nhanh ±10s bằng thao tác chạm đúp trái/phải, modal xác nhận xem tiếp / xem lại từ mốc tiến trình đã lưu và tự động chuyển tập.
  - **Chuyển tập không thoát toàn màn hình**: Giữ nguyên chế độ toàn màn hình (và xoay ngang trên di động) khi chuyển tập, tích hợp **Modal chọn tập toàn màn hình (`FullscreenEpisodeModal`)** ngay bên trong trình phát.
  - **Danh sách tập linh hoạt**: Hỗ trợ nút công tắc **Rút gọn** (tự động ghi nhớ vào `localStorage`) để chuyển đổi giữa danh sách nút tập gọn và lưới thẻ ảnh từng tập phim lấy từ TMDB; tích hợp danh sách **Server** và **Diễn Viên** ngay bên dưới.
- **Mascot tương tác & Skeleton Loading**: Tích hợp `MascotWidget` ở góc dưới bên phải trên màn hình lớn cùng hiệu ứng **Skeleton Loading** đồng bộ ở các trang và component.

### 2. Quản Lý Tài Khoản & Cá Nhân Hóa
- **Hệ thống xác thực linh hoạt**:
  - Đăng ký / Đăng nhập bằng tài khoản Email & Mật khẩu có kiểm tra tính hợp lệ dữ liệu thời gian thực.
  - Đăng nhập 1 chạm qua **Google OAuth 2.0** và **Facebook Login**.
  - Khôi phục mật khẩu an toàn thông qua mã xác thực OTP gửi về Email.
- **Trang cá nhân (Profile Page)**:
  - Quản lý hồ sơ người dùng, phân quyền huy hiệu (`Admin` / `Member`), hiển thị phương thức đăng nhập.
  - Chỉnh sửa thông tin cá nhân và chọn ảnh đại diện nhanh từ bộ sưu tập Anime phong phú hoặc tải lên liên kết tùy thích.
  - Tính năng Đổi mật khẩu (tự động ẩn đối với tài khoản đăng nhập/đăng ký qua Google hoặc Facebook).
- **Phim yêu thích (Favorites)**: Lưu trữ và quản lý danh sách phim muốn xem, đồng bộ trực tiếp với cơ sở dữ liệu backend.
- **Lịch sử xem phim (Watch History)**:
  - Theo dõi các tập phim đã xem kèm thanh tiến trình phần trăm (%) hoàn thành.
  - Hỗ trợ xem tiếp 1 chạm ngay tại tập phim đang dừng hoặc xóa lịch sử theo nhu cầu.

### 3. Trang Quản Trị Hệ Thống (Admin Portal)
- **Bảo mật phân quyền**: Tự động chuyển hướng và chặn truy cập nếu tài khoản không mang quyền hạn `ROLE_ADMIN`.
- **Bảng điều khiển trực quan (Dashboard)**:
  - Biểu đồ thống kê tỷ lệ phương thức đăng nhập thực tế (Google OAuth, Email & Mật khẩu, Facebook).
  - Biểu đồ phân bổ thể loại phim được yêu thích (Genre Donut Chart).
  - Biểu đồ xu hướng tăng trưởng tài khoản mới theo thời gian (User Growth Trend).
  - Danh sách tài khoản đăng ký gần đây.
- **Quản lý tài khoản người dùng (Account Management)**:
  - Bảng danh sách thành viên với tính năng tìm kiếm, phân trang và huy hiệu trạng thái.
  - Modal xem chi tiết thông tin, chỉnh sửa họ tên, URL ảnh đại diện, chuyển đổi vai trò (Quản trị viên / Thành viên) và khóa/mở khóa tài khoản tức thì.

### 4. Tối Ưu Hiệu Năng & SEO
- **Code-Splitting (Tải theo yêu cầu)**: Áp dụng `React.lazy` và `Suspense` giúp chia nhỏ các trang, giảm dung lượng tải ban đầu (Initial Bundle Size) và tăng tốc độ mở web.
- **SEO & Social Share Ready**:
  - Tích hợp hook `useSEO` tự động cập nhật tiêu đề trang động và các thẻ Meta Description.
  - Đầy đủ thẻ **Open Graph** (Facebook, Zalo, Telegram, Discord, LinkedIn) và **Twitter Cards** với ảnh chia sẻ chuẩn kích thước (1200x630).
- **Thiết kế Responsive 100%**: Tương thích hoàn hảo trên mọi kích thước màn hình từ điện thoại di động, máy tính bảng đến máy tính màn hình lớn.

---

## Công Nghệ Sử Dụng

| Lĩnh vực | Công nghệ / Thư viện | Mục đích sử dụng |
| :--- | :--- | :--- |
| **Core Framework** | [React 19](https://react.dev/) | Thư viện UI hiện đại với kiến trúc Component tái sử dụng cao |
| **Build Tool** | [Vite 8](https://vite.dev/) | Môi trường phát triển và đóng gói ứng dụng cực nhanh |
| **Routing** | [React Router DOM v7](https://reactrouter.com/) | Quản lý điều hướng Single Page Application (SPA) |
| **HTTP Client** | [Axios](https://axios-http.com/) | Gửi yêu cầu API đến Film API và KFilm Spring Boot Backend |
| **Streaming Player** | [HLS.js](https://github.com/video-dev/hls.js/) | Xử lý phát trực tiếp luồng video HLS / M3U8 trên trình duyệt |
| **Icons** | [Lucide React](https://lucide.dev/) | Bộ icon vector hiện đại, nhẹ và đồng bộ |
| **Code Linter** | [Oxlint](https://oxc.rs/) | Bộ phân tích cú pháp và kiểm tra lỗi code tốc độ cao viết bằng Rust |
| **Styling** | Vanilla CSS3 / CSS Modules | Thiết kế giao diện Glassmorphism, CSS Grid, Flexbox, Animation mượt mà |

---

## Cấu Trúc Dự Án

```text
KFilm/
├── public/                 # Tệp tĩnh công khai
├── src/
│   ├── assets/             # Hình ảnh logo, poster mặc định, ảnh avatar mẫu
│   ├── components/         # Các component dùng chung
│   │   ├── css/            # Tệp CSS tương ứng cho component
│   │   ├── Header.jsx      # Thanh điều hướng chính 
│   │   ├── Footer.jsx      # Chân trang thông tin K'Film
│   │   ├── HeroSlider.jsx  # Slider phim bom tấn trang chủ
│   │   ├── MovieCard.jsx   # Thẻ hiển thị poster và thông tin phim
│   │   ├── MovieRow.jsx    # Hàng danh sách phim lướt ngang
│   │   ├── RankingRow.jsx  # Bảng xếp hạng phim Top thịnh hành
│   │   ├── SideMenu.jsx    # Ngăn kéo menu bên dành cho thiết bị di động
│   │   ├── WatchHistoryList.jsx # Danh sách lịch sử xem phim
│   │   ├── VideoPlayer.jsx # Trình phát video HLS tự thiết lập của K'Film
│   │   ├── FullscreenEpisodeModal.jsx # Modal chọn tập ở chế độ toàn màn hình
│   │   ├── ServerSelector.jsx # Bộ chọn server phát phim
│   │   ├── CastSection.jsx # Lưới hiển thị danh sách diễn viên từ TMDB
│   │   ├── MascotWidget.jsx # Mascot tương tác góc dưới bên phải
│   │   └── ...             # Các Modal xác thực, thông báo, chỉnh sửa hồ sơ
│   ├── pages/              # Các trang giao diện chính
│   │   ├── Admin/          # Phân hệ Quản trị viên
│   │   │   ├── components/ # Các thẻ biểu đồ và panel thống kê
│   │   │   ├── DashBoard.jsx # Bảng điều khiển quản trị
│   │   │   ├── Account.jsx   # Quản lý tài khoản người dùng
│   │   │   └── SideMenuAdmin.jsx # Sidebar cố định cho trang Admin
│   │   ├── css/            # Tệp định kiểu CSS riêng cho từng trang
│   │   ├── Home.jsx        # Trang chủ
│   │   ├── FilmDetail.jsx  # Trang chi tiết thông tin phim
│   │   ├── ActorDetail.jsx # Trang chi tiết thông tin & timeline diễn viên
│   │   ├── FilmPlay.jsx    # Trang phát video xem phim
│   │   ├── FilmCategoryPage.jsx # Trang lọc theo danh mục
│   │   ├── GenrePage.jsx   # Trang lọc theo thể loại phim
│   │   ├── SearchPage.jsx  # Trang tìm kiếm phim theo tên, diễn viên, thể loại, quốc gia
│   │   ├── FavouritePage.jsx # Trang danh sách phim yêu thích
│   │   ├── HistoryPage.jsx # Trang toàn bộ lịch sử xem
│   │   ├── ProfilePage.jsx # Trang quản lý hồ sơ cá nhân
│   │   ├── LoginPage.jsx   # Trang đăng nhập
│   │   ├── RegisterPage.jsx# Trang đăng ký
│   │   └── ErrorPage.jsx   # Trang thông báo lỗi 404 / 500
│   ├── services/           # Xử lý kết nối API
│   │   ├── api.js          # Cấu hình Axios cho Film API bên thứ ba
│   │   ├── backendApi.js   # Cấu hình Axios kèm Interceptor JWT cho KFilm Backend
│   │   ├── authService.js  # API đăng nhập, đăng ký, OAuth, làm mới token
│   │   ├── filmService.js  # API lấy danh sách, chi tiết, tập phim
│   │   ├── tmdbService.js  # API lấy diễn viên, chi tiết diễn viên và ảnh tập từ TMDB
│   │   ├── favoriteService.js # API lưu/xóa phim yêu thích
│   │   ├── userService.js  # API hồ sơ cá nhân và quản trị người dùng
│   │   └── watchHistoryService.js # API đồng bộ lịch sử xem phim
│   ├── utils/              # Các hàm tiện ích & Hằng số
│   │   ├── auth.js         # Quản lý lưu trữ phiên JWT (Local / Session Storage)
│   │   ├── avatars.js      # Bộ sưu tập avatar mẫu có sẵn
│   │   ├── constants.js    # Danh sách thể loại mặc định và hằng số
│   │   ├── format.js       # Định dạng ngày tháng, tiền tố, dữ liệu
│   │   ├── googleAuth.js   # Tích hợp Google Identity Services (GIS)
│   │   ├── facebookAuth.js # Tích hợp Facebook SDK Login
│   │   ├── seo.js          # Hook quản lý Dynamic Meta Tags & SEO
│   │   └── validators.js   # Quy tắc kiểm tra dữ liệu form nhập
│   ├── App.jsx             # Component gốc, cấu hình Routes và Lazy Loading
│   ├── index.css           # Biến màu toàn cục (CSS Variables) & Reset CSS
│   └── main.jsx            # Điểm khởi chạy ứng dụng React
├── index.html              # Tệp HTML chính chứa Meta SEO, Open Graph, GIS SDK
├── package.json            # Danh sách gói phụ thuộc và scripts dự án
├── vercel.json             # Cấu hình rewrite URL cho triển khai Single Page App
└── vite.config.js          # Cấu hình Vite Build Tool
```

---

## Cài Đặt & Khởi Chạy Dự Án

1. **Clone kho mã nguồn về máy tính**:
   ```bash
   git clone https://github.com/TuanKiet1774/KFilm.git
   cd KFilm
   ```

2. **Cài đặt các gói phụ thuộc (Dependencies)**:
   ```bash
   npm install
   ```

3. **Cấu hình biến môi trường (`.env`)**:
   Tạo hoặc chỉnh sửa tệp `.env` tại thư mục gốc với các thông số cấu hình:
   ```env
   # API Phim & CDN Hình ảnh bên thứ ba
   VITE_API_FILM=
   VITE_CDN_IMAGE=

   # Máy chủ Backend KFilm (Spring Boot REST API)
   VITE_API_BE=

   # Cấu hình xác thực Google OAuth 2.0 (Google Cloud Console)
   VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com

   # Cấu hình xác thực Facebook Login (Meta for Developers)
   VITE_FACEBOOK_APP_ID=your-facebook-app-id

   # Cấu hình TMDB (Thông tin diễn viên & ảnh tập phim)
   VITE_TMDB_URL=
   VITE_TMDB_API_URL=
   VITE_TMDB_IMAGE_URL=
   VITE_TMDB_API_KEY=your-tmdb-api-key
   VITE_TMDB_ACCESS_TOKEN=your-tmdb-read-access-token
   ```

4. **Khởi chạy ứng dụng ở chế độ Phát triển (Development)**:
   ```bash
   npm run dev
   ```
   Sau khi chạy lệnh, truy cập trình duyệt tại địa chỉ: `http://localhost:5173`

5. **Kiểm tra cú pháp code (Linter)**:
   ```bash
   npm run lint
   ```

6. **Đóng gói dự án để đưa lên môi trường Production (Build)**:
   ```bash
   npm run build
   ```
   Sản phẩm đóng gói tối ưu sẽ được xuất ra thư mục `dist/`.

---

## Một số giao diện
![alt text](public/HomeUI.png)

![alt text](public/SearchUI.png)
