import { InfaqPayment, ReminderTemplateType, Student } from '../types';
import { formatDateId, formatMonthLabel, formatRupiah, normalizeWaNumber } from './format';

export const WA_GREETING_PREFIX =
  "Bismillāhirrahmānirrahīm.\nAssalāmu'alaikum Warahmatullāhi Wabarakātuh.";

export const REMINDER_TEMPLATE_LABELS: Record<ReminderTemplateType, string> = {
  awal_bulan: 'Sapaan Awal Bulan',
  pengingat_halus: 'Pengingat Lembut',
  konfirmasi_transfer: 'Konfirmasi Jika Sudah Transfer',
};

const HONORIFIC_PREFIXES = [
  'bapak',
  'ibu',
  'bpk',
  'bp.',
  'ayah',
  'bunda',
  'umi',
  'abi',
  'ustadz',
  'ustadzah',
  'h.',
  'hj.',
  'dr.',
];

export function formatParentSalutation(parentName: string): string {
  const trimmed = parentName.trim();
  if (!trimmed) return 'Bapak/Ibu Wali Murid';
  const lower = trimmed.toLowerCase();
  const hasPrefix = HONORIFIC_PREFIXES.some(
    (prefix) => lower === prefix || lower.startsWith(`${prefix} `) || lower.startsWith(`${prefix}/`)
  );
  return hasPrefix ? trimmed : `Bapak/Ibu ${trimmed}`;
}

export function buildReminderMessage(
  student: Student,
  billingMonth: string,
  remainingAmount: number,
  templateType: ReminderTemplateType
): string {
  const monthLabel = formatMonthLabel(billingMonth);
  const amountLabel = formatRupiah(remainingAmount);
  const parentSalutation = formatParentSalutation(student.parent_name);

  if (templateType === 'awal_bulan') {
    return `${WA_GREETING_PREFIX}

Semoga ${parentSalutation} beserta keluarga senantiasa dalam keadaan sehat, penuh keberkahan, dan dalam lindungan Allah Subhānahu wa Ta'ālā.

Dengan penuh hormat, kami dari bagian Keuangan SDIT Qurratu A'yun izin menyampaikan informasi Infaq Bulanan ananda *${student.name}* (Kelas ${student.class_name}) untuk bulan *${monthLabel}* sebesar *${amountLabel}*.

Apabila ${parentSalutation} sudah menunaikannya, mohon berkenan mengirimkan bukti transfer agar dapat segera kami catat dan terbitkan kuitansinya. Jika ada hal yang ingin dikomunikasikan, silakan menghubungi kami dengan nyaman.

Jazākumullāhu khairan katsīran atas perhatian dan kerja samanya.
Wassalāmu'alaikum Warahmatullāhi Wabarakātuh.`;
  }

  if (templateType === 'konfirmasi_transfer') {
    return `${WA_GREETING_PREFIX}

Semoga ${parentSalutation} sekeluarga selalu dalam lindungan dan rahmat Allah Subhānahu wa Ta'ālā.

Izin mengonfirmasi terkait Infaq Bulanan ananda *${student.name}* (Kelas ${student.class_name}) bulan *${monthLabel}* sebesar *${amountLabel}*. Saat ini pada pencatatan kami statusnya belum terkonfirmasi.

Barangkali ${parentSalutation} sudah melakukan transfer namun belum sempat mengirimkan bukti atau lupa mencantumkan nama ananda di berita transfer, mohon berkenan menginformasikan kepada kami agar dapat kami cocokkan dengan mutasi rekening sekolah.

Jazākumullāhu khairan katsīran.
Wassalāmu'alaikum Warahmatullāhi Wabarakātuh.`;
  }

  // Default: pengingat_halus
  return `${WA_GREETING_PREFIX}

Semoga ${parentSalutation} beserta keluarga senantiasa diberikan kesehatan, kelancaran rezeki, dan keberkahan oleh Allah Subhānahu wa Ta'ālā.

Izin menyampaikan pengingat rutin dengan penuh hormat terkait Infaq Bulanan ananda *${student.name}* (Kelas ${student.class_name}) untuk bulan *${monthLabel}* sebesar *${amountLabel}*.

Apabila sudah ditunaikan, mohon berkenan mengirimkan bukti transfer agar segera kami catat. Dan apabila saat ini sedang ada uzur atau kendala, jangan sungkan untuk menghubungi kami agar dapat kami bantu catat penyesuaiannya.

Jazākumullāhu khairan katsīran.
Wassalāmu'alaikum Warahmatullāhi Wabarakātuh.`;
}

export function buildReceiptMessage(
  student: Student,
  payment: InfaqPayment,
  isFullyPaid: boolean,
  remaining: number
): string {
  const monthLabel = formatMonthLabel(payment.billing_month);
  const paidLabel = formatRupiah(payment.amount_paid);
  const dateLabel = formatDateId(payment.payment_date);
  const statusText = isFullyPaid
    ? 'LUNAS'
    : `Cicilan / Sebagian (Sisa ${formatRupiah(remaining)})`;
  const parentSalutation = formatParentSalutation(student.parent_name);

  return `${WA_GREETING_PREFIX}

Alhamdulillāh, telah kami terima amanah Infaq Bulanan SDIT Qurratu A'yun dengan rincian berikut:

• Nama Siswa : *${student.name}*
• Kelas : ${student.class_name}
• Bulan Infaq : *${monthLabel}*
• Nominal Diterima : *${paidLabel}*
• Metode : ${payment.payment_method}
• Tanggal : ${dateLabel}
• No. Kuitansi : ${payment.receipt_no}
• Status : *${statusText}*

Jazākumullāhu khairan katsīran kepada ${parentSalutation}. Semoga menjadi amal jariyah, membawa keberkahan bagi keluarga, serta menjadikan ananda anak yang sholeh/sholehah dan qurrata a'yun. Āmīn.

Wassalāmu'alaikum Warahmatullāhi Wabarakātuh.`;
}

export function createWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeWaNumber(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
