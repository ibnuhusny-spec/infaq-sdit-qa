import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { InfaqPayment, ReminderLog, Student } from '../types';
import { createDemoPayments, DEMO_REMINDERS, DEMO_STUDENTS } from './demoData';

const LS_SUPABASE_URL = 'qa_supabase_url';
const LS_SUPABASE_KEY = 'qa_supabase_anon_key';
const LS_STUDENTS = 'qa_demo_students';
const LS_PAYMENTS = 'qa_demo_payments';
const LS_REMINDERS = 'qa_demo_reminders';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseConfig {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  const lsUrl = localStorage.getItem(LS_SUPABASE_URL) || '';
  const lsKey = localStorage.getItem(LS_SUPABASE_KEY) || '';

  return {
    url: lsUrl || envUrl || '',
    anonKey: lsKey || envKey || '',
  };
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  localStorage.setItem(LS_SUPABASE_URL, url.trim());
  localStorage.setItem(LS_SUPABASE_KEY, anonKey.trim());
}

export function clearSupabaseConfig(): void {
  localStorage.removeItem(LS_SUPABASE_URL);
  localStorage.removeItem(LS_SUPABASE_KEY);
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  return (
    Boolean(url && anonKey) &&
    !url.includes('your-project-id') &&
    !anonKey.includes('your-supabase-anon-key')
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabaseConfig();
  return createClient(url, anonKey);
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

export const infaqService = {
  async testConnection(): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, error: 'URL atau Anon Key Supabase belum diisi.' };
    }
    const { error } = await client.from('students').select('id').limit(1);
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  },

  async fetchAll(): Promise<{
    students: Student[];
    payments: InfaqPayment[];
    reminders: ReminderLog[];
    source: 'supabase' | 'local';
  }> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        students: readLocal<Student[]>(LS_STUDENTS, DEMO_STUDENTS),
        payments: readLocal<InfaqPayment[]>(LS_PAYMENTS, createDemoPayments()),
        reminders: readLocal<ReminderLog[]>(LS_REMINDERS, DEMO_REMINDERS),
        source: 'local',
      };
    }

    const [studentsRes, paymentsRes, remindersRes] = await Promise.all([
      client.from('students').select('*').order('class_name').order('name'),
      client.from('infaq_payments').select('*').order('created_at', { ascending: false }),
      client.from('reminder_logs').select('*').order('sent_at', { ascending: false }),
    ]);

    if (studentsRes.error) throw new Error(studentsRes.error.message);
    if (paymentsRes.error) throw new Error(paymentsRes.error.message);
    if (remindersRes.error) throw new Error(remindersRes.error.message);

    return {
      students: (studentsRes.data || []) as Student[],
      payments: (paymentsRes.data || []) as InfaqPayment[],
      reminders: (remindersRes.data || []) as ReminderLog[],
      source: 'supabase',
    };
  },

  async upsertStudent(student: Omit<Student, 'id'> & { id?: string }): Promise<Student> {
    const client = getSupabaseClient();
    if (!client) {
      const list = readLocal<Student[]>(LS_STUDENTS, DEMO_STUDENTS);
      if (student.id) {
        const updated = { ...student, id: student.id } as Student;
        writeLocal(
          LS_STUDENTS,
          list.map((s) => (s.id === student.id ? updated : s))
        );
        return updated;
      }
      const created: Student = {
        ...student,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      writeLocal(LS_STUDENTS, [...list, created]);
      return created;
    }

    const { data, error } = await client
      .from('students')
      .upsert(student)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Student;
  },

  async upsertStudentsBulk(
    students: Omit<Student, 'id'>[],
    onProgress?: (done: number, total: number) => void
  ): Promise<Student[]> {
    const client = getSupabaseClient();
    const total = students.length;

    if (!client) {
      const existing = readLocal<Student[]>(LS_STUDENTS, DEMO_STUDENTS);
      const createdList: Student[] = students.map((s) => ({
        ...s,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      }));
      writeLocal(LS_STUDENTS, [...existing, ...createdList]);
      onProgress?.(total, total);
      return createdList;
    }

    const CHUNK_SIZE = 100;
    const inserted: Student[] = [];
    for (let i = 0; i < total; i += CHUNK_SIZE) {
      const chunk = students.slice(i, i + CHUNK_SIZE);
      const { data, error } = await client
        .from('students')
        .insert(chunk)
        .select();
      if (error) throw new Error(error.message);
      if (data) inserted.push(...(data as Student[]));
      onProgress?.(Math.min(i + CHUNK_SIZE, total), total);
    }
    return inserted;
  },

  async deleteStudent(id: string): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      const list = readLocal<Student[]>(LS_STUDENTS, DEMO_STUDENTS);
      writeLocal(
        LS_STUDENTS,
        list.filter((s) => s.id !== id)
      );
      return;
    }
    const { error } = await client.from('students').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async addPayment(payment: Omit<InfaqPayment, 'id'>): Promise<InfaqPayment> {
    const client = getSupabaseClient();
    if (!client) {
      const list = readLocal<InfaqPayment[]>(LS_PAYMENTS, createDemoPayments());
      const created: InfaqPayment = {
        ...payment,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      writeLocal(LS_PAYMENTS, [created, ...list]);
      return created;
    }

    const { data, error } = await client
      .from('infaq_payments')
      .insert(payment)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as InfaqPayment;
  },

  async deletePayment(id: string): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      const list = readLocal<InfaqPayment[]>(LS_PAYMENTS, createDemoPayments());
      writeLocal(
        LS_PAYMENTS,
        list.filter((p) => p.id !== id)
      );
      return;
    }
    const { error } = await client.from('infaq_payments').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async updatePayment(
    id: string,
    updates: Partial<Pick<InfaqPayment, 'amount_paid' | 'payment_method' | 'payment_date' | 'notes'>>
  ): Promise<InfaqPayment> {
    const client = getSupabaseClient();
    if (!client) {
      const list = readLocal<InfaqPayment[]>(LS_PAYMENTS, createDemoPayments());
      let updatedItem: InfaqPayment | null = null;
      const next = list.map((p) => {
        if (p.id === id) {
          updatedItem = { ...p, ...updates };
          return updatedItem;
        }
        return p;
      });
      writeLocal(LS_PAYMENTS, next);
      if (!updatedItem) throw new Error('Transaksi tidak ditemukan.');
      return updatedItem;
    }

    const { data, error } = await client
      .from('infaq_payments')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as InfaqPayment;
  },

  async resetPaymentsOnly(): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      writeLocal<InfaqPayment[]>(LS_PAYMENTS, []);
      writeLocal<ReminderLog[]>(LS_REMINDERS, []);
      return;
    }
    const { error: err1 } = await client
      .from('infaq_payments')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (err1) throw new Error(err1.message);

    const { error: err2 } = await client
      .from('reminder_logs')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (err2) throw new Error(err2.message);
  },

  async resetAllData(): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      writeLocal<Student[]>(LS_STUDENTS, []);
      writeLocal<InfaqPayment[]>(LS_PAYMENTS, []);
      writeLocal<ReminderLog[]>(LS_REMINDERS, []);
      return;
    }
    await infaqService.resetPaymentsOnly();
    const { error } = await client
      .from('students')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) throw new Error(error.message);
  },

  async logReminder(entry: Omit<ReminderLog, 'id' | 'sent_at'>): Promise<ReminderLog> {
    const client = getSupabaseClient();
    if (!client) {
      const list = readLocal<ReminderLog[]>(LS_REMINDERS, DEMO_REMINDERS);
      const created: ReminderLog = {
        ...entry,
        id: crypto.randomUUID(),
        sent_at: new Date().toISOString(),
      };
      writeLocal(LS_REMINDERS, [created, ...list]);
      return created;
    }

    const { data, error } = await client
      .from('reminder_logs')
      .insert(entry)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ReminderLog;
  },

  async seedDemoToSupabase(): Promise<void> {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase belum terhubung.');
    const { error: errStudents } = await client
      .from('students')
      .upsert(DEMO_STUDENTS, { onConflict: 'id' });
    if (errStudents) throw new Error(errStudents.message);

    const demoPayments = createDemoPayments();
    const { error: errPayments } = await client
      .from('infaq_payments')
      .upsert(demoPayments, { onConflict: 'id' });
    if (errPayments) throw new Error(errPayments.message);
  },
};
