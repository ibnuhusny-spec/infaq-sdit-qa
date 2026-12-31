import { InfaqPayment, ReminderLog, Student } from '../types';
import { getCurrentBillingMonth, getTodayIso } from './format';

export const DEMO_STUDENTS: Student[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Ahmad Fauzan',
    nis: 'QA-2026-001',
    class_name: '1A',
    parent_name: 'Ayah/Bunda Ahmad',
    parent_wa: '6281234567801',
    monthly_infaq: 350000,
    infaq_category: 'Reguler',
    notes: 'Tarif standar kelas 1',
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Aisyah Humaira',
    nis: 'QA-2026-002',
    class_name: '1A',
    parent_name: 'Bunda Aisyah',
    parent_wa: '6281234567802',
    monthly_infaq: 250000,
    infaq_category: 'Subsidi Silang',
    notes: 'Keringanan sesuai musyawarah awal tahun',
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Muhammad Bilal',
    nis: 'QA-2026-003',
    class_name: '2B',
    parent_name: 'Ayah Bilal',
    parent_wa: '6281234567803',
    monthly_infaq: 400000,
    infaq_category: 'Reguler',
    notes: 'Termasuk infaq pengembangan sukarela',
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Fatimah Az-Zahra',
    nis: 'QA-2026-004',
    class_name: '2B',
    parent_name: 'Ayah/Bunda Fatimah',
    parent_wa: '6281234567804',
    monthly_infaq: 150000,
    infaq_category: 'Beasiswa',
    notes: 'Program beasiswa yayasan 50%',
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    name: 'Zaid Abdurrahman',
    nis: 'QA-2026-005',
    class_name: '3A',
    parent_name: 'Bunda Zaid',
    parent_wa: '6281234567805',
    monthly_infaq: 300000,
    infaq_category: 'Bersaudara',
    notes: 'Kakak-adik dengan Aisyah (potongan saudara)',
    is_active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    name: 'Khadijah Salma',
    nis: 'QA-2026-006',
    class_name: '4A',
    parent_name: 'Ayah/Bunda Salma',
    parent_wa: '6281234567806',
    monthly_infaq: 350000,
    infaq_category: 'Reguler',
    notes: '',
    is_active: true,
  },
];

export function createDemoPayments(): InfaqPayment[] {
  const currentMonth = getCurrentBillingMonth();
  const compact = currentMonth.replace('-', '');
  const today = getTodayIso();

  return [
    {
      id: '22222222-2222-4222-8222-222222222201',
      student_id: '11111111-1111-4111-8111-111111111101',
      billing_month: currentMonth,
      amount_paid: 350000,
      expected_amount: 350000,
      payment_date: today,
      payment_method: 'Transfer',
      receipt_no: `INF-${compact}-1001`,
      notes: 'Transfer BSI a.n. Ayah Ahmad',
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      student_id: '11111111-1111-4111-8111-111111111103',
      billing_month: currentMonth,
      amount_paid: 200000,
      expected_amount: 400000,
      payment_date: today,
      payment_method: 'Tunai',
      receipt_no: `INF-${compact}-1002`,
      notes: 'Cicilan tahap 1',
    },
    {
      id: '22222222-2222-4222-8222-222222222203',
      student_id: '11111111-1111-4111-8111-111111111106',
      billing_month: currentMonth,
      amount_paid: 350000,
      expected_amount: 350000,
      payment_date: today,
      payment_method: 'QRIS',
      receipt_no: `INF-${compact}-1003`,
      notes: '',
    },
  ];
}

export const DEMO_REMINDERS: ReminderLog[] = [];
