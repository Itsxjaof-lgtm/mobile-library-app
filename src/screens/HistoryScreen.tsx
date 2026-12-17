import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { BookCover } from '../components/BookCover';
import type { BorrowRecord, User } from '../types';

interface HistoryScreenProps {
  user: User | null;
  history: BorrowRecord[];
  onGoAuth: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ user, history, onGoAuth }) => {
  const [filter, setFilter] = React.useState<'all' | 'borrowed' | 'returned'>('all');

  if (!user) {
    return (
      <div className="screen-scroll">
        <div className="home-header">
          <div>
            <h1 className="greet-title">ประวัติการยืม-คืนหนังสือ</h1>
            <p className="greet-sub">ตรวจสอบรายการย้อนหลังทั้งหมด</p>
          </div>
        </div>
        <div style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div className="dark-card-col">
            <Clock size={40} color="#4752c4" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>เข้าสู่ระบบเพื่อดูประวัติ</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#9ea5c2' }}>
              ระบบจะแสดงวันยืม วันกำหนดคืน และวันที่คืนหนังสือทั้งหมดของคุณ
            </p>
            <button type="button" className="btn-coral" onClick={onGoAuth}>
              เข้าสู่ระบบ
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filtered = history.filter((item) => filter === 'all' || item.status === filter);

  return (
    <div className="screen-scroll">
      <div className="home-header" style={{ paddingBottom: 10 }}>
        <div>
          <h1 className="greet-title">ประวัติการยืม-คืนหนังสือ</h1>
          <p className="greet-sub">
            {user.role === 'admin' ? 'ประวัติทั้งหมดในระบบ' : `รายการของ ${user.full_name}`} (
            {filtered.length})
          </p>
        </div>
      </div>

      <div className="chip-row">
        <button
          type="button"
          className={`chip ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          ทั้งหมด ({history.length})
        </button>
        <button
          type="button"
          className={`chip ${filter === 'borrowed' ? 'active' : ''}`}
          onClick={() => setFilter('borrowed')}
        >
          กำลังยืม ({history.filter((h) => h.status === 'borrowed').length})
        </button>
        <button
          type="button"
          className={`chip ${filter === 'returned' ? 'active' : ''}`}
          onClick={() => setFilter('returned')}
        >
          คืนแล้ว ({history.filter((h) => h.status === 'returned').length})
        </button>
      </div>

      <div style={{ padding: '0 20px' }}>
        {filtered.length === 0 ? (
          <div className="empty-state">ยังไม่มีประวัติการยืม-คืนหนังสือในหมวดนี้</div>
        ) : (
          filtered.map((item) => (
            <div key={item.record_id} className="dark-card-col">
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <BookCover
                  title={item.title}
                  author={item.author}
                  gradient={item.cover_gradient}
                  width={54}
                  height={78}
                  fontSize={9}
                />
                <div className="card-main">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <h3 className="card-title" style={{ margin: 0 }}>
                      {item.title}
                    </h3>
                    <span
                      className={`status-badge ${
                        item.status === 'borrowed' ? 'status-borrowed' : 'status-returned'
                      }`}
                    >
                      {item.status === 'borrowed' ? 'กำลังยืม' : 'คืนแล้ว'}
                    </span>
                  </div>
                  <p className="card-author" style={{ marginTop: 4 }}>
                    โดย {item.author}
                    {user.role === 'admin' && item.member_name ? ` • ผู้ยืม: ${item.member_name}` : ''}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 10,
                      fontSize: 11.5,
                      color: '#9ea5c2',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={12} /> ยืม: {item.borrow_date}
                    </span>
                    <span>กำหนดคืน: {item.due_date}</span>
                    {item.return_date && (
                      <span style={{ color: '#4ade80' }}>คืนจริง: {item.return_date}</span>
                    )}
                  </div>
                  {item.note && (
                    <div style={{ marginTop: 5, fontSize: 11.5, color: '#cbd5e1' }}>
                      หมายเหตุ: {item.note}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
