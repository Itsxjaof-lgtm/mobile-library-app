import React from 'react';
import { Search, X } from 'lucide-react';
import { BookCover } from '../components/BookCover';
import type { Book, Category } from '../types';

interface CatalogScreenProps {
  books: Book[];
  categories: Category[];
  initialQuery?: string;
  initialCategoryId?: number | '';
  onSelectBook: (book: Book) => void;
}

export const CatalogScreen: React.FC<CatalogScreenProps> = ({
  books,
  categories,
  initialQuery = '',
  initialCategoryId = '',
  onSelectBook,
}) => {
  const [query, setQuery] = React.useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = React.useState<number | ''>(initialCategoryId);
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'available' | 'borrowed'>('all');

  React.useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  React.useEffect(() => {
    setSelectedCategory(initialCategoryId);
  }, [initialCategoryId]);

  const filtered = books.filter((book) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      book.title.toLowerCase().includes(q) ||
      book.author.toLowerCase().includes(q) ||
      book.isbn.toLowerCase().includes(q);
    const matchesCat = !selectedCategory || book.category_id === selectedCategory;
    const matchesStatus = statusFilter === 'all' || book.status === statusFilter;
    return matchesQ && matchesCat && matchesStatus;
  });

  return (
    <div className="screen-scroll">
      <div className="home-header" style={{ paddingBottom: 10 }}>
        <div>
          <h1 className="greet-title">รายการหนังสือทั้งหมด</h1>
          <p className="greet-sub">ค้นหาและตรวจสอบสถานะหนังสือจากฐานข้อมูล ({filtered.length} เล่ม)</p>
        </div>
      </div>

      <div className="search-box-wrap" style={{ paddingBottom: 12 }}>
        <div className="search-pill">
          <Search size={17} color="#9ea5c2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="พิมพ์ชื่อหนังสือ ผู้แต่ง หรือ ISBN..."
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              style={{ background: 'none', border: 'none', color: '#9ea5c2', cursor: 'pointer', padding: 0 }}
              aria-label="ล้างคำค้นหา"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Status Filter */}
      <div className="chip-row" style={{ paddingBottom: 10 }}>
        <button
          type="button"
          className={`chip ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          ทุกสถานะ ({books.length})
        </button>
        <button
          type="button"
          className={`chip ${statusFilter === 'available' ? 'active' : ''}`}
          onClick={() => setStatusFilter('available')}
        >
          ว่างสามารถยืมได้ ({books.filter((b) => b.status === 'available').length})
        </button>
        <button
          type="button"
          className={`chip ${statusFilter === 'borrowed' ? 'active' : ''}`}
          onClick={() => setStatusFilter('borrowed')}
        >
          ถูกยืมแล้ว ({books.filter((b) => b.status === 'borrowed').length})
        </button>
      </div>

      {/* Category Filter */}
      <div className="chip-row">
        <button
          type="button"
          className={`chip ${selectedCategory === '' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('')}
        >
          ทุกหมวดหมู่
        </button>
        {categories.map((cat) => (
          <button
            key={cat.category_id}
            type="button"
            className={`chip ${selectedCategory === cat.category_id ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat.category_id)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div style={{ padding: '0 20px' }}>
        {filtered.length === 0 ? (
          <div className="empty-state">ไม่พบหนังสือที่ตรงกับเงื่อนไขการค้นหา</div>
        ) : (
          filtered.map((book) => (
            <div
              key={book.book_id}
              className="dark-card"
              onClick={() => onSelectBook(book)}
              style={{ cursor: 'pointer' }}
            >
              <BookCover
                title={book.title}
                author={book.author}
                gradient={book.cover_gradient}
                width={64}
                height={92}
                fontSize={10}
              />
              <div className="card-main">
                <h3 className="card-title">{book.title}</h3>
                <p className="card-author">โดย {book.author}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span
                    className={`status-badge ${
                      book.status === 'available' ? 'status-available' : 'status-borrowed'
                    }`}
                  >
                    {book.status === 'available' ? 'ว่างสามารถยืมได้' : 'ถูกยืมแล้ว'}
                  </span>
                  <span className="card-meta">{book.category_name}</span>
                </div>
              </div>
              <span className="btn-ghost-coral">ดูรายละเอียด</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
