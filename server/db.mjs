import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'library.db');

export const db = new DatabaseSync(DB_PATH);

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function initDatabase() {
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_code TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('member', 'admin')) DEFAULT 'member',
      avatar_color TEXT NOT NULL DEFAULT '#F06464',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      category_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      color_hex TEXT NOT NULL,
      icon_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS books (
      book_id INTEGER PRIMARY KEY AUTOINCREMENT,
      isbn TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      synopsis TEXT NOT NULL,
      cover_gradient TEXT NOT NULL,
      rating REAL NOT NULL DEFAULT 4.5,
      status TEXT NOT NULL CHECK(status IN ('available', 'borrowed')) DEFAULT 'available',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS borrow_records (
      record_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      book_id INTEGER NOT NULL,
      borrow_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      return_date TEXT,
      status TEXT NOT NULL CHECK(status IN ('borrowed', 'returned')) DEFAULT 'borrowed',
      note TEXT DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
      FOREIGN KEY (book_id) REFERENCES books(book_id) ON DELETE CASCADE
    );
  `);

  const categoryCount = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  if (categoryCount === 0) {
    seedInitialData();
  }
}

function seedInitialData() {
  const insertCat = db.prepare(
    'INSERT INTO categories (name, slug, color_hex, icon_name) VALUES (?, ?, ?, ?)'
  );
  const categories = [
    ['ชีวประวัติ', 'biographies', '#F06464', 'Award'],
    ['นวนิยาย', 'fiction', '#8B5CF6', 'Sparkles'],
    ['วิศวกรรม', 'engineering', '#4F5BD5', 'Cpu'],
    ['ประวัติศาสตร์', 'history', '#D99B43', 'Landmark'],
  ];
  for (const cat of categories) {
    insertCat.run(...cat);
  }

  const insertUser = db.prepare(
    'INSERT INTO users (member_code, full_name, email, phone, password_hash, role, avatar_color) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const memberHash = hashPassword('123456');
  const adminHash = hashPassword('admin123');

  const users = [
    ['MEM-001', 'Rahul Shinde', 'rahul@library.ac.th', '081-234-5678', memberHash, 'member', '#F06464'],
    ['MEM-002', 'สมชาย ใจดี', 'somchai@library.ac.th', '082-345-6789', memberHash, 'member', '#4F5BD5'],
    ['MEM-003', 'นภา รักการอ่าน', 'napa@library.ac.th', '083-456-7890', memberHash, 'member', '#8B5CF6'],
    ['ADM-001', 'บรรณารักษ์ ผู้ดูแลระบบ', 'admin@library.ac.th', '02-999-0001', adminHash, 'admin', '#D99B43'],
  ];
  for (const user of users) {
    insertUser.run(...user);
  }

  const insertBook = db.prepare(
    'INSERT INTO books (isbn, title, author, category_id, synopsis, cover_gradient, rating, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const books = [
    [
      '978-0-14-312755-0',
      'Thinking About Water',
      'Nirat Bhatnagar',
      3,
      'สารคดีเชิงวิทยาศาสตร์และวิศวกรรมสิ่งแวดล้อมที่เจาะลึกการจัดการทรัพยากรน้ำในยุคโลกเปลี่ยนผ่าน พร้อมบทเรียนจากการสัมมนากลางทะเลในทศวรรษ 1980-1990',
      'linear-gradient(155deg, #0D5C63 0%, #14919B 55%, #093A3E 100%)',
      4.5,
      'borrowed',
    ],
    [
      '978-0-7432-7356-5',
      'The Great Gatsby',
      'F. Scott Fitzgerald',
      2,
      'วรรณกรรมคลาสสิกแห่งยุค Jazz Age ที่สะท้อนความฝัน ความรัก ความมั่งคั่ง และความว่างเปล่าของสังคมอเมริกันผ่านสายตาของนิก คาร์ราเวย์',
      'linear-gradient(155deg, #F4C430 0%, #E09F1F 60%, #B87D14 100%)',
      4.8,
      'borrowed',
    ],
    [
      '978-0-553-10354-0',
      'A Game of Thrones',
      'George R. R. Martin',
      2,
      'มหากาพย์แฟนตาซีการเมืองแห่งทวีปเวสเทอรอส เมื่อตระกูลใหญ่ต่างช่วงชิงบัลลังก์เหล็กท่ามกลางฤดูหนาวที่กำลังคืบคลานเข้ามา',
      'linear-gradient(155deg, #2D3E50 0%, #4CA1AF 65%, #1A252F 100%)',
      4.9,
      'available',
    ],
    [
      '978-616-000-101-1',
      'More Than Words',
      'Jill Santopolo',
      1,
      'เรื่องราวชีวประวัติแรงบันดาลใจของการสื่อสาร ความทรงจำ และการเลือกเส้นทางชีวิตท่ามกลางการเปลี่ยนแปลงที่ไม่คาดคิด',
      'linear-gradient(155deg, #F3C6AE 0%, #E8998D 55%, #B86B52 100%)',
      4.3,
      'available',
    ],
    [
      '978-616-000-202-5',
      'สถาปัตยกรรมฐานข้อมูลยุคใหม่',
      'ดร. กิตติพงษ์ วิศวกรรม',
      3,
      'คู่มือออกแบบ ER-Diagram, Normalization, Indexing และ SQLite สำหรับนักพัฒนาแอปพลิเคชันบนอุปกรณ์เคลื่อนที่และระบบองค์กร',
      'linear-gradient(155deg, #3949AB 0%, #5C6BC0 55%, #1A237E 100%)',
      4.7,
      'available',
    ],
    [
      '978-616-000-303-9',
      'ประวัติศาสตร์เอเชียตะวันออกเฉียงใต้',
      'ศ. อรุณี ศรีสุวรรณ',
      4,
      'การเดินทางทางประวัติศาสตร์ตั้งแต่ยุคอาณาจักรโบราณ การค้าทางทะเล จนถึงการเปลี่ยนผ่านสู่รัฐสมัยใหม่ในภูมิภาคอุษาคเนย์',
      'linear-gradient(155deg, #A97142 0%, #D99B43 55%, #6B4423 100%)',
      4.4,
      'available',
    ],
    [
      '978-0-525-47881-2',
      'The Fault in Our Stars',
      'John Green',
      2,
      'นวนิยายร่วมสมัยที่ถ่ายทอดความงดงามของมิตรภาพและกำลังใจผ่านบันทึกชีวิตของเฮเซลและออกัสตัส',
      'linear-gradient(155deg, #29B6F6 0%, #0288D1 60%, #01579B 100%)',
      4.6,
      'borrowed',
    ],
    [
      '978-616-000-404-3',
      'บันทึกนักประดิษฐ์เปลี่ยนโลก',
      'วิชัย วัฒนากูล',
      1,
      'รวมชีวประวัติและวิธีคิดของนักประดิษฐ์และวิศวกรผู้สร้างนวัตกรรมที่เปลี่ยนวิถีชีวิตมนุษย์ตลอดสองศตวรรษที่ผ่านมา',
      'linear-gradient(155deg, #F06464 0%, #D84343 55%, #8E2424 100%)',
      4.6,
      'available',
    ],
  ];
  for (const book of books) {
    insertBook.run(...book);
  }

  const insertBorrow = db.prepare(
    'INSERT INTO borrow_records (user_id, book_id, borrow_date, due_date, return_date, status, note) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const records = [
    [1, 1, '2026-12-10', '2026-12-20', null, 'borrowed', 'ใช้ประกอบการทำรายงานวิชาสิ่งแวดล้อม'],
    [1, 2, '2026-12-12', '2026-12-25', null, 'borrowed', 'อ่านนอกเวลา'],
    [2, 7, '2026-12-14', '2026-12-24', null, 'borrowed', 'ยืมอ่านช่วงสุดสัปดาห์'],
    [1, 3, '2026-11-20', '2026-11-30', '2026-11-28', 'returned', 'คืนตรงเวลา'],
    [3, 5, '2026-12-01', '2026-12-10', '2026-12-09', 'returned', 'ใช้เตรียมสอบฐานข้อมูล'],
  ];
  for (const rec of records) {
    insertBorrow.run(...rec);
  }
}
