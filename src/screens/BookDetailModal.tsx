import React from 'react';
import { ArrowLeft, Bookmark, CheckCircle2, Star } from 'lucide-react';
import { BookCover } from '../components/BookCover';
import type { Book, User } from '../types';

interface BookDetailModalProps {
  book: Book;
  allBooks: Book[];
  user: User | null;
  onClose: () => void;
  onSelectBook: (book: Book) => void;
  onBorrow: (bookId: number, dueDate: string, note: string) => Promise<void>;
  onReturn: (recordId: number) => Promise<void>;
  onRequireAuth: () => void;
}

function defaultDueDate(days = 7): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function todayString(): string {
  const dt = new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  book,
  allBooks,
  user,
  onClose,
  onSelectBook,
  onBorrow,
  onReturn,
  onRequireAuth,
}) => {
  const [showBorrowForm, setShowBorrowForm] = React.useState(false);
  const [dueDate, setDueDate] = React.useState(() => defaultDueDate(7));
  const [note, setNote] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');
  const [bookmarked, setBookmarked] = React.useState(false);

  React.useEffect(() => {
    setShowBorrowForm(false);
    setError('');
    setNote('');
    setDueDate(defaultDueDate(7));
  }, [book.book_id]);

  const similarBooks = allBooks
    .filter((b) => b.book_id !== book.book_id && b.category_id === book.category_id)
    .slice(0, 4);
  const fallbackSimilar =
    similarBooks.length > 0
      ? similarBooks
      : allBooks.filter((b) => b.book_id !== book.book_id).slice(0, 4);

  const isMyActiveLoan = Boolean(
    user && book.status === 'borrowed' && book.borrower_user_id === user.user_id && book.active_record_id
  );

  const handleOpenBorrow = () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setError('');
    setShowBorrowForm((prev) => !prev);
  };

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!dueDate.trim()) {
      setError('กรุณาเลือกวันกำหนดคืนหนังสือ');
      return;
    }
    setSubmitting(true);
    try {
      await onBorrow(book.book_id, dueDate, note);
      setShowBorrowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถยืมหนังสือได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnClick = async () => {
    if (!book.active_record_id) return;
    setSubmitting(true);
    setError('');
    try {
      await onReturn(book.active_record_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถคืนหนังสือได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="detail-overlay">
      <div className="detail-top">
        <div className="detail-nav">
          <button type="button" className="icon-btn-dark" onClick={onClose} aria-label="ย้อนกลับ">
            <ArrowLeft size={19} />
          </button>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#9ea5c2' }}>รายละเอียดหนังสือ</span>
          <div style={{ width: 38 }} />
        </div>

        <div className="detail-hero">
          <BookCover
            title={book.title}
            author={book.author}
            gradient={book.cover_gradient}
            width={114}
            height={162}
            fontSize={13}
          />
          <div className="detail-info">
            <h2 className="detail-title">{book.title}</h2>
            <p className="detail-author">โดย {book.author}</p>

            <div className="detail-rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={13}
                  fill={star <= Math.round(book.rating) ? '#F5C518' : 'transparent'}
                  color="#F5C518"
                />
              ))}
              <span style={{ color: '#9ea5c2', marginLeft: 4 }}>{book.rating.toFixed(1)}</span>
            </div>

            <div style={{ marginBottom: 8 }}>
              <span
                className={`status-badge ${
                  book.status === 'available' ? 'status-available' : 'status-borrowed'
                }`}
              >
                {book.status === 'available' ? 'ว่างสามารถยืมได้' : 'ถูกยืมแล้ว'}
              </span>
            </div>

            <div className="detail-actions">
              {book.status === 'available' ? (
                <button type="button" className="btn-coral" onClick={handleOpenBorrow}>
                  {showBorrowForm ? 'ซ่อนแบบฟอร์มยืม' : 'ยืมหนังสือ'}
                </button>
              ) : isMyActiveLoan ? (
                <button
                  type="button"
                  className="btn-indigo"
                  disabled={submitting}
                  onClick={handleReturnClick}
                >
                  <CheckCircle2 size={15} />
                  {submitting ? 'กำลังคืน...' : 'คืนหนังสือ'}
                </button>
              ) : (
                <button type="button" className="btn-coral" disabled>
                  ถูกยืมแล้ว
                </button>
              )}

              <button
                type="button"
                className="circle-indigo-btn"
                onClick={() => setBookmarked((b) => !b)}
                aria-label="บันทึกหนังสือที่สนใจ"
                style={{ opacity: bookmarked ? 1 : 0.85 }}
              >
                <Bookmark size={16} fill={bookmarked ? '#ffffff' : 'none'} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="detail-sheet">
        {error && <div className="alert-error-light">{error}</div>}

        {/* 2.2.8 Borrow Book Form */}
        {showBorrowForm && book.status === 'available' && (
          <form
            onSubmit={handleBorrowSubmit}
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 16,
              padding: 15,
              marginBottom: 18,
            }}
          >
            <h3 className="sheet-heading" style={{ fontSize: 15, marginBottom: 10 }}>
              ยืนยันการยืมหนังสือ
            </h3>
            <div className="form-group">
              <label className="form-label-dark">ผู้ยืมหนังสือ</label>
              <input
                className="form-input-light"
                type="text"
                value={user ? `${user.full_name} (${user.member_code})` : ''}
                disabled
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label-dark">วันที่ยืม</label>
                <input className="form-input-light" type="date" value={todayString()} disabled />
              </div>
              <div className="form-group">
                <label className="form-label-dark">วันกำหนดคืน *</label>
                <input
                  className="form-input-light"
                  type="date"
                  min={todayString()}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label-dark">หมายเหตุ (ถ้ามี)</label>
              <input
                className="form-input-light"
                type="text"
                placeholder="เช่น ใช้ประกอบการเรียน..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn-coral" style={{ flex: 1 }} disabled={submitting}>
                {submitting ? 'กำลังบันทึก...' : 'ยืนยันการยืม'}
              </button>
              <button
                type="button"
                onClick={() => setShowBorrowForm(false)}
                style={{
                  background: '#e5e7eb',
                  color: '#374151',
                  border: 'none',
                  borderRadius: 999,
                  padding: '10px 16px',
                  fontFamily: 'inherit',
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                ยกเลิก
              </button>
            </div>
          </form>
        )}

        <h3 className="sheet-heading">เรื่องย่อ (Synopsis)</h3>
        <p className="sheet-sub">
          หมวดหมู่: {book.category_name} • ISBN: {book.isbn}
        </p>
        <p className="sheet-body">{book.synopsis}</p>

        {book.status === 'borrowed' && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 12,
              padding: '10px 12px',
              marginBottom: 18,
              fontSize: 12.5,
              color: '#991b1b',
            }}
          >
            สถานะปัจจุบัน: <strong>ถูกยืมแล้ว</strong>
            {book.active_due_date ? ` (กำหนดคืน ${book.active_due_date})` : ''}
          </div>
        )}

        <h3 className="sheet-heading">หนังสือที่เกี่ยวข้อง</h3>
        <div
          style={{
            display: 'flex',
            gap: 12,
            overflowX: 'auto',
            paddingTop: 6,
            paddingBottom: 6,
          }}
        >
          {fallbackSimilar.map((sim) => (
            <div
              key={sim.book_id}
              style={{ width: 88, flexShrink: 0, cursor: 'pointer' }}
              onClick={() => onSelectBook(sim)}
            >
              <BookCover
                title={sim.title}
                author={sim.author}
                gradient={sim.cover_gradient}
                width={88}
                height={124}
                fontSize={10.5}
              />
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#1e2235',
                  marginTop: 5,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {sim.title}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
