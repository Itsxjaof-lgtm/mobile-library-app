import React from 'react';
import { ArrowUpCircle, BookPlus, BookUp2, LogOut, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { BookCover } from '../components/BookCover';
import { getDaysRemainingText } from './HomeScreen';
import type { AdminStats, BorrowRecord, Category, MemberSummary, Role, User } from '../types';

interface AdminScreenProps {
  user: User;
  stats: AdminStats | null;
  members: MemberSummary[];
  borrowedList: BorrowRecord[];
  categories: Category[];
  onAddBook: (payload: {
    isbn: string;
    title: string;
    author: string;
    category_id: number;
    synopsis: string;
    cover_gradient: string;
    rating: number;
  }) => Promise<void>;
  onReturnBook: (recordId: number) => Promise<void>;
  onChangeUserRole: (userId: number, role: Role) => Promise<void>;
  onLogout: () => void;
}

const COVER_PRESETS = [
  { label: 'น้ำเงินคราม', value: 'linear-gradient(155deg, #3949AB 0%, #5C6BC0 55%, #1E2235 100%)' },
  { label: 'แดงปะการัง', value: 'linear-gradient(155deg, #F06464 0%, #D84343 55%, #8E2424 100%)' },
  { label: 'เขียวอมฟ้า', value: 'linear-gradient(155deg, #0D5C63 0%, #14919B 55%, #093A3E 100%)' },
  { label: 'ทองอำพัน', value: 'linear-gradient(155deg, #F4C430 0%, #E09F1F 60%, #B87D14 100%)' },
  { label: 'ม่วงไวโอเล็ต', value: 'linear-gradient(155deg, #7C3AED 0%, #8B5CF6 55%, #4C1D95 100%)' },
];

export const AdminScreen: React.FC<AdminScreenProps> = ({
  user,
  stats,
  members,
  borrowedList,
  categories,
  onAddBook,
  onReturnBook,
  onChangeUserRole,
  onLogout,
}) => {
  const [tab, setTab] = React.useState<'borrowed' | 'add' | 'members'>('borrowed');
  const [updatingRoleId, setUpdatingRoleId] = React.useState<number | null>(null);
  const [isbn, setIsbn] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [author, setAuthor] = React.useState('');
  const [categoryId, setCategoryId] = React.useState<number>(categories[0]?.category_id || 1);
  const [synopsis, setSynopsis] = React.useState('');
  const [coverGradient, setCoverGradient] = React.useState(COVER_PRESETS[0].value);
  const [rating, setRating] = React.useState('4.5');
  const [formError, setFormError] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.category_id === categoryId)) {
      setCategoryId(categories[0].category_id);
    }
  }, [categories, categoryId]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!isbn.trim() || !title.trim() || !author.trim() || !synopsis.trim()) {
      setFormError('กรุณากรอกข้อมูลหนังสือให้ครบถ้วนทุกช่อง');
      return;
    }
    setSubmitting(true);
    try {
      await onAddBook({
        isbn: isbn.trim(),
        title: title.trim(),
        author: author.trim(),
        category_id: categoryId,
        synopsis: synopsis.trim(),
        cover_gradient: coverGradient,
        rating: Number(rating) || 4.5,
      });
      setIsbn('');
      setTitle('');
      setAuthor('');
      setSynopsis('');
      setRating('4.5');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'เพิ่มหนังสือไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="screen-scroll">
      <header className="home-header">
        <div className="user-greet">
          <div className="avatar-circle" style={{ background: user.avatar_color }}>
            <ShieldCheck size={20} />
          </div>
          <div>
            <h1 className="greet-title">แผงผู้ดูแลระบบ</h1>
            <p className="greet-sub">
              {user.full_name} ({user.member_code})
            </p>
          </div>
        </div>
        <button type="button" className="icon-btn-dark" onClick={onLogout} title="ออกจากระบบ">
          <LogOut size={17} />
        </button>
      </header>

      <div style={{ padding: '0 20px' }}>
        {stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-val">{stats.total_books}</div>
              <div className="stat-lbl">หนังสือทั้งหมด</div>
            </div>
            <div className="stat-card">
              <div className="stat-val" style={{ color: '#4ade80' }}>
                {stats.available_books}
              </div>
              <div className="stat-lbl">ว่างพร้อมยืม</div>
            </div>
            <div className="stat-card">
              <div className="stat-val" style={{ color: '#f06464' }}>
                {stats.borrowed_books}
              </div>
              <div className="stat-lbl">กำลังถูกยืม</div>
            </div>
            <div className="stat-card">
              <div className="stat-val" style={{ color: '#a5b4fc' }}>
                {stats.total_members}
              </div>
              <div className="stat-lbl">สมาชิกทั้งหมด</div>
            </div>
          </div>
        )}

        <div className="seg-tabs">
          <button
            type="button"
            className={`seg-tab ${tab === 'borrowed' ? 'active' : ''}`}
            onClick={() => setTab('borrowed')}
          >
            <BookUp2 size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
            ถูกยืม ({borrowedList.length})
          </button>
          <button
            type="button"
            className={`seg-tab ${tab === 'add' ? 'active' : ''}`}
            onClick={() => setTab('add')}
          >
            <BookPlus size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
            เพิ่มหนังสือ
          </button>
          <button
            type="button"
            className={`seg-tab ${tab === 'members' ? 'active' : ''}`}
            onClick={() => setTab('members')}
          >
            <Users size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
            สมาชิก ({members.length})
          </button>
        </div>

        {/* 2.2.14 Borrowed Books List */}
        {tab === 'borrowed' && (
          <div>
            {borrowedList.length === 0 ? (
              <div className="empty-state">ไม่มีหนังสือที่ถูกยืมค้างอยู่ในขณะนี้</div>
            ) : (
              borrowedList.map((rec) => (
                <div key={rec.record_id} className="dark-card">
                  <BookCover
                    title={rec.title}
                    author={rec.author}
                    gradient={rec.cover_gradient}
                    width={56}
                    height={82}
                    fontSize={9.5}
                  />
                  <div className="card-main">
                    <h3 className="card-title">{rec.title}</h3>
                    <p className="card-author">
                      ผู้ยืม: {rec.member_name} ({rec.member_code})
                    </p>
                    <div className="card-meta" style={{ color: '#f5c518', fontWeight: 600 }}>
                      {getDaysRemainingText(rec.due_date)} • กำหนดคืน {rec.due_date}
                    </div>
                    <div className="card-meta">โทร: {rec.member_phone}</div>
                  </div>
                  <button
                    type="button"
                    className="btn-coral"
                    style={{ padding: '7px 11px', fontSize: 11.5 }}
                    onClick={() => onReturnBook(rec.record_id)}
                  >
                    รับคืน
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* 2.2.13 Add Book Form */}
        {tab === 'add' && (
          <form className="dark-card-col" onSubmit={handleAddSubmit}>
            <h2 style={{ margin: '0 0 12px', fontSize: 15 }}>เพิ่มรายการหนังสือใหม่</h2>
            {formError && <div className="alert-error">{formError}</div>}

            <div className="form-group">
              <label className="form-label">รหัส ISBN *</label>
              <input
                className="form-input"
                type="text"
                placeholder="เช่น 978-616-000-505-7"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">ชื่อหนังสือ *</label>
              <input
                className="form-input"
                type="text"
                placeholder="กรอกชื่อหนังสือ"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">ผู้แต่ง *</label>
              <input
                className="form-input"
                type="text"
                placeholder="กรอกชื่อผู้แต่ง"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">หมวดหมู่ *</label>
                <select
                  className="form-input"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                >
                  {categories.map((cat) => (
                    <option key={cat.category_id} value={cat.category_id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">คะแนน (1.0 - 5.0)</label>
                <input
                  className="form-input"
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">โทนสีปกหนังสือ</label>
              <select
                className="form-input"
                value={coverGradient}
                onChange={(e) => setCoverGradient(e.target.value)}
              >
                {COVER_PRESETS.map((p) => (
                  <option key={p.label} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">เรื่องย่อ / คำอธิบาย *</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="รายละเอียดเนื้อหาหนังสือโดยสังเขป..."
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-coral" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'กำลังบันทึก...' : 'บันทึกรายการหนังสือ'}
            </button>
          </form>
        )}

        {/* 2.2.12 Members & Role Upgrade */}
        {tab === 'members' && (
          <div>
            {members.length === 0 ? (
              <div className="empty-state">ยังไม่มีข้อมูลสมาชิกในระบบ</div>
            ) : (
              members.map((m) => (
                <div key={m.user_id} className="dark-card-col">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      className="avatar-circle"
                      style={{ width: 42, height: 42, background: m.avatar_color }}
                    >
                      {m.full_name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="card-main">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <h3 className="card-title" style={{ margin: 0 }}>
                          {m.full_name}
                        </h3>
                        <span
                          className={`status-badge ${
                            m.role === 'admin' ? 'status-returned' : 'status-available'
                          }`}
                        >
                          {m.role === 'admin' ? (
                            <>
                              <ShieldCheck size={11} /> ผู้ดูแลระบบ
                            </>
                          ) : (
                            <>
                              <UserCheck size={11} /> สมาชิก
                            </>
                          )}
                        </span>
                      </div>
                      <p className="card-author" style={{ marginTop: 3 }}>
                        {m.member_code} • {m.email}
                      </p>
                      <div className="card-meta">
                        โทร: {m.phone} • ยืมอยู่ {m.active_borrows} / รวม {m.total_borrows} ครั้ง
                      </div>
                    </div>
                  </div>

                  {m.user_id !== user.user_id && (
                    <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
                      {m.role === 'member' ? (
                        <button
                          type="button"
                          className="btn-indigo"
                          style={{ padding: '7px 14px', fontSize: 12 }}
                          disabled={updatingRoleId === m.user_id}
                          onClick={async () => {
                            setUpdatingRoleId(m.user_id);
                            try {
                              await onChangeUserRole(m.user_id, 'admin');
                            } finally {
                              setUpdatingRoleId(null);
                            }
                          }}
                        >
                          <ArrowUpCircle size={14} />
                          {updatingRoleId === m.user_id ? 'กำลังอัพเกรด...' : 'อัพเกรดเป็นผู้ดูแล'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn-outline-light"
                          style={{ padding: '6px 12px', fontSize: 11.5 }}
                          disabled={updatingRoleId === m.user_id}
                          onClick={async () => {
                            setUpdatingRoleId(m.user_id);
                            try {
                              await onChangeUserRole(m.user_id, 'member');
                            } finally {
                              setUpdatingRoleId(null);
                            }
                          }}
                        >
                          {updatingRoleId === m.user_id ? 'กำลังปรับสิทธิ์...' : 'ลดสิทธิ์เป็นสมาชิก'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
