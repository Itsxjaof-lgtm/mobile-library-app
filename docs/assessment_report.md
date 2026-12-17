# รายงานผลการปฏิบัติงาน: การพัฒนาระบบการยืมคืนหนังสือบนอุปกรณ์เคลื่อนที่

## 2.1 การออกแบบและสร้างฐานข้อมูล (SQLite)

### 2.1.1 การวิเคราะห์ความต้องการของระบบ
ระบบแบ่งผู้ใช้งานออกเป็น **2 บทบาทหลัก**:
1. **ผู้ใช้งานระบบ (Member)**: สมัครสมาชิก, เข้าสู่ระบบ, ค้นหาและดูรายการหนังสือทั้งหมดพร้อมสถานะ (`ว่างสามารถยืมได้` / `ถูกยืมแล้ว`), ยืมหนังสือ (ระบุวันกำหนดคืนและหมายเหตุ), คืนหนังสือ, และตรวจสอบประวัติการยืม-คืนของตนเอง
2. **ผู้ดูแลระบบ (Admin)**: เข้าสู่ระบบผู้ดูแล, ดูภาพรวมสถิติระบบ, ดูข้อมูลสมาชิกทั้งหมดและยอดการยืม, เพิ่มรายการหนังสือใหม่เข้าสู่ฐานข้อมูล, และตรวจสอบ/รับคืนรายการหนังสือที่กำลังถูกยืมอยู่

### 2.1.2 ER-Diagram (Entity Relationship Diagram)

```mermaid
erDiagram
    USERS ||--o{ BORROW_RECORDS : "borrows"
    CATEGORIES ||--o{ BOOKS : "classifies"
    BOOKS ||--o{ BORROW_RECORDS : "tracked_in"

    USERS {
        INTEGER user_id PK
        TEXT member_code UK
        TEXT full_name
        TEXT email UK
        TEXT phone
        TEXT password_hash
        TEXT role
        TEXT avatar_color
        TEXT created_at
    }

    CATEGORIES {
        INTEGER category_id PK
        TEXT name UK
        TEXT slug UK
        TEXT color_hex
        TEXT icon_name
    }

    BOOKS {
        INTEGER book_id PK
        TEXT isbn UK
        TEXT title
        TEXT author
        INTEGER category_id FK
        TEXT synopsis
        TEXT cover_gradient
        REAL rating
        TEXT status
        TEXT created_at
    }

    BORROW_RECORDS {
        INTEGER record_id PK
        INTEGER user_id FK
        INTEGER book_id FK
        TEXT borrow_date
        TEXT due_date
        TEXT return_date
        TEXT status
        TEXT note
    }
```

### 2.1.3 โครงสร้างตารางฐานข้อมูล (4 ตาราง พร้อม PK และ FK)
สร้างในไฟล์ [`server/db.mjs`](../server/db.mjs) โดยเปิดใช้งาน `PRAGMA foreign_keys = ON;`:
1. **`users`**: เก็บข้อมูลสมาชิกและผู้ดูแลระบบ (`PK: user_id`)
2. **`categories`**: เก็บหมวดหมู่หนังสือ 4 หมวด (`PK: category_id`)
3. **`books`**: เก็บรายการหนังสือและสถานะ `available` / `borrowed` (`PK: book_id`, `FK: category_id -> categories.category_id`)
4. **`borrow_records`**: เก็บประวัติและรายการยืม-คืน (`PK: record_id`, `FK: user_id -> users.user_id`, `FK: book_id -> books.book_id`)

### 2.1.4 ข้อมูลตัวอย่างเริ่มต้น (ไม่น้อยกว่า 3 รายการต่อตาราง)
- **`categories`**: 4 รายการ (`ชีวประวัติ`, `นวนิยาย`, `วิศวกรรม`, `ประวัติศาสตร์`)
- **`users`**: 4 รายการ (สมาชิก 3 คน: `Rahul Shinde`, `สมชาย ใจดี`, `นภา รักการอ่าน` และผู้ดูแลระบบ 1 คน: `บรรณารักษ์ ผู้ดูแลระบบ`)
- **`books`**: 8 รายการ (หนังสือสถานะ `available` 5 เล่ม และ `borrowed` 3 เล่ม)
- **`borrow_records`**: 5 รายการ (กำลังยืม `borrowed` 3 รายการ และคืนแล้ว `returned` 2 รายการ)

---

## 2.2 การพัฒนาโปรแกรมบนอุปกรณ์เคลื่อนที่และโทนสี UI

- **Frontend**: React 19 + TypeScript + Vite 8 + Lucide Icons ([`src/App.tsx`](../src/App.tsx), [`src/styles/app.css`](../src/styles/app.css))
- **Backend & Database**: Node.js (`node:sqlite`) + Express 5 ([`server/index.mjs`](../server/index.mjs))
- **โทนสี UI**: Dark Navy (`#22263B`, `#1E2235`), Surface (`#2E334D`), Coral (`#F06464`), Indigo (`#4752C4`), White (`#FFFFFF`)

---

## 2.3 & 2.4 บันทึกการทดสอบระบบ ข้อผิดพลาดที่พบ และการแก้ไข

| ลำดับ | ประเภทข้อผิดพลาด | อาการที่พบ / ผลการทดสอบ | สาเหตุของข้อผิดพลาด | แนวทางแก้ไขและผลกระทบ | ผลทดสอบซ้ำหลังแก้ไข |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Compile-time Error** | คำสั่ง `tsc --noEmit` แจ้ง error `TS2882: Cannot find module or type declarations for side-effect import of './styles/app.css'` | ขาดไฟล์ประกาศ type ของ Vite Client (`vite/client`) สำหรับการ import ไฟล์ CSS ใน TypeScript | สร้างไฟล์ [`src/vite-env.d.ts`](../src/vite-env.d.ts) เพิ่ม `/// <reference types="vite/client" />` | **ผ่าน** (`tsc --noEmit` และ `vite build` สำเร็จ 0 error) |
| 2 | **Runtime Error** (Environment / Network) | สคริปต์ทดสอบ API ขึ้น `TypeError: fetch failed` (`connect EACCES 127.0.0.1:3099`) เมื่อรันใน Sandbox | สภาพแวดล้อม Sandbox ปิดกั้นการเชื่อมต่อพอร์ต loopback TCP | รันทดสอบ API และเซิร์ฟเวอร์ในโหมดที่อนุญาตสิทธิ์พอร์ต และตั้งค่า [`server/db.mjs`](../server/db.mjs) ให้รองรับ `DB_PATH` | **ผ่าน** (`ALL_API_TESTS_PASSED` ครบทุก endpoint) |
| 3 | **Logic Error** (UI State) | ขณะเปิดหน้าต่างรายละเอียดหนังสือ (`BookDetailModal`) เมื่อกดแท็บเมนูด้านล่าง (`BottomNav`) ระบบสลับหน้าจอด้านหลังแต่หน้าต่างรายละเอียดยังคงค้างทับอยู่ | `BottomNav` เรียก `setActiveTab` โดยตรงโดยไม่ได้รีเซ็ต `selectedBook` ให้เป็น `null` | ปรับ `onSelect` ของ `BottomNav` ใน [`src/App.tsx`](../src/App.tsx) ให้เรียก `setSelectedBook(null)` ทุกครั้งที่เปลี่ยนแท็บ | **ผ่าน** (ทดสอบซ้ำในเบราว์เซอร์ 390×844 หน้าต่างปิดอัตโนมัติและสลับแท็บได้สมบูรณ์) |
