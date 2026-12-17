import React from 'react';
import { LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import type { Role } from '../types';

interface AuthScreenProps {
  onLogin: (email: string, password: string, expectedRole: Role) => Promise<void>;
  onRegister: (payload: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin, onRegister }) => {
  const [mode, setMode] = React.useState<'member' | 'register' | 'admin'>('member');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fullName, setFullName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const switchMode = (next: 'member' | 'register' | 'admin') => {
    setMode(next);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!fullName.trim() || !email.trim() || !phone.trim() || !password.trim()) {
        setError('กรุณากรอกข้อมูลการสมัครสมาชิกให้ครบถ้วนทุกช่อง');
        return;
      }
      setLoading(true);
      try {
        await onRegister({
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password: password.trim(),
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'สมัครสมาชิกไม่สำเร็จ');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError('กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน');
      return;
    }
    setLoading(true);
    try {
      await onLogin(email.trim(), password.trim(), mode === 'admin' ? 'admin' : 'member');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-scroll">
      <div className="home-header">
        <div>
          <h1 className="greet-title">บัญชีผู้ใช้งานระบบ</h1>
          <p className="greet-sub">เข้าสู่ระบบสมาชิก สมัครสมาชิก หรือเข้าสู่ระบบผู้ดูแล</p>
        </div>
      </div>

      <div style={{ padding: '0 20px' }}>
        <div className="seg-tabs">
          <button
            type="button"
            className={`seg-tab ${mode === 'member' ? 'active' : ''}`}
            onClick={() => switchMode('member')}
          >
            สมาชิก
          </button>
          <button
            type="button"
            className={`seg-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            สมัครสมาชิก
          </button>
          <button
            type="button"
            className={`seg-tab ${mode === 'admin' ? 'active' : ''}`}
            onClick={() => switchMode('admin')}
          >
            ผู้ดูแลระบบ
          </button>
        </div>

        <form className="dark-card-col" onSubmit={handleSubmit}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div
              className="avatar-circle"
              style={{
                width: 38,
                height: 38,
                background: mode === 'admin' ? '#D99B43' : mode === 'register' ? '#4752C4' : '#F06464',
              }}
            >
              {mode === 'admin' ? (
                <ShieldCheck size={18} />
              ) : mode === 'register' ? (
                <UserPlus size={18} />
              ) : (
                <LogIn size={18} />
              )}
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 15 }}>
                {mode === 'member'
                  ? 'เข้าสู่ระบบสมาชิก'
                  : mode === 'register'
                  ? 'สมัครสมาชิกใหม่'
                  : 'เข้าสู่ระบบผู้ดูแลระบบ (Admin)'}
              </h2>
              <p style={{ margin: 0, fontSize: 11.5, color: '#9ea5c2' }}>
                {mode === 'admin'
                  ? 'จัดการสมาชิก เพิ่มหนังสือ และตรวจสอบรายการถูกยืม'
                  : 'กรอกข้อมูลให้ครบถ้วนเพื่อใช้งานระบบ'}
              </p>
            </div>
          </div>

          {error && <div className="alert-error">{error}</div>}

          {mode === 'register' && (
            <>
              <div className="form-group">
                <label className="form-label">ชื่อ-นามสกุล *</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="เช่น กิตติชัย ใจดี"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">เบอร์โทรศัพท์ *</label>
                <input
                  className="form-input"
                  type="tel"
                  placeholder="เช่น 089-123-4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">อีเมล *</label>
            <input
              className="form-input"
              type="email"
              placeholder="name@library.ac.th"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">รหัสผ่าน *</label>
            <input
              className="form-input"
              type="password"
              placeholder="อย่างน้อย 6 ตัวอักษร"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-coral" style={{ width: '100%' }} disabled={loading}>
            {loading
              ? 'กำลังดำเนินการ...'
              : mode === 'register'
              ? 'ยืนยันสมัครสมาชิก'
              : mode === 'admin'
              ? 'เข้าสู่ระบบผู้ดูแล'
              : 'เข้าสู่ระบบสมาชิก'}
          </button>
        </form>

        {/* Quick Demo Credentials Helper */}
        {mode !== 'register' && (
          <div className="dark-card-col">
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: '#9ea5c2' }}>
              บัญชีทดสอบในฐานข้อมูล (คลิกเพื่อกรอกอัตโนมัติ)
            </div>
            {mode === 'member' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  className="btn-outline-light"
                  onClick={() => {
                    setEmail('rahul@library.ac.th');
                    setPassword('123456');
                    setError('');
                  }}
                >
                  Rahul Shinde (rahul@library.ac.th / 123456)
                </button>
                <button
                  type="button"
                  className="btn-outline-light"
                  onClick={() => {
                    setEmail('somchai@library.ac.th');
                    setPassword('123456');
                    setError('');
                  }}
                >
                  สมชาย ใจดี (somchai@library.ac.th / 123456)
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn-outline-light"
                style={{ width: '100%' }}
                onClick={() => {
                  setEmail('admin@library.ac.th');
                  setPassword('admin123');
                  setError('');
                }}
              >
                ผู้ดูแลระบบ (admin@library.ac.th / admin123)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
