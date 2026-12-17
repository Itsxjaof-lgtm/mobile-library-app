# ระบบการยืม-คืนหนังสือบนอุปกรณ์เคลื่อนที่ (Mobile Library App)

แอปพลิเคชันระบบยืม-คืนหนังสือบนอุปกรณ์เคลื่อนที่ (Mobile-First Web App / PWA) พัฒนาด้วย **React + TypeScript + Vite** และ **Node.js (`node:sqlite`) + Express** ออกแบบโทนสี UI ตามภาพต้นแบบ (`#22263B`, `#2E334D`, `#F06464`, `#4752C4`, `#FFFFFF`)

## โครงสร้างฐานข้อมูล (SQLite - 4 ตาราง)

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

## ความสามารถของระบบ

### ผู้ใช้งานระบบและสิทธิ์การใช้งาน
- **หน้าล็อกอินเป็นหน้าแรก (Auth Gate)**: ต้องเข้าสู่ระบบก่อนจึงจะเข้าใช้งานหน้าหลักและเมนูทั้งหมดได้
- **ช่องทางเข้าสู่ระบบเดียว (Unified Login)**: รองรับทั้งสมาชิกและผู้ดูแลระบบในฟอร์มเดียว โดยระบบแยกสิทธิ์จากอีเมลในฐานข้อมูลอัตโนมัติ
- **สร้างบัญชี และ ลืมรหัสผ่าน**: สมัครสมาชิกใหม่หรือกู้คืน/ตั้งรหัสผ่านใหม่ได้โดยยืนยันอีเมลและเบอร์โทรศัพท์
- หน้าจอหลัก (Home Page) แสดงหนังสือว่างพร้อมยืม หมวดหมู่ยอดนิยม และหนังสือที่ยืมล่าสุด
- แสดงรายการหนังสือทั้งหมดจากฐานข้อมูล พร้อมค้นหาและกรองตามหมวดหมู่/สถานะ (`ว่างสามารถยืมได้` / `ถูกยืมแล้ว`)
- หน้าจอยืมหนังสือ พร้อมป้องกันการยืมซ้ำกรณีหนังสือถูกยืมไปแล้ว
- หน้าจอคืนหนังสือ และหน้าจอประวัติการยืม-คืนหนังสือ

### ผู้ดูแลระบบ (Admin)
- เข้าสู่ระบบผ่านช่องทางเดียวกับสมาชิก (ระบบตรวจสิทธิ์ `admin` จากอีเมล)
- ดูสถิติภาพรวม แสดงข้อมูลสมาชิกทั้งหมด และ **อัพเกรดบัญชีสมาชิกเป็นผู้ดูแลระบบ** (หรือปรับสิทธิ์กลับเป็นสมาชิก) ได้จากหน้าจัดการสมาชิก
- เพิ่มรายการหนังสือใหม่เข้าสู่ฐานข้อมูล
- แสดงรายการหนังสือที่กำลังถูกยืม พร้อมปุ่มรับคืนหนังสือ

## วิธีติดตั้งและรันโปรเจกต์

ต้องใช้ **Node.js v22.5+ / v25+** (รองรับ `node:sqlite` ในตัว)

```bash
# 1. ติดตั้งแพ็กเกจ
npm install

# 2. สร้าง Production Build ของ Frontend
npm run build

# 3. เปิดเซิร์ฟเวอร์ (ระบบจะสร้างและเพิ่มข้อมูลเริ่มต้นใน library.db ให้อัตโนมัติ)
npm start
```

จากนั้นเปิดเบราว์เซอร์ไปที่ `http://localhost:3001`

### บัญชีทดสอบเริ่มต้น
- **สมาชิก:** `rahul@library.ac.th` / รหัสผ่าน `123456` (หรือ `somchai@library.ac.th` / `123456`)
- **ผู้ดูแลระบบ:** `admin@library.ac.th` / รหัสผ่าน `admin123`

ดูเอกสารวิเคราะห์ระบบ ER-Diagram และบันทึกการทดสอบ/แก้ไขข้อผิดพลาดได้ที่ [docs/assessment_report.md](docs/assessment_report.md)
