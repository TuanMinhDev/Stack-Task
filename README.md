# StackTask

Ứng dụng quản lý công việc cá nhân và nhóm. Mở app ra là thấy một chồng việc, làm từng việc một.

- Điện thoại: React Native (Expo SDK 58), chạy trên iPhone, iPad và Android.
- Web app: cùng mã nguồn với bản điện thoại, ghim ra màn hình chính thì mở toàn màn hình.
- API: Node.js, Express 5, Prisma 7, MySQL 8, Socket.IO.

## Chạy trên máy

Cần Node.js 24 trở lên và Docker.

```bash
npm install
cp .env.example .env
```

Mở `.env`, đặt mật khẩu cho `MYSQL_ROOT_PASSWORD`, điền cùng mật khẩu đó vào `DATABASE_URL`, và đặt `SEED_PASSWORD` cho các tài khoản mẫu. Sau đó:

```bash
npm run db:up
npm run db:migrate
npm run db:seed
npm run build
npm start
```

Mở http://localhost:4000 để dùng web app. Dữ liệu mẫu có bốn tài khoản `linh@stacktask.app`, `huy@stacktask.app`, `trang@stacktask.app`, `ducanh@stacktask.app`, mật khẩu là giá trị `SEED_PASSWORD`.

### Khi viết code

| Lệnh                                                  | Việc                                                            |
| ----------------------------------------------------- | --------------------------------------------------------------- |
| `npm run api`                                         | Chạy API, tự tải lại khi sửa                                    |
| `npm run mobile`                                      | Mở Expo, bấm `i` cho iPhone ảo, `a` cho Android ảo, `w` cho web |
| `npm test`                                            | Chạy test của phần dùng chung và API, cần MySQL đang chạy       |
| `npm run typecheck`, `npm run lint`, `npm run format` | Kiểm kiểu, kiểm lỗi, định dạng                                  |

### Chạy trên điện thoại thật

1. Điện thoại và máy tính dùng cùng Wi-Fi, API đang chạy.
2. Cài Expo Go bản hỗ trợ SDK 58, chạy `npm run mobile` rồi quét mã QR trên màn hình.

App tự tìm API ở cùng máy đang chạy Expo, cổng 4000. API ở chỗ khác thì đặt biến `EXPO_PUBLIC_SERVER_URL` trước khi chạy hoặc đóng gói, ví dụ `EXPO_PUBLIC_SERVER_URL=https://stacktask.example.com`.

## Ghim web app ra màn hình chính iPhone

1. Mở địa chỉ web bằng Safari, bấm Chia sẻ. Trên iOS 26, nút này nằm trong nút ba chấm ở góc dưới.
2. Chọn Thêm vào Màn hình chính. Không thấy thì bấm Thêm để hiện đủ mục.
3. Để bật "Mở dưới dạng ứng dụng web" rồi bấm Thêm.
4. Mở từ biểu tượng mới và đăng nhập lại một lần, vì iPhone tách dữ liệu của app ghim với Safari.

App mở không có thanh địa chỉ nhờ `display: standalone` cùng `scope: "/"` trong `apps/mobile/public/manifest.webmanifest`. Mọi trang phải nằm chung một tên miền; chuyển sang tên miền khác thì iPhone hiện lại thanh địa chỉ.

Thử trên iPhone thật trong cùng Wi-Fi: mở `http://<IP máy tính>:4000`. Mở khi mất mạng, quét mã QR và thông báo trên web cần HTTPS.

## Đưa lên máy chủ

Chỉ cần một máy chủ Node.js: API phục vụ luôn web app đã đóng gói ở `apps/mobile/dist`.

```bash
npm ci
npm run db:migrate
npm run build
NODE_ENV=production npm start
```

- Đặt sau proxy có HTTPS và cho WebSocket đi qua `/socket.io`.
- Tệp đính kèm lưu trong `UPLOAD_DIR`, nên cần ổ đĩa không bị xóa khi triển khai lại.
- API giữ kết nối thời gian thực và chạy việc định kỳ, nên không hợp với nơi chỉ chạy hàm ngắn như Vercel.

| Biến                     | Ý nghĩa                                            |
| ------------------------ | -------------------------------------------------- |
| `MYSQL_ROOT_PASSWORD`    | Mật khẩu MySQL trong Docker, chỉ dùng trên máy     |
| `DATABASE_URL`           | Chuỗi kết nối MySQL                                |
| `API_PORT`               | Cổng API, mặc định 4000                            |
| `UPLOAD_DIR`             | Thư mục lưu tệp và ảnh đại diện                    |
| `WEB_DIR`                | Thư mục web đã đóng gói, mặc định `../mobile/dist` |
| `SEED_PASSWORD`          | Mật khẩu tài khoản mẫu                             |
| `EXPO_PUBLIC_SERVER_URL` | Địa chỉ API cho bản điện thoại và link mời         |

## Cấu trúc

```
apps/api         API, cơ sở dữ liệu, test
apps/mobile      App điện thoại và web
packages/shared  Kiểu dữ liệu và luật dùng chung: tách câu thêm nhanh, lặp lại, xếp chồng, quyền
```

Mỗi module của API gồm `routes`, `controller`, `service`, `schema`. Trong `apps/mobile/src`, `app` là các màn, `features` là từng nhóm tính năng. File `.web.ts` là bản riêng cho trình duyệt của file cùng tên.

## API

Mọi đường dẫn bắt đầu bằng `/api`. Trừ đăng ký, đăng nhập và làm mới token, mọi yêu cầu cần `Authorization: Bearer <access token>`.

| Nhóm          | Đường dẫn                                                                                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tài khoản     | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/sessions`, `/users/me`                                                                |
| Nhóm          | `/workspaces`, `/workspaces/join`, `/workspaces/:id/members`, `/workspaces/:id/invite-code`, `/workspaces/:id/transfer`                                        |
| Dự án         | `/projects`, `/projects/:id/statuses`, `/labels`, `/templates`                                                                                                 |
| Công việc     | `/tasks`, `/tasks/bulk`, `/tasks/undo/:undoId`, `/tasks/:id/move`, `/tasks/:id/review`, `/tasks/:id/subtasks`, `/tasks/:id/comments`, `/tasks/:id/attachments` |
| Ngày làm việc | `/stack`, `/stack/suggestions`, `/days/:date`, `/time-entries`                                                                                                 |
| Khác          | `/notifications`, `/reports`, `/search`, `/filters`, `/health`                                                                                                 |

## Vài quyết định

- Access token sống 15 phút, refresh token sống 7 ngày và đổi sau mỗi lần dùng. Dùng lại token cũ sau 2 phút thì phiên bị đóng.
- App tự tạo mã cho việc mới, nên gửi lại khi mạng chập chờn không tạo trùng.
- Mỗi việc có số phiên bản. Hai người sửa hai chỗ khác nhau thì tự gộp; sửa cùng một chỗ thì app hỏi giữ bản nào.
- Trên điện thoại token nằm trong kho khóa của máy. Trên web token nằm trong `localStorage`.
