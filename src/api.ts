import type { AdminStats, Book, BorrowRecord, Category, MemberSummary, Role, User } from './types';

const TOKEN_KEY = 'mobile_library_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `เกิดข้อผิดพลาด (${res.status})`);
  }
  return data as T;
}

export const api = {
  register(payload: { full_name: string; email: string; phone: string; password: string }) {
    return request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  forgotPassword(payload: { email: string; phone: string; new_password: string }) {
    return request<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  me() {
    return request<{ user: User }>('/api/auth/me');
  },
  updateMyProfile(payload: { full_name: string; email: string; phone: string }) {
    return request<{ user: User; message: string }>('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  getCategories() {
    return request<{ categories: Category[] }>('/api/categories');
  },
  getBooks(params?: { q?: string; categoryId?: number | ''; status?: string }) {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.categoryId) sp.set('categoryId', String(params.categoryId));
    if (params?.status) sp.set('status', params.status);
    const qs = sp.toString();
    return request<{ books: Book[] }>(`/api/books${qs ? `?${qs}` : ''}`);
  },
  getBook(id: number) {
    return request<{ book: Book }>(`/api/books/${id}`);
  },
  borrowBook(payload: { book_id: number; due_date: string; note?: string }) {
    return request<{ record: BorrowRecord; message: string }>('/api/borrow', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  returnBook(record_id: number) {
    return request<{ message: string; return_date: string }>('/api/return', {
      method: 'POST',
      body: JSON.stringify({ record_id }),
    });
  },
  getMyBorrows() {
    return request<{ records: BorrowRecord[] }>('/api/borrow/my');
  },
  getHistory(status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return request<{ history: BorrowRecord[] }>(`/api/borrow/history${qs}`);
  },
  getAdminStats() {
    return request<AdminStats>('/api/admin/stats');
  },
  getAdminMembers() {
    return request<{ members: MemberSummary[] }>('/api/admin/members');
  },
  updateUserRole(userId: number, role: Role) {
    return request<{ user: User; message: string }>(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },
  updateUserProfile(userId: number, payload: { full_name: string; email: string; phone: string }) {
    return request<{ user: User; message: string }>(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteBook(bookId: number) {
    return request<{ message: string }>(`/api/books/${bookId}`, {
      method: 'DELETE',
    });
  },
  getAdminBorrowed() {
    return request<{ borrowed: BorrowRecord[] }>('/api/admin/borrowed');
  },
  addBook(payload: {
    isbn: string;
    title: string;
    author: string;
    category_id: number;
    synopsis: string;
    cover_gradient: string;
    rating: number;
  }) {
    return request<{ book: Book; message: string }>('/api/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
