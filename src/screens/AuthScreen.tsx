import React from 'react';
import { BookOpen, KeyRound, LogIn, ShieldCheck, UserPlus } from 'lucide-react';

interface AuthScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (payload: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  onForgotPassword: (payload: {
    email: string;
    phone: string;
    new_password: string;
  }) => Promise<string>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLogin,
  onRegister,
  onForgotPassword,
}) => {
  const [mode, setMode] = React.useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fullName, setFullName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [successMsg, setSuccessMsg] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const switchMode = (next: 'login' | 'register' | 'forgot') => {
    setMode(next);
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'register') {
      if (!fullName.trim() || !email.trim() || !phone.trim() || !password.trim()) {
        setError('กรุณากรอกข้อมูลการสร้างบัญชีให้ครบถ้วนทุกช่อง');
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
        setError(err instanceof Error ? err.message : 'สร้างบัญชีไม่สำเร็จ');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'forgot') {
      if (!email.trim() || !phone.trim() || !newPassword.trim() || !confirmPassword.trim()) {
        setError('กรุณากรอกอีเมล เบอร์โทรศัพท์ และรหัสผ่านใหม่ให้ครบถ้วน');
        return;
      }
      if (newPassword.trim() !== confirmPassword.trim()) {
        setError('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
        return;
      }
      setLoading(true);
      try {
        const msg = await onForgotPassword({
          email: email.trim(),
          phone: phone.trim(),
          new_password: newPassword.trim(),
        });
        setPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setMode('login');
        setSuccessMsg(msg);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'ไม่สามารถรีเซ็ตรหัสผ่านได้');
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
      await onLogin(email.trim(), password.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-scroll" style={{ paddingBottom: 32 }}>
      {/* Brand Hero */}
      <div style={{ padding: '28px 20px 18px', textAlign: 'center' }}>
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: 20,
            background: 'linear-gradient(145deg, #F06464 0%, #4752C4 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 12px 26px rgba(240, 100, 100, 0.3)',
            marginBottom: 12,
          }}
        >
          <BookOpen size={28} color="#ffffff" />
        </div>
        <h1 className="greet-title" style={{ fontSize: 20 }}>
          ระบบยืม-คืนหนังสือห้องสมุด
        </h1>
        <p className="greet-sub" style={{ fontSize: 12.5 }}>
          กรุณาเข้าสู่ระบบก่อนเริ่มใช้งาน (รองรับทั้งสมาชิกและผู้ดูแลระบบ)
        </p>
      </div>

      <div style={{ padding: '0 20px' }}>
        <div className="seg-tabs">
          <button
            type="button"
            className={`seg-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            เข้าสู่ระบบ
          </button>
          <button
            type="button"
            className={`seg-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            สร้างบัญชี
          </button>
          <button
            type="button"
            className={`seg-tab ${mode === 'forgot' ? 'active' : ''}`}
            onClick={() => switchMode('forgot')}
          >
            ลืมรหัสผ่าน
          </button>
        </div>

        <form className="dark-card-col" onSubmit={handleSubmit}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div
              className="avatar-circle"
              style={{
                width: 40,
                height: 40,
                background:
                  mode === 'forgot' ? '#D99B43' : mode === 'register' ? '#4752C4' : '#F06464',
              }}
            >
              {mode === 'forgot' ? (
                <KeyRound size={18} />
              ) : mode === 'register' ? (
                <UserPlus size={18} />
              ) : (
                <LogIn size={18} />
              )}
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 15 }}>
                {mode === 'login'
                  ? 'เข้าสู่ระบบใช้งาน'
                  : mode === 'register'
                  ? 'สร้างบัญชีสมาชิกใหม่'
                  : 'กู้คืน / ตั้งรหัสผ่านใหม่'}
              </h2>
              <p style={{ margin: 0, fontSize: 11.5, color: '#9ea5c2' }}>
                {mode === 'login'
                  ? 'ช่องทางเดียวสำหรับสมาชิกและผู้ดูแลระบบ (แยกสิทธิ์ตามอีเมล)'
                  : mode === 'register'
                  ? 'กรอกข้อมูลให้ครบถ้วนเพื่อสร้างบัญชีสมาชิก'
                  : 'ยืนยันอีเมลและเบอร์โทรศัพท์ที่ลงทะเบียนไว้เพื่อเปลี่ยนรหัสผ่าน'}
              </p>
            </div>
          </div>

          {error && <div className="alert-error">{error}</div>}
          {successMsg && <div className="alert-success">{successMsg}</div>}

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

          {mode === 'forgot' && (
            <>
              <div className="form-group">
                <label className="form-label">เบอร์โทรศัพท์ที่ลงทะเบียน *</label>
                <input
                  className="form-input"
                  type="tel"
                  placeholder="เช่น 081-234-5678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">รหัสผ่านใหม่ *</label>
                <input
                  className="form-input"
                  type="password"
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">ยืนยันรหัสผ่านใหม่ *</label>
                <input
                  className="form-input"
                  type="password"
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </>
          )}

          {mode !== 'forgot' && (
            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <label className="form-label" style={{ marginBottom: 0 }}>
                  รหัสผ่าน *
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    className="link-btn"
                    style={{ color: '#f06464', fontSize: 11.5, padding: 0 }}
                    onClick={() => switchMode('forgot')}
                  >
                    ลืมรหัสผ่าน?
                  </button>
                )}
              </div>
              <input
                className="form-input"
                type="password"
                placeholder="อย่างน้อย 6 ตัวอักษร"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          <button type="submit" className="btn-coral" style={{ width: '100%' }} disabled={loading}>
            {loading
              ? 'กำลังดำเนินการ...'
              : mode === 'register'
              ? 'สร้างบัญชีสมาชิก'
              : mode === 'forgot'
              ? 'บันทึกรหัสผ่านใหม่'
              : 'เข้าสู่ระบบ'}
          </button>

          {mode === 'login' && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 6,
                marginTop: 12,
                fontSize: 12,
                color: '#9ea5c2',
              }}
            >
              <span>ยังไม่มีบัญชี?</span>
              <button
                type="button"
                className="link-btn"
                style={{ color: '#ffffff', fontWeight: 600, padding: 0 }}
                onClick={() => switchMode('register')}
              >
                สร้างบัญชีใหม่
              </button>
            </div>
          )}
        </form>

        {/* Unified Demo Credentials Helper */}
        {mode === 'login' && (
          <div className="dark-card-col">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 8,
                color: '#9ea5c2',
              }}
            >
              <ShieldCheck size={14} color="#f06464" />
              บัญชีทดสอบในระบบ (เข้าสู่ระบบช่องทางเดียวกัน)
            </div>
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
                สมาชิก: Rahul Shinde (rahul@library.ac.th / 123456)
              </button>
              <button
                type="button"
                className="btn-outline-light"
                onClick={() => {
                  setEmail('admin@library.ac.th');
                  setPassword('admin123');
                  setError('');
                }}
              >
                ผู้ดูแลระบบ: บรรณารักษ์ (admin@library.ac.th / admin123)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
