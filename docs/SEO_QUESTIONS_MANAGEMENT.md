# SEO Questions Management System

## Overview
Hệ thống quản lý câu hỏi và câu trả lời về SEO cho phần admin.

## File Structure

```
lib/
├── models/
│   └── questionSeo.ts          # MongoDB Schema cho câu hỏi SEO

app/
├── admin/
│   └── questionseo/
│       ├── page.tsx            # UI quản lý câu hỏi
│       └── page.module.css      # Styling
│
├── api/
│   └── admin/
│       └── questionseo/
│           ├── route.ts         # POST (create) & GET (list)
│           └── [id]/
│               └── route.ts     # GET (chi tiết), PUT (update), DELETE
```

## Database Schema

### QuestionSeo Collection

```typescript
interface IQuestionSeo extends Document {
  question: string;        // Câu hỏi
  answer: string;          // Câu trả lời
  createdAt: Date;         // Thời gian tạo
  updatedAt: Date;         // Thời gian cập nhật
}
```

## API Endpoints

### 1. **POST /api/admin/questionseo**
Tạo câu hỏi SEO mới

**Request:**
```json
{
  "question": "Làm thế nào để tối ưu hóa SEO?",
  "answer": "Để tối ưu hóa SEO, bạn nên..."
}
```

**Response:**
```json
{
  "message": "Tạo câu hỏi thành công",
  "data": {
    "_id": "...id...",
    "question": "Làm thế nào để tối ưu hóa SEO?",
    "answer": "Để tối ưu hóa SEO, bạn nên...",
    "createdAt": "2024-02-14T...",
    "updatedAt": "2024-02-14T..."
  }
}
```

### 2. **GET /api/admin/questionseo**
Lấy danh sách tất cả câu hỏi

**Response:**
```json
{
  "questions": [
    {
      "_id": "...id...",
      "question": "Câu hỏi 1",
      "answer": "Câu trả lời 1",
      "createdAt": "2024-02-14T..."
    }
  ]
}
```

### 3. **GET /api/admin/questionseo/:id**
Lấy chi tiết một câu hỏi

**Response:**
```json
{
  "question": {
    "_id": "...id...",
    "question": "Câu hỏi",
    "answer": "Câu trả lời",
    "createdAt": "2024-02-14T..."
  }
}
```

### 4. **PUT /api/admin/questionseo/:id**
Cập nhật câu hỏi

**Request:**
```json
{
  "question": "Câu hỏi cập nhật",
  "answer": "Câu trả lời cập nhật"
}
```

**Response:**
```json
{
  "message": "Cập nhật thành công",
  "data": { ... }
}
```

### 5. **DELETE /api/admin/questionseo/:id**
Xóa một câu hỏi

**Response:**
```json
{
  "message": "Xóa thành công",
  "data": { ... }
}
```

## Frontend Features

### Tab 1: Tạo/Chỉnh sửa câu hỏi
- Form nhập câu hỏi (text input)
- Form nhập câu trả lời (textarea)
- Nút "Tạo" hoặc "Cập nhật" tùy trạng thái
- Nút "Hủy" khi đang chỉnh sửa

### Tab 2: Danh sách câu hỏi
- Hiển thị tất cả câu hỏi
- Mỗi mục có:
  - Câu hỏi
  - Câu trả lời
  - Ngày tạo
  - Nút "Sửa" (chuyển sang Tab 1)
  - Nút "Xóa" (xóa ngay lập tức)

## Styling

Sử dụng CSS Module (`page.module.css`) với:
- Responsive design (mobile-friendly)
- Clean UI với màu xanh (#007bff) cho primary actions
- Xanh lá (#28a745) cho create/update
- Đỏ (#dc3545) cho delete

## Usage Example

### Create Question
```bash
curl -X POST http://localhost:3000/api/admin/questionseo \
  -H "Content-Type: application/json" \
  -d '{
    "question": "SEO là gì?",
    "answer": "SEO (Search Engine Optimization) là..."
  }'
```

### Get All Questions
```bash
curl http://localhost:3000/api/admin/questionseo
```

### Update Question
```bash
curl -X PUT http://localhost:3000/api/admin/questionseo/[id] \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Câu hỏi mới",
    "answer": "Câu trả lời mới"
  }'
```

### Delete Question
```bash
curl -X DELETE http://localhost:3000/api/admin/questionseo/[id]
```

## Validation

- **question**: Bắt buộc, không được để trống
- **answer**: Bắt buộc, không được để trống
- **ID**: Phải là ObjectId hợp lệ của MongoDB

## Error Handling

| Status | Error | Cause |
|--------|-------|-------|
| 400 | Missing question or answer | Form không đầy đủ |
| 400 | ID không hợp lệ | ID không phải ObjectId |
| 404 | Không tìm thấy câu hỏi | ID không tồn tại |
| 500 | Lỗi khi tạo/cập nhật/xóa | Server error |

## Future Enhancements

1. **Search & Filter**: Tìm kiếm câu hỏi
2. **Category**: Phân loại câu hỏi theo chủ đề
3. **Tags**: Thêm tags để dễ phân loại
4. **Publish Status**: Draft/Published
5. **Pagination**: Hỗ trợ phân trang
6. **Bulk Operations**: Xóa/edit nhiều câu hỏi một lúc
7. **Analytics**: Xem số lần câu hỏi được xem
8. **Comments**: Cho phép comment trên câu trả lời
