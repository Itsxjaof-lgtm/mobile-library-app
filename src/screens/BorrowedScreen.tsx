import React from 'react';
import { Bell, BookCheck, RotateCcw } from 'lucide-react';
import { BookCover } from '../components/BookCover';
import { getDaysRemainingText } from './HomeScreen';
import type { Book, BorrowRecord, User } from '../types';

interface BorrowedScreenProps {
  user: User | null;
  records: BorrowRecord[];
  books: Book[];
  onReturn: (recordId: number) => Promise<void>;
  onSelectBook: (book: Book) => void;
  onGoAuth: () => void;
  onGoSearch: () => void;
}

export const BorrowedScreen: React.FC<BorrowedScreenProps> = ({
  user,
  records,
  books,
  onReturn,
  onSelectBook,
  onGoAuth,
  onGoSearch,
}) => {
  const [returningId, setReturningId] = React.useState<number | null>(null);

  if (!user) {
    return (
      <div className="screen-scroll">
        <div className="home-header">
          <div>
            <h1 className="greet-title">หนังสือของคุณ (ยืม/คืน)</h1>
            <p className="greet-sub">จัดการการยืมและคืนหนังสือ</p>
          </div>
        </div>
        <div style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div className="dark-card-col">
            <BookCheck size={40} color="#f06464" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>กรุณาเข้าสู่ระบบ</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#9ea5c2' }}>
              เข้าสู่ระบบสมาชิกเพื่อดูรายการหนังสือที่กำลังยืมและดำเนินการคืนหนังสือ
            </p>
            <button type="button" className="btn-coral" onClick={onGoAuth}>
              เข้าสู่ระบบ / สมัครสมาชิก
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeBorrows = records.filter((r) => r.status === 'borrowed');
  const returnedRecords = records.filter((r) => r.status === 'returned');

  const handleReturn = async (recordId: number) => {
    setReturningId(recordId);
    try {
      await onReturn(recordId);
    } finally {
      setReturningId(null);
    }
  };

  return (
    <div className="screen-scroll">
      <header className="home-header">
        <div>
          <h1 className="greet-title">หนังสือของคุณ</h1>
          <p className="greet-sub">
            กำลังยืม {activeBorrows.length} เล่ม • คืนแล้ว {returnedRecords.length} เล่ม
          </p>
        </div>
        <button
          type="button"
          className="icon-btn-dark"
          onClick={onGoSearch}
          aria-label="ค้นหาหนังสือเพิ่ม"
        >
          <Bell size={18} />
          {activeBorrows.length > 0 && <span className="notif-dot" />}
        </button>
      </header>

      <div style={{ padding: '0 20px' }}>
        <div className="section-head" style={{ padding: '0 0 10px' }}>
          <h2 className="section-title">กำลังยืมอยู่ (รอคืน)</h2>
        </div>

        {activeBorrows.length === 0 ? (
          <div className="dark-card-col" style={{ textAlign: 'center', marginBottom: 20 }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: '#9ea5c2' }}>
              ขณะนี้คุณไม่มีหนังสือที่ค้างส่งคืน
            </p>
            <button type="button" className="btn-coral" onClick={onGoSearch}>
              ค้นหาหนังสือเพื่อยืม
            </button>
          </div>
        ) : (
          activeBorrows.map((rec) => {
            const bookObj = books.find((b) => b.book_id === rec.book_id);
            return (
              <div key={rec.record_id} className="dark-card">
                <div
                  style={{ cursor: bookObj ? 'pointer' : 'default' }}
                  onClick={() => bookObj && onSelectBook(bookObj)}
                >
                  <BookCover
                    title={rec.title}
                    author={rec.author}
                    gradient={rec.cover_gradient}
                    width={64}
                    height={92}
                    fontSize={10}
                  />
                </div>
                <div
                  className="card-main"
                  style={{ cursor: bookObj ? 'pointer' : 'default' }}
                  onClick={() => bookObj && onSelectBook(bookObj)}
                >
                  <h3 className="card-title">{rec.title}</h3>
                  <p className="card-author">โดย {rec.author}</p>
                  <div className="card-meta" style={{ color: '#f5c518', fontWeight: 600 }}>
                    {getDaysRemainingText(rec.due_date)}
                  </div>
                  <div className="card-meta" style={{ marginTop: 2 }}>
                    ยืม {rec.borrow_date} • กำหนดคืน {rec.due_date}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-coral"
                  style={{ padding: '8px 13px', fontSize: 12 }}
                  disabled={returningId === rec.record_id}
                  onClick={() => handleReturn(rec.record_id)}
                >
                  <RotateCcw size={13} />
                  {returningId === rec.record_id ? 'กำลังคืน...' : 'คืนหนังสือ'}
                </button>
              </div>
            );
          })
        )}

        {returnedRecords.length > 0 && (
          <>
            <div className="section-head" style={{ padding: '10px 0 10px' }}>
              <h2 className="section-title">คืนแล้วล่าสุด</h2>
            </div>
            {returnedRecords.slice(0, 5).map((rec) => {
              const bookObj = books.find((b) => b.book_id === rec.book_id);
              return (
                <div key={rec.record_id} className="dark-card">
                  <BookCover
                    title={rec.title}
                    author={rec.author}
                    gradient={rec.cover_gradient}
                    width={58}
                    height={84}
                    fontSize={9.5}
                  />
                  <div className="card-main">
                    <h3 className="card-title">{rec.title}</h3>
                    <p className="card-author">โดย {rec.author}</p>
                    <div className="card-meta">ส่งคืนเมื่อ {rec.return_date}</div>
                  </div>
                  {bookObj && (
                    <button
                      type="button"
                      className="btn-ghost-coral"
                      onClick={() => onSelectBook(bookObj)}
                    >
                      {bookObj.status === 'available' ? 'ยืมอีกครั้ง' : 'ดูสถานะ'}
                    </button>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
};
