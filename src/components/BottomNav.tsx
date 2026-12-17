import React from 'react';
import { BookOpen, Clock, Home, Search, ShieldCheck, User } from 'lucide-react';
import type { Role, TabKey } from '../types';

interface BottomNavProps {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  role?: Role;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelect, role }) => {
  return (
    <nav className="bottom-nav" aria-label="เมนูหลัก">
      <button
        type="button"
        className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
        onClick={() => onSelect('home')}
      >
        <Home size={20} strokeWidth={activeTab === 'home' ? 2.4 : 1.8} />
        <span>หน้าหลัก</span>
      </button>

      <button
        type="button"
        className={`nav-item ${activeTab === 'borrowed' ? 'active' : ''}`}
        onClick={() => onSelect('borrowed')}
      >
        <BookOpen size={20} strokeWidth={activeTab === 'borrowed' ? 2.4 : 1.8} />
        <span>ยืม/คืน</span>
      </button>

      <button
        type="button"
        className={`nav-center-wrap ${activeTab === 'search' ? 'active' : ''}`}
        onClick={() => onSelect('search')}
        aria-label="ค้นหาหนังสือทั้งหมด"
      >
        <div className="nav-center-circle">
          <Search size={22} strokeWidth={2.2} />
        </div>
        <span className="nav-center-label">ค้นหา</span>
      </button>

      <button
        type="button"
        className={`nav-item ${activeTab === 'history' ? 'active' : ''}`}
        onClick={() => onSelect('history')}
      >
        <Clock size={20} strokeWidth={activeTab === 'history' ? 2.4 : 1.8} />
        <span>ประวัติ</span>
      </button>

      <button
        type="button"
        className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
        onClick={() => onSelect('profile')}
      >
        {role === 'admin' ? (
          <ShieldCheck size={20} strokeWidth={activeTab === 'profile' ? 2.4 : 1.8} />
        ) : (
          <User size={20} strokeWidth={activeTab === 'profile' ? 2.4 : 1.8} />
        )}
        <span>{role === 'admin' ? 'ผู้ดูแล' : 'บัญชี'}</span>
      </button>
    </nav>
  );
};
