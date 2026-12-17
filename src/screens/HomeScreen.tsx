import React from 'react';
import { Award, Bell, Cpu, Landmark, Search, Sparkles } from 'lucide-react';
import { BookCover } from '../components/BookCover';
import type { Book, BorrowRecord, Category, User } from '../types';

interface HomeScreenProps {
  user: User | null;
  books: Book[];
  categories: Category[];
  myRecords: BorrowRecord[];
  onSelectBook: (book: Book) => void;
  onGoSearch: (opts?: { q?: string; categoryId?: number }) => void;
  onGoAuth: () => void;
  onGoBorrowed: () => void;
}

function renderGenreIcon(iconName: string) {
  switch (iconName) {
    case 'Award':
      return <Award size={26} />;
    case 'Sparkles':
      return <Sparkles size={26} />;
    case 'Cpu':
      return <Cpu size={26} />;
    case 'Landmark':
      return <Landmark size={26} />;
    default:
      return <Sparkles size={26} />;
  }
}

export function getDaysRemainingText(dueDate: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  const diff = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return `เกินกำหนด ${Math.abs(diff)} วัน`;
  if (diff === 0) return 'ครบกำหนดวันนี้';
  return `เหลือ ${diff} วัน`;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  books,
  categories,
  myRecords,
  onSelectBook,
  onGoSearch,
  onGoAuth,
  onGoBorrowed,
}) => {
  const [quickQuery, setQuickQuery] = React.useState('');
  const availableBooks = books.filter((b) => b.status === 'available');
  const displayTopBooks = availableBooks.length > 0 ? availableBooks : books;

  const initials = user
    ? user.full_name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'LB';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGoSearch({ q: quickQuery.trim() });
  };

  return (
    <div className="screen-scroll">
      <header className="home-header">
        <div className="user-greet">
          <div
            className="avatar-circle"
            style={{ background: user?.avatar_color || '#4752C4', cursor: 'pointer' }}
            onClick={onGoAuth}
            title="ดูบัญชีผู้ใช้"
          >
            {initials}
          </div>
          <div>
            <h1 className="greet-title">
              {user ? `สวัสดี, ${user.full_name.split(' ')[0]}!` : 'ระบบห้องสมุดเคลื่อนที่'}
            </h1>
            <p className="greet-sub">
              {user
                ? `${user.member_code} • ${user.role === 'admin' ? 'ผู้ดูแลระบบ' : 'สมาชิกห้องสมุด'}`
                : 'เข้าสู่ระบบเพื่อยืม-คืนหนังสือ'}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="icon-btn-dark"
          onClick={user ? onGoBorrowed : onGoAuth}
          aria-label="การแจ้งเตือนและสถานะ"
        >
          <Bell size={18} />
          {myRecords.some((r) => r.status === 'borrowed') && <span className="notif-dot" />}
        </button>
      </header>

      <div className="search-box-wrap">
        <form className="search-pill" onSubmit={handleSearchSubmit}>
          <Search size={17} color="#9ea5c2" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="ค้นหาชื่อหนังสือ ผู้แต่ง หรือรหัส ISBN..."
          />
        </form>
      </div>

      {/* Top Available Books */}
      <div className="section-head">
        <h2 className="section-title">หนังสือว่างพร้อมให้ยืม</h2>
        <button type="button" className="link-btn" onClick={() => onGoSearch()}>
          ดูทั้งหมด ({books.length})
        </button>
      </div>

      <div className="h-shelf">
        {displayTopBooks.slice(0, 6).map((book) => (
          <div key={book.book_id} className="shelf-card" onClick={() => onSelectBook(book)}>
            <BookCover
              title={book.title}
              author={book.author}
              gradient={book.cover_gradient}
              width={114}
              height={158}
            />
            <div className="shelf-card-title">{book.title}</div>
            <div style={{ marginTop: 4 }}>
              <span
                className={`status-badge ${
                  book.status === 'available' ? 'status-available' : 'status-borrowed'
                }`}
              >
                {book.status === 'available' ? 'ว่างพร้อมยืม' : 'ถูกยืมแล้ว'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Popular Genres */}
      <div className="section-head">
        <h2 className="section-title">หมวดหมู่หนังสือยอดนิยม</h2>
        <button type="button" className="link-btn" onClick={() => onGoSearch()}>
          ทั้งหมด
        </button>
      </div>

      <div className="genre-grid">
        {categories.map((cat) => (
          <button
            key={cat.category_id}
            type="button"
            className="genre-tile"
            onClick={() => onGoSearch({ categoryId: cat.category_id })}
          >
            <div className="genre-icon-box" style={{ background: cat.color_hex }}>
              {renderGenreIcon(cat.icon_name)}
            </div>
            <span className="genre-label">{cat.name}</span>
          </button>
        ))}
      </div>

      {/* Recently Borrowed Books */}
      <div className="section-head">
        <h2 className="section-title">
          {user ? 'หนังสือที่คุณยืมล่าสุด' : 'หนังสือที่ถูกยืมในระบบ'}
        </h2>
        <button
          type="button"
          className="link-btn"
          onClick={user ? onGoBorrowed : () => onGoSearch()}
        >
          ดูทั้งหมด
        </button>
      </div>

      {user ? (
        myRecords.length > 0 ? (
          <div className="h-shelf">
            {myRecords.slice(0, 6).map((rec) => {
              const matchingBook = books.find((b) => b.book_id === rec.book_id);
              return (
                <div
                  key={rec.record_id}
                  className="shelf-card"
                  onClick={() => matchingBook && onSelectBook(matchingBook)}
                >
                  <BookCover
                    title={rec.title}
                    author={rec.author}
                    gradient={rec.cover_gradient}
                    width={96}
                    height={134}
                    fontSize={11.5}
                  />
                  <div className="shelf-card-title">{rec.title}</div>
                  <p className="shelf-card-sub">
                    {rec.status === 'borrowed' ? getDaysRemainingText(rec.due_date) : 'คืนแล้ว'}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ padding: '0 20px 20px' }}>
            <div className="dark-card-col" style={{ textAlign: 'center' }}>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: '#9ea5c2' }}>
                คุณยังไม่มีประวัติการยืมหนังสือ
              </p>
              <button type="button" className="btn-coral" onClick={() => onGoSearch()}>
                เลือกดูหนังสือเลย
              </button>
            </div>
          </div>
        )
      ) : (
        <div style={{ padding: '0 20px 20px' }}>
          <div className="dark-card-col" style={{ textAlign: 'center' }}>
            <p style={{ margin: '0 0 10px', fontSize: 13, color: '#9ea5c2' }}>
              เข้าสู่ระบบสมาชิกหรือสมัครสมาชิกใหม่เพื่อเริ่มยืมหนังสือ
            </p>
            <button type="button" className="btn-coral" onClick={onGoAuth}>
              เข้าสู่ระบบ / สมัครสมาชิก
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
