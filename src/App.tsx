import React from 'react';
import { api, getStoredToken, setStoredToken } from './api';
import { BottomNav } from './components/BottomNav';
import { AdminScreen } from './screens/AdminScreen';
import { AuthScreen } from './screens/AuthScreen';
import { BookDetailModal } from './screens/BookDetailModal';
import { BorrowedScreen } from './screens/BorrowedScreen';
import { CatalogScreen } from './screens/CatalogScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MemberProfileScreen } from './screens/MemberProfileScreen';
import type {
  AdminStats,
  Book,
  BorrowRecord,
  Category,
  MemberSummary,
  Role,
  TabKey,
  User,
} from './types';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = React.useState<TabKey>('home');
  const [user, setUser] = React.useState<User | null>(null);
  const [books, setBooks] = React.useState<Book[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [myRecords, setMyRecords] = React.useState<BorrowRecord[]>([]);
  const [history, setHistory] = React.useState<BorrowRecord[]>([]);
  const [adminStats, setAdminStats] = React.useState<AdminStats | null>(null);
  const [adminMembers, setAdminMembers] = React.useState<MemberSummary[]>([]);
  const [adminBorrowed, setAdminBorrowed] = React.useState<BorrowRecord[]>([]);
  const [selectedBook, setSelectedBook] = React.useState<Book | null>(null);
  const [searchOpts, setSearchOpts] = React.useState<{ q: string; categoryId: number | '' }>({
    q: '',
    categoryId: '',
  });
  const [toast, setToast] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = React.useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  const loadPublicData = React.useCallback(async () => {
    const [catsRes, booksRes] = await Promise.all([api.getCategories(), api.getBooks()]);
    setCategories(catsRes.categories);
    setBooks(booksRes.books);
    return booksRes.books;
  }, []);

  const loadUserData = React.useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setMyRecords([]);
      setHistory([]);
      setAdminStats(null);
      setAdminMembers([]);
      setAdminBorrowed([]);
      return;
    }

    const [myRes, histRes] = await Promise.all([api.getMyBorrows(), api.getHistory()]);
    setMyRecords(myRes.records);
    setHistory(histRes.history);

    if (currentUser.role === 'admin') {
      const [statsRes, membersRes, borrowedRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminMembers(),
        api.getAdminBorrowed(),
      ]);
      setAdminStats(statsRes);
      setAdminMembers(membersRes.members);
      setAdminBorrowed(borrowedRes.borrowed);
    } else {
      setAdminStats(null);
      setAdminMembers([]);
      setAdminBorrowed([]);
    }
  }, []);

  const refreshAll = React.useCallback(
    async (overrideUser?: User | null) => {
      const activeUser = overrideUser !== undefined ? overrideUser : user;
      const latestBooks = await loadPublicData();
      await loadUserData(activeUser);
      setSelectedBook((prev) => {
        if (!prev) return null;
        return latestBooks.find((b) => b.book_id === prev.book_id) || null;
      });
    },
    [loadPublicData, loadUserData, user]
  );

  React.useEffect(() => {
    (async () => {
      try {
        await loadPublicData();
        const token = getStoredToken();
        if (token) {
          const { user: me } = await api.me();
          setUser(me);
          await loadUserData(me);
        }
      } catch {
        setStoredToken(null);
        setUser(null);
      }
    })();
  }, [loadPublicData, loadUserData]);

  const handleLogin = async (email: string, password: string, expectedRole: Role) => {
    const res = await api.login({ email, password, expectedRole });
    setStoredToken(res.token);
    setUser(res.user);
    await refreshAll(res.user);
    showToast('success', `ยินดีต้อนรับ ${res.user.full_name}`);
    setActiveTab(res.user.role === 'admin' ? 'profile' : 'home');
  };

  const handleRegister = async (payload: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const res = await api.register(payload);
    setStoredToken(res.token);
    setUser(res.user);
    await refreshAll(res.user);
    showToast('success', `สมัครสมาชิกสำเร็จ รหัส ${res.user.member_code}`);
    setActiveTab('home');
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setMyRecords([]);
    setHistory([]);
    setAdminStats(null);
    setAdminMembers([]);
    setAdminBorrowed([]);
    showToast('success', 'ออกจากระบบเรียบร้อยแล้ว');
    setActiveTab('home');
  };

  const handleBorrow = async (bookId: number, dueDate: string, note: string) => {
    const res = await api.borrowBook({ book_id: bookId, due_date: dueDate, note });
    await refreshAll();
    showToast('success', res.message || 'ยืมหนังสือสำเร็จ');
  };

  const handleReturn = async (recordId: number) => {
    const res = await api.returnBook(recordId);
    await refreshAll();
    showToast('success', res.message || 'คืนหนังสือเรียบร้อยแล้ว');
  };

  const handleAddBook = async (payload: {
    isbn: string;
    title: string;
    author: string;
    category_id: number;
    synopsis: string;
    cover_gradient: string;
    rating: number;
  }) => {
    const res = await api.addBook(payload);
    await refreshAll();
    showToast('success', res.message || 'เพิ่มรายการหนังสือเรียบร้อยแล้ว');
  };

  const handleGoSearch = (opts?: { q?: string; categoryId?: number }) => {
    setSearchOpts({
      q: opts?.q || '',
      categoryId: opts?.categoryId ?? '',
    });
    setActiveTab('search');
  };

  const handleOpenBook = async (book: Book) => {
    setSelectedBook(book);
    try {
      const res = await api.getBook(book.book_id);
      setSelectedBook(res.book);
    } catch {
      // keep existing book summary
    }
  };

  return (
    <div className="app-stage">
      <main className="phone-shell">
        {toast && (
          <div className={`toast-banner ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
            <span>{toast.text}</span>
          </div>
        )}

        {activeTab === 'home' && (
          <HomeScreen
            user={user}
            books={books}
            categories={categories}
            myRecords={myRecords}
            onSelectBook={handleOpenBook}
            onGoSearch={handleGoSearch}
            onGoAuth={() => setActiveTab('profile')}
            onGoBorrowed={() => setActiveTab('borrowed')}
          />
        )}

        {activeTab === 'search' && (
          <CatalogScreen
            books={books}
            categories={categories}
            initialQuery={searchOpts.q}
            initialCategoryId={searchOpts.categoryId}
            onSelectBook={handleOpenBook}
          />
        )}

        {activeTab === 'borrowed' && (
          <BorrowedScreen
            user={user}
            records={myRecords}
            books={books}
            onReturn={handleReturn}
            onSelectBook={handleOpenBook}
            onGoAuth={() => setActiveTab('profile')}
            onGoSearch={() => handleGoSearch()}
          />
        )}

        {activeTab === 'history' && (
          <HistoryScreen user={user} history={history} onGoAuth={() => setActiveTab('profile')} />
        )}

        {activeTab === 'profile' &&
          (!user ? (
            <AuthScreen onLogin={handleLogin} onRegister={handleRegister} />
          ) : user.role === 'admin' ? (
            <AdminScreen
              user={user}
              stats={adminStats}
              members={adminMembers}
              borrowedList={adminBorrowed}
              categories={categories}
              onAddBook={handleAddBook}
              onReturnBook={handleReturn}
              onLogout={handleLogout}
            />
          ) : (
            <MemberProfileScreen
              user={user}
              records={myRecords}
              onNavigate={setActiveTab}
              onLogout={handleLogout}
            />
          ))}

        {selectedBook && (
          <BookDetailModal
            book={selectedBook}
            allBooks={books}
            user={user}
            onClose={() => setSelectedBook(null)}
            onSelectBook={handleOpenBook}
            onBorrow={handleBorrow}
            onReturn={handleReturn}
            onRequireAuth={() => {
              setSelectedBook(null);
              setActiveTab('profile');
              showToast('error', 'กรุณาเข้าสู่ระบบสมาชิกก่อนทำการยืมหนังสือ');
            }}
          />
        )}

        <BottomNav
          activeTab={activeTab}
          onSelect={(tab) => {
            setSelectedBook(null);
            setActiveTab(tab);
          }}
          role={user?.role}
        />
      </main>
    </div>
  );
};
