import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, initDatabase, hashPassword, verifyPassword } from './db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'mobile-library-app-secret-2026';

initDatabase();

const app = express();
app.use(cors());
app.use(express.json());

function signToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนดำเนินการ' });
  }
  const user = db
    .prepare(
      'SELECT user_id, member_code, full_name, email, phone, role, avatar_color, created_at FROM users WHERE user_id = ?'
    )
    .get(payload.user_id);
  if (!user) {
    return res.status(401).json({ error: 'ไม่พบบัญชีผู้ใช้งานนี้ในระบบ' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'สิทธิ์ไม่เพียงพอ เฉพาะผู้ดูแลระบบเท่านั้น' });
  }
  next();
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: 'sqlite', timestamp: new Date().toISOString() });
});

// 2.2.4 Register Member
app.post('/api/auth/register', (req, res) => {
  const { full_name, email, phone, password } = req.body || {};

  if (!full_name?.trim() || !email?.trim() || !phone?.trim() || !password?.trim()) {
    return res.status(400).json({ error: 'กรุณากรอกข้อมูลให้ครบถ้วนทุกช่อง' });
  }
  if (password.trim().length < 6) {
    return res.status(400).json({ error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
  }
  const emailNorm = email.trim().toLowerCase();
  const existing = db.prepare('SELECT user_id FROM users WHERE LOWER(email) = ?').get(emailNorm);
  if (existing) {
    return res.status(409).json({ error: 'อีเมลนี้ถูกใช้สมัครสมาชิกแล้ว' });
  }

  const countRow = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'member'").get();
  const nextNum = String(countRow.count + 1).padStart(3, '0');
  const memberCode = `MEM-${nextNum}`;
  const colors = ['#F06464', '#4F5BD5', '#8B5CF6', '#D99B43', '#14919B'];
  const avatarColor = colors[countRow.count % colors.length];
  const passwordHash = hashPassword(password.trim());

  const info = db
    .prepare(
      'INSERT INTO users (member_code, full_name, email, phone, password_hash, role, avatar_color) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(memberCode, full_name.trim(), emailNorm, phone.trim(), passwordHash, 'member', avatarColor);

  const user = db
    .prepare(
      'SELECT user_id, member_code, full_name, email, phone, role, avatar_color, created_at FROM users WHERE user_id = ?'
    )
    .get(info.lastInsertRowid);

  const token = signToken({ user_id: user.user_id, role: user.role });
  res.status(201).json({ user, token });
});

// Unified Login (detects role automatically by email)
app.post('/api/auth/login', (req, res) => {
  const { email, password, expectedRole } = req.body || {};

  if (!email?.trim() || !password?.trim()) {
    return res.status(400).json({ error: 'กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน' });
  }

  const userRow = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = ?')
    .get(email.trim().toLowerCase());

  if (!userRow || !verifyPassword(password.trim(), userRow.password_hash)) {
    return res.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
  }

  if (expectedRole && userRow.role !== expectedRole) {
    const label = expectedRole === 'admin' ? 'ผู้ดูแลระบบ' : 'สมาชิก';
    return res.status(403).json({
      error: `บัญชีนี้ไม่ใช่บัญชี${label}`,
    });
  }

  const user = {
    user_id: userRow.user_id,
    member_code: userRow.member_code,
    full_name: userRow.full_name,
    email: userRow.email,
    phone: userRow.phone,
    role: userRow.role,
    avatar_color: userRow.avatar_color,
    created_at: userRow.created_at,
  };

  const token = signToken({ user_id: user.user_id, role: user.role });
  res.json({ user, token });
});

// Forgot Password / Reset Password (verifies email + phone)
app.post('/api/auth/forgot-password', (req, res) => {
  const { email, phone, new_password } = req.body || {};

  if (!email?.trim() || !phone?.trim() || !new_password?.trim()) {
    return res.status(400).json({ error: 'กรุณากรอกอีเมล เบอร์โทรศัพท์ และรหัสผ่านใหม่ให้ครบถ้วน' });
  }
  if (new_password.trim().length < 6) {
    return res.status(400).json({ error: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร' });
  }

  const userRow = db
    .prepare('SELECT user_id, phone FROM users WHERE LOWER(email) = ?')
    .get(email.trim().toLowerCase());

  const norm = (v) => String(v || '').replace(/[\s-]/g, '');
  if (!userRow || norm(userRow.phone) !== norm(phone)) {
    return res.status(404).json({ error: 'อีเมลหรือเบอร์โทรศัพท์ไม่ตรงกับข้อมูลในระบบ' });
  }

  const passwordHash = hashPassword(new_password.trim());
  db.prepare('UPDATE users SET password_hash = ? WHERE user_id = ?').run(passwordHash, userRow.user_id);

  res.json({ message: 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว สามารถเข้าสู่ระบบได้ทันที' });
});

function updateUserProfile(targetId, body) {
  const { full_name, email, phone } = body || {};
  if (!full_name?.trim() || !email?.trim() || !phone?.trim()) {
    return { status: 400, error: 'กรุณากรอกชื่อ-นามสกุล อีเมล และเบอร์โทรศัพท์ให้ครบถ้วน' };
  }

  const emailNorm = email.trim().toLowerCase();
  const conflict = db
    .prepare('SELECT user_id FROM users WHERE LOWER(email) = ? AND user_id != ?')
    .get(emailNorm, targetId);
  if (conflict) {
    return { status: 409, error: 'อีเมลนี้ถูกใช้งานโดยบัญชีอื่นแล้ว' };
  }

  const existing = db.prepare('SELECT user_id FROM users WHERE user_id = ?').get(targetId);
  if (!existing) {
    return { status: 404, error: 'ไม่พบบัญชีผู้ใช้งานนี้ในระบบ' };
  }

  db.prepare('UPDATE users SET full_name = ?, email = ?, phone = ? WHERE user_id = ?').run(
    full_name.trim(),
    emailNorm,
    phone.trim(),
    targetId
  );

  const user = db
    .prepare(
      'SELECT user_id, member_code, full_name, email, phone, role, avatar_color, created_at FROM users WHERE user_id = ?'
    )
    .get(targetId);

  return { status: 200, user };
}

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Edit current user's personal profile
app.patch('/api/auth/me', requireAuth, (req, res) => {
  const result = updateUserProfile(req.user.user_id, req.body);
  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json({ user: result.user, message: 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว' });
});

// Categories
app.get('/api/categories', (_req, res) => {
  const categories = db
    .prepare(
      `SELECT c.*, COUNT(b.book_id) AS book_count
       FROM categories c
       LEFT JOIN books b ON b.category_id = c.category_id
       GROUP BY c.category_id
       ORDER BY c.category_id ASC`
    )
    .all();
  res.json({ categories });
});

// 2.2.6 & 2.2.7 Books list with status
app.get('/api/books', (req, res) => {
  const { q = '', categoryId = '', status = '' } = req.query;
  const conditions = [];
  const params = [];

  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    conditions.push('(b.title LIKE ? OR b.author LIKE ? OR b.isbn LIKE ?)');
    params.push(like, like, like);
  }
  if (categoryId && String(categoryId).trim()) {
    conditions.push('b.category_id = ?');
    params.push(Number(categoryId));
  }
  if (status && (status === 'available' || status === 'borrowed')) {
    conditions.push('b.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const books = db
    .prepare(
      `SELECT
         b.*,
         c.name AS category_name,
         c.slug AS category_slug,
         c.color_hex AS category_color,
         br.record_id AS active_record_id,
         br.user_id AS borrower_user_id,
         u.full_name AS borrower_name,
         br.due_date AS active_due_date
       FROM books b
       JOIN categories c ON c.category_id = b.category_id
       LEFT JOIN borrow_records br ON br.book_id = b.book_id AND br.status = 'borrowed'
       LEFT JOIN users u ON u.user_id = br.user_id
       ${whereClause}
       ORDER BY b.book_id DESC`
    )
    .all(...params);

  res.json({ books });
});

app.get('/api/books/:id', (req, res) => {
  const book = db
    .prepare(
      `SELECT
         b.*,
         c.name AS category_name,
         c.color_hex AS category_color,
         br.record_id AS active_record_id,
         br.user_id AS borrower_user_id,
         u.full_name AS borrower_name,
         br.borrow_date AS active_borrow_date,
         br.due_date AS active_due_date
       FROM books b
       JOIN categories c ON c.category_id = b.category_id
       LEFT JOIN borrow_records br ON br.book_id = b.book_id AND br.status = 'borrowed'
       LEFT JOIN users u ON u.user_id = br.user_id
       WHERE b.book_id = ?`
    )
    .get(Number(req.params.id));

  if (!book) {
    return res.status(404).json({ error: 'ไม่พบข้อมูลหนังสือที่ต้องการ' });
  }
  res.json({ book });
});

// 2.2.8 Borrow book
app.post('/api/borrow', requireAuth, (req, res) => {
  const { book_id, due_date, note = '' } = req.body || {};

  if (!book_id || !due_date?.trim()) {
    return res.status(400).json({ error: 'กรุณาระบุหนังสือและวันกำหนดคืนให้ครบถ้วน' });
  }

  const borrowDate = todayISO();
  if (due_date < borrowDate) {
    return res.status(400).json({ error: 'วันกำหนดคืนต้องไม่น้อยกว่าวันที่ยืม' });
  }

  try {
    db.exec('BEGIN IMMEDIATE;');
    const book = db.prepare('SELECT * FROM books WHERE book_id = ?').get(Number(book_id));
    if (!book) {
      db.exec('ROLLBACK;');
      return res.status(404).json({ error: 'ไม่พบหนังสือเล่มนี้ในฐานข้อมูล' });
    }
    if (book.status !== 'available') {
      db.exec('ROLLBACK;');
      return res.status(409).json({ error: 'หนังสือเล่มนี้ถูกยืมไปแล้ว ไม่สามารถยืมซ้ำได้' });
    }

    const insertInfo = db
      .prepare(
        'INSERT INTO borrow_records (user_id, book_id, borrow_date, due_date, return_date, status, note) VALUES (?, ?, ?, ?, NULL, ?, ?)'
      )
      .run(req.user.user_id, book.book_id, borrowDate, due_date.trim(), 'borrowed', String(note || '').trim());

    db.prepare("UPDATE books SET status = 'borrowed' WHERE book_id = ?").run(book.book_id);
    db.exec('COMMIT;');

    const record = db
      .prepare(
        `SELECT br.*, b.title, b.author, b.cover_gradient, b.isbn
         FROM borrow_records br
         JOIN books b ON b.book_id = br.book_id
         WHERE br.record_id = ?`
      )
      .get(insertInfo.lastInsertRowid);

    res.status(201).json({ record, message: 'ยืมหนังสือสำเร็จ' });
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // ignore rollback failure
    }
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการบันทึกการยืมหนังสือ' });
  }
});

// 2.2.9 Return book
app.post('/api/return', requireAuth, (req, res) => {
  const { record_id } = req.body || {};
  if (!record_id) {
    return res.status(400).json({ error: 'กรุณาระบุรายการที่ต้องการคืนหนังสือ' });
  }

  try {
    db.exec('BEGIN IMMEDIATE;');
    const record = db
      .prepare('SELECT * FROM borrow_records WHERE record_id = ?')
      .get(Number(record_id));

    if (!record) {
      db.exec('ROLLBACK;');
      return res.status(404).json({ error: 'ไม่พบประวัติการยืมหนังสือนี้' });
    }
    if (record.status !== 'borrowed') {
      db.exec('ROLLBACK;');
      return res.status(409).json({ error: 'หนังสือรายการนี้ถูกคืนเรียบร้อยแล้ว' });
    }
    if (req.user.role !== 'admin' && record.user_id !== req.user.user_id) {
      db.exec('ROLLBACK;');
      return res.status(403).json({ error: 'คุณไม่มีสิทธิ์คืนหนังสือของสมาชิกรายอื่น' });
    }

    const returnDate = todayISO();
    db.prepare(
      "UPDATE borrow_records SET status = 'returned', return_date = ? WHERE record_id = ?"
    ).run(returnDate, record.record_id);

    db.prepare("UPDATE books SET status = 'available' WHERE book_id = ?").run(record.book_id);
    db.exec('COMMIT;');

    res.json({ message: 'คืนหนังสือเรียบร้อยแล้ว', return_date: returnDate });
  } catch {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // ignore
    }
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการคืนหนังสือ' });
  }
});

// User's active borrowed books & recent records
app.get('/api/borrow/my', requireAuth, (req, res) => {
  const records = db
    .prepare(
      `SELECT
         br.*,
         b.title,
         b.author,
         b.isbn,
         b.cover_gradient,
         b.status AS book_status,
         c.name AS category_name,
         c.color_hex AS category_color
       FROM borrow_records br
       JOIN books b ON b.book_id = br.book_id
       JOIN categories c ON c.category_id = b.category_id
       WHERE br.user_id = ?
       ORDER BY CASE WHEN br.status = 'borrowed' THEN 0 ELSE 1 END, br.record_id DESC`
    )
    .all(req.user.user_id);

  res.json({ records });
});

// 2.2.10 Borrow/Return History
app.get('/api/borrow/history', requireAuth, (req, res) => {
  const { status = '' } = req.query;
  const params = [];
  let where = '';

  if (req.user.role === 'admin') {
    if (status === 'borrowed' || status === 'returned') {
      where = 'WHERE br.status = ?';
      params.push(status);
    }
  } else {
    where = 'WHERE br.user_id = ?';
    params.push(req.user.user_id);
    if (status === 'borrowed' || status === 'returned') {
      where += ' AND br.status = ?';
      params.push(status);
    }
  }

  const history = db
    .prepare(
      `SELECT
         br.*,
         b.title,
         b.author,
         b.isbn,
         b.cover_gradient,
         c.name AS category_name,
         c.color_hex AS category_color,
         u.full_name AS member_name,
         u.member_code
       FROM borrow_records br
       JOIN books b ON b.book_id = br.book_id
       JOIN categories c ON c.category_id = b.category_id
       JOIN users u ON u.user_id = br.user_id
       ${where}
       ORDER BY br.record_id DESC`
    )
    .all(...params);

  res.json({ history });
});

// 2.2.12 Admin: Members & Accounts List
app.get('/api/admin/members', requireAuth, requireAdmin, (_req, res) => {
  const members = db
    .prepare(
      `SELECT
         u.user_id,
         u.member_code,
         u.full_name,
         u.email,
         u.phone,
         u.role,
         u.avatar_color,
         u.created_at,
         COUNT(CASE WHEN br.status = 'borrowed' THEN 1 END) AS active_borrows,
         COUNT(br.record_id) AS total_borrows
       FROM users u
       LEFT JOIN borrow_records br ON br.user_id = u.user_id
       GROUP BY u.user_id
       ORDER BY CASE WHEN u.role = 'admin' THEN 0 ELSE 1 END, u.user_id ASC`
    )
    .all();

  res.json({ members });
});

// Admin: Upgrade member to admin (or change role)
app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, (req, res) => {
  const targetId = Number(req.params.id);
  const { role } = req.body || {};

  if (role !== 'admin' && role !== 'member') {
    return res.status(400).json({ error: 'ประเภทสิทธิ์ไม่ถูกต้อง' });
  }
  if (targetId === req.user.user_id) {
    return res.status(400).json({ error: 'ไม่สามารถเปลี่ยนสิทธิ์ของบัญชีที่กำลังใช้งานอยู่ได้' });
  }

  const target = db.prepare('SELECT user_id, full_name FROM users WHERE user_id = ?').get(targetId);
  if (!target) {
    return res.status(404).json({ error: 'ไม่พบบัญชีผู้ใช้งานนี้ในระบบ' });
  }

  db.prepare('UPDATE users SET role = ? WHERE user_id = ?').run(role, targetId);
  const updated = db
    .prepare(
      'SELECT user_id, member_code, full_name, email, phone, role, avatar_color, created_at FROM users WHERE user_id = ?'
    )
    .get(targetId);

  res.json({
    user: updated,
    message:
      role === 'admin'
        ? `อัพเกรด ${target.full_name} เป็นผู้ดูแลระบบเรียบร้อยแล้ว`
        : `ปรับสิทธิ์ ${target.full_name} เป็นสมาชิกเรียบร้อยแล้ว`,
  });
});

// Admin: Edit a user's personal info
app.patch('/api/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
  const result = updateUserProfile(Number(req.params.id), req.body);
  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json({ user: result.user, message: 'แก้ไขข้อมูลสมาชิกเรียบร้อยแล้ว' });
});

// 2.2.13 Admin: Add New Book
app.post('/api/books', requireAuth, requireAdmin, (req, res) => {
  const { isbn, title, author, category_id, synopsis, cover_gradient, rating } = req.body || {};

  if (!isbn?.trim() || !title?.trim() || !author?.trim() || !category_id || !synopsis?.trim()) {
    return res.status(400).json({ error: 'กรุณากรอกข้อมูลหนังสือให้ครบถ้วนทุกช่อง' });
  }

  const existingIsbn = db.prepare('SELECT book_id FROM books WHERE isbn = ?').get(isbn.trim());
  if (existingIsbn) {
    return res.status(409).json({ error: 'รหัส ISBN นี้มีอยู่ในระบบแล้ว' });
  }

  const cat = db
    .prepare('SELECT category_id FROM categories WHERE category_id = ?')
    .get(Number(category_id));
  if (!cat) {
    return res.status(400).json({ error: 'ไม่พบหมวดหมู่หนังสือที่เลือก' });
  }

  const gradient =
    cover_gradient?.trim() || 'linear-gradient(155deg, #3949AB 0%, #5C6BC0 55%, #1E2235 100%)';
  const parsedRating = Math.min(5, Math.max(1, Number(rating) || 4.5));

  const info = db
    .prepare(
      'INSERT INTO books (isbn, title, author, category_id, synopsis, cover_gradient, rating, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      isbn.trim(),
      title.trim(),
      author.trim(),
      Number(category_id),
      synopsis.trim(),
      gradient,
      parsedRating,
      'available'
    );

  const book = db
    .prepare(
      `SELECT b.*, c.name AS category_name, c.color_hex AS category_color
       FROM books b
       JOIN categories c ON c.category_id = b.category_id
       WHERE b.book_id = ?`
    )
    .get(info.lastInsertRowid);

  res.status(201).json({ book, message: 'เพิ่มรายการหนังสือเรียบร้อยแล้ว' });
});

// Admin: Delete Book
app.delete('/api/books/:id', requireAuth, requireAdmin, (req, res) => {
  const bookId = Number(req.params.id);
  const book = db.prepare('SELECT book_id, title, status FROM books WHERE book_id = ?').get(bookId);
  if (!book) {
    return res.status(404).json({ error: 'ไม่พบหนังสือที่ต้องการลบ' });
  }
  if (book.status === 'borrowed') {
    return res.status(409).json({
      error: 'ไม่สามารถลบหนังสือที่กำลังถูกยืมอยู่ได้ กรุณารับคืนหนังสือก่อนลบ',
    });
  }

  db.prepare('DELETE FROM books WHERE book_id = ?').run(bookId);
  res.json({ message: `ลบหนังสือ "${book.title}" เรียบร้อยแล้ว` });
});

// 2.2.14 Admin: Currently Borrowed Books
app.get('/api/admin/borrowed', requireAuth, requireAdmin, (_req, res) => {
  const borrowed = db
    .prepare(
      `SELECT
         br.*,
         b.title,
         b.author,
         b.isbn,
         b.cover_gradient,
         c.name AS category_name,
         u.full_name AS member_name,
         u.member_code,
         u.phone AS member_phone,
         u.email AS member_email
       FROM borrow_records br
       JOIN books b ON b.book_id = br.book_id
       JOIN categories c ON c.category_id = b.category_id
       JOIN users u ON u.user_id = br.user_id
       WHERE br.status = 'borrowed'
       ORDER BY br.due_date ASC, br.record_id DESC`
    )
    .all();

  res.json({ borrowed });
});

// Admin summary stats
app.get('/api/admin/stats', requireAuth, requireAdmin, (_req, res) => {
  const bookStats = db
    .prepare(
      `SELECT
         COUNT(*) AS total_books,
         SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available_books,
         SUM(CASE WHEN status = 'borrowed' THEN 1 ELSE 0 END) AS borrowed_books
       FROM books`
    )
    .get();
  const memberCount = db
    .prepare("SELECT COUNT(*) AS total_members FROM users WHERE role = 'member'")
    .get().total_members;

  res.json({
    total_books: bookStats.total_books || 0,
    available_books: bookStats.available_books || 0,
    borrowed_books: bookStats.borrowed_books || 0,
    total_members: memberCount || 0,
  });
});

// Serve production build if present
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Library API Server running at http://localhost:${PORT}`);
});
