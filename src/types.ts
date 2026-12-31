export type PaymentMethod = 'Transfer' | 'Tunai' | 'QRIS';

export type InfaqCategory = 'Reguler' | 'Subsidi Silang' | 'Beasiswa' | 'Bersaudara';

export interface Student {
  id: string;
  name: string;
  nis: string;
  class_name: string;
  parent_name: string;
  parent_wa: string;
  monthly_infaq: number;
  infaq_category: InfaqCategory | string;
  notes: string;
  is_active: boolean;
  created_at?: string;
}

export interface InfaqPayment {
  id: string;
  student_id: string;
  billing_month: string; // YYYY-MM
  amount_paid: number;
  expected_amount: number;
  payment_date: string; // YYYY-MM-DD
  payment_method: PaymentMethod | string;
  receipt_no: string;
  notes: string;
  created_at?: string;
}

export interface ReminderLog {
  id: string;
  student_id: string;
  billing_month: string;
  template_type: ReminderTemplateType;
  sent_at: string;
}

export type ReminderTemplateType = 'awal_bulan' | 'pengingat_halus' | 'konfirmasi_transfer';

export type PaymentStatus = 'lunas' | 'cicilan' | 'belum';

export interface StudentMonthSummary {
  student: Student;
  payments: InfaqPayment[];
  totalPaid: number;
  remaining: number;
  status: PaymentStatus;
  lastReminder?: ReminderLog;
}
