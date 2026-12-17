export type Role = 'member' | 'admin';

export interface User {
  user_id: number;
  member_code: string;
  full_name: string;
  email: string;
  phone: string;
  role: Role;
  avatar_color: string;
  created_at: string;
}

export interface Category {
  category_id: number;
  name: string;
  slug: string;
  color_hex: string;
  icon_name: string;
  book_count?: number;
}

export interface Book {
  book_id: number;
  isbn: string;
  title: string;
  author: string;
  category_id: number;
  category_name: string;
  category_slug?: string;
  category_color: string;
  synopsis: string;
  cover_gradient: string;
  rating: number;
  status: 'available' | 'borrowed';
  created_at: string;
  active_record_id?: number | null;
  borrower_user_id?: number | null;
  borrower_name?: string | null;
  active_borrow_date?: string | null;
  active_due_date?: string | null;
}

export interface BorrowRecord {
  record_id: number;
  user_id: number;
  book_id: number;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: 'borrowed' | 'returned';
  note: string;
  title: string;
  author: string;
  isbn: string;
  cover_gradient: string;
  book_status?: 'available' | 'borrowed';
  category_name?: string;
  category_color?: string;
  member_name?: string;
  member_code?: string;
  member_phone?: string;
  member_email?: string;
}

export interface AdminStats {
  total_books: number;
  available_books: number;
  borrowed_books: number;
  total_members: number;
}

export interface MemberSummary extends User {
  active_borrows: number;
  total_borrows: number;
}

export type TabKey = 'home' | 'borrowed' | 'search' | 'history' | 'profile';
