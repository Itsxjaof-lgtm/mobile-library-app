import React from 'react';
import { BookOpen, Clock, LogOut, Mail, Phone, UserCheck } from 'lucide-react';
import type { BorrowRecord, TabKey, User } from '../types';

interface MemberProfileScreenProps {
  user: User;
  records: BorrowRecord[];
  onNavigate: (tab: TabKey) => void;
  onLogout: () => void;
}

export const MemberProfileScreen: React.FC<MemberProfileScreenProps> = ({
  user,
  records,
  onNavigate,
  onLogout,
}) => {
  const activeCount = records.filter((r) => r.status === 'borrowed').length;
  const returnedCount = records.filter((r) => r.status === 'returned').length;

  return (
    <div className="screen-scroll">
      <header className="home-header">
        <div>
          <h1 className="greet-title">โปรไฟล์สมาชิก</h1>
          <p className="greet-sub">ข้อมูลบัญชีและสถิติการยืมหนังสือ</p>
        </div>
        <button type="button" className="icon-btn-dark" onClick={onLogout} title="ออกจากระบบ">
          <LogOut size={17} />
        </button>
      </header>

      <div style={{ padding: '0 20px' }}>
        <div className="dark-card-col" style={{ textAlign: 'center', padding: 22 }}>
          <div
            className="avatar-circle"
            style={{
              width: 68,
              height: 68,
              fontSize: 24,
              background: user.avatar_color,
              margin: '0 auto 12px',
            }}
          >
            {user.full_name.slice(0, 2).toUpperCase()}
          </div>
          <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>{user.full_name}</h2>
          <span className="status-badge status-returned" style={{ marginBottom: 14 }}>
            <UserCheck size={12} /> {user.member_code} • สมาชิกห้องสมุด
          </span>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              textAlign: 'left',
              marginTop: 10,
              paddingTop: 12,
              borderTop: '1px solid rgba(255,255,255,0.08)',
              fontSize: 13,
              color: '#cbd5e1',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Mail size={15} color="#9ea5c2" /> {user.email}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Phone size={15} color="#9ea5c2" /> {user.phone}
            </div>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card" onClick={() => onNavigate('borrowed')} style={{ cursor: 'pointer' }}>
            <div className="stat-val" style={{ color: '#f06464' }}>
              {activeCount}
            </div>
            <div className="stat-lbl">กำลังยืมอยู่</div>
          </div>
          <div className="stat-card" onClick={() => onNavigate('history')} style={{ cursor: 'pointer' }}>
            <div className="stat-val" style={{ color: '#4ade80' }}>
              {returnedCount}
            </div>
            <div className="stat-lbl">คืนแล้วทั้งหมด</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            className="btn-indigo"
            style={{ width: '100%' }}
            onClick={() => onNavigate('borrowed')}
          >
            <BookOpen size={16} /> จัดการหนังสือที่ยืม / คืนหนังสือ
          </button>
          <button
            type="button"
            className="btn-outline-light"
            style={{ width: '100%' }}
            onClick={() => onNavigate('history')}
          >
            <Clock size={15} style={{ verticalAlign: -3, marginRight: 6 }} />
            ดูประวัติการยืม-คืนทั้งหมด
          </button>
          <button
            type="button"
            className="btn-coral"
            style={{ width: '100%', marginTop: 6 }}
            onClick={onLogout}
          >
            <LogOut size={16} /> ออกจากระบบ
          </button>
        </div>
      </div>
    </div>
  );
};
