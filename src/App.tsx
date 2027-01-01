import { useCallback, useEffect, useMemo, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import {
  InfaqPayment,
  PaymentStatus,
  ReminderLog,
  ReminderTemplateType,
  Student,
  StudentMonthSummary,
} from './types';
import {
  formatDateId,
  formatMonthLabel,
  formatRupiah,
  getCurrentBillingMonth,
} from './lib/format';
import {
  getSupabaseClient,
  infaqService,
  isSupabaseConfigured,
} from './lib/supabase';
import { exportReportExcel, exportReportPdf } from './lib/reports';
import { DashboardTab } from './components/DashboardTab';
import { PaymentModal } from './components/PaymentModal';
import { ReceiptModal } from './components/ReceiptModal';
import { ReminderModal } from './components/ReminderModal';
import { StudentModal } from './components/StudentModal';
import { SettingsModal } from './components/SettingsModal';
import { ImportExcelModal } from './components/ImportExcelModal';
import { SchoolLogo } from './components/SchoolLogo';
import { AuthScreen } from './components/AuthScreen';
import { ResetPasswordModal } from './components/ResetPasswordModal';
import { PamphletModal } from './components/PamphletModal';

type TabKey = 'beranda' | 'kontrol' | 'siswa' | 'riwayat';
type StatusFilter = 'all' | PaymentStatus;

function shiftMonth(billingMonth: string, delta: number): string {
  const [y, m] = billingMonth.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('beranda');
  const [billingMonth, setBillingMonth] = useState<string>(getCurrentBillingMonth());
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<InfaqPayment[]>([]);
  const [reminders, setReminders] = useState<ReminderLog[]>([]);
  const [dataSource, setDataSource] = useState<'supabase' | 'local'>('local');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [classFilter, setClassFilter] = useState<string>('ALL');

  // Modals
  const [payingSummary, setPayingSummary] = useState<StudentMonthSummary | null>(null);
  const [editingPayment, setEditingPayment] = useState<{
    student: Student;
    payment: InfaqPayment;
  } | null>(null);
  const [remindingSummary, setRemindingSummary] = useState<StudentMonthSummary | null>(null);
  const [receiptData, setReceiptData] = useState<{
    student: Student;
    payment: InfaqPayment;
    totalPaid: number;
  } | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null | undefined>(undefined);
  const [showImportExcel, setShowImportExcel] = useState(false);
  const [showPamphlet, setShowPamphlet] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Auth state
  const [authChecked, setAuthChecked] = useState(false);
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [showPasswordRecovery, setShowPasswordRecovery] = useState(false);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setAuthChecked(true);
      return;
    }

    client.auth.getSession().then(({ data }) => {
      setAuthSession(data.session);
      setAuthChecked(true);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      setAuthSession(session);
      if (event === 'PASSWORD_RECOVERY') {
        setShowPasswordRecovery(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await infaqService.fetchAll();
      setStudents(res.students);
      setPayments(res.payments);
      setReminders(res.reminders);
      setDataSource(res.source);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const classList = useMemo(() => {
    const set = new Set(students.map((s) => s.class_name).filter(Boolean));
    return ['ALL', ...Array.from(set).sort()];
  }, [students]);

  const monthPayments = useMemo(
    () => payments.filter((p) => p.billing_month === billingMonth),
    [payments, billingMonth]
  );

  const summaries: StudentMonthSummary[] = useMemo(() => {
    return students
      .filter((s) => s.is_active)
      .map((student) => {
        const studentPayments = monthPayments.filter((p) => p.student_id === student.id);
        const totalPaid = studentPayments.reduce((sum, p) => sum + p.amount_paid, 0);
        const remaining = Math.max(0, student.monthly_infaq - totalPaid);
        let status: PaymentStatus = 'belum';
        if (totalPaid >= student.monthly_infaq && student.monthly_infaq > 0) {
          status = 'lunas';
        } else if (totalPaid > 0) {
          status = 'cicilan';
        }
        const lastReminder = reminders.find(
          (r) => r.student_id === student.id && r.billing_month === billingMonth
        );

        return {
          student,
          payments: studentPayments,
          totalPaid,
          remaining,
          status,
          lastReminder,
        };
      });
  }, [students, monthPayments, reminders, billingMonth]);

  const stats = useMemo(() => {
    const targetTotal = summaries.reduce((sum, s) => sum + s.student.monthly_infaq, 0);
    const collectedTotal = summaries.reduce((sum, s) => sum + s.totalPaid, 0);
    const lunasCount = summaries.filter((s) => s.status === 'lunas').length;
    const cicilanCount = summaries.filter((s) => s.status === 'cicilan').length;
    const belumCount = summaries.filter((s) => s.status === 'belum').length;
    const pct = targetTotal > 0 ? Math.min(100, Math.round((collectedTotal / targetTotal) * 100)) : 0;
    return { targetTotal, collectedTotal, lunasCount, cicilanCount, belumCount, pct };
  }, [summaries]);

  const filteredSummaries = useMemo(() => {
    return summaries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (classFilter !== 'ALL' && item.student.class_name !== classFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          item.student.name.toLowerCase().includes(q) ||
          item.student.class_name.toLowerCase().includes(q) ||
          item.student.parent_name.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [summaries, statusFilter, classFilter, searchQuery]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (classFilter !== 'ALL' && s.class_name !== classFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.class_name.toLowerCase().includes(q) ||
          s.parent_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, classFilter, searchQuery]);

  const handleSavePayment = async (paymentInput: Omit<InfaqPayment, 'id'>) => {
    const saved = await infaqService.addPayment(paymentInput);
    const updatedPayments = [saved, ...payments];
    setPayments(updatedPayments);

    const targetStudent = students.find((s) => s.id === saved.student_id);
    setPayingSummary(null);

    if (targetStudent) {
      const totalPaidForMonth = updatedPayments
        .filter((p) => p.student_id === targetStudent.id && p.billing_month === saved.billing_month)
        .reduce((sum, p) => sum + p.amount_paid, 0);
      setReceiptData({
        student: targetStudent,
        payment: saved,
        totalPaid: totalPaidForMonth,
      });
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    if (!confirm('Batalkan / hapus catatan pembayaran ini?')) return;
    await infaqService.deletePayment(paymentId);
    setPayments((prev) => prev.filter((p) => p.id !== paymentId));
  };

  const handleUpdatePayment = async (paymentInput: Omit<InfaqPayment, 'id'>) => {
    if (!editingPayment) return;
    const updated = await infaqService.updatePayment(editingPayment.payment.id, {
      amount_paid: paymentInput.amount_paid,
      payment_method: paymentInput.payment_method,
      payment_date: paymentInput.payment_date,
      notes: paymentInput.notes,
    });
    setPayments((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setEditingPayment(null);
  };

  const handleLogReminder = async (
    studentId: string,
    templateType: ReminderTemplateType
  ) => {
    const log = await infaqService.logReminder({
      student_id: studentId,
      billing_month: billingMonth,
      template_type: templateType,
    });
    setReminders((prev) => [log, ...prev]);
  };

  const handleSaveStudent = async (studentData: Omit<Student, 'id'> & { id?: string }) => {
    const saved = await infaqService.upsertStudent(studentData);
    setStudents((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      if (exists) return prev.map((s) => (s.id === saved.id ? saved : s));
      return [...prev, saved];
    });
  };

  const handleDeleteStudent = async (id: string) => {
    await infaqService.deleteStudent(id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
    setPayments((prev) => prev.filter((p) => p.student_id !== id));
  };

  const handleBulkImport = async (
    importedStudents: Omit<Student, 'id'>[],
    onProgress?: (done: number, total: number) => void
  ) => {
    const inserted = await infaqService.upsertStudentsBulk(importedStudents, onProgress);
    setStudents((prev) => [...prev, ...inserted]);
  };

  const activeFilterLabel = useMemo(() => {
    const statusText =
      statusFilter === 'all'
        ? 'Semua Status'
        : statusFilter === 'lunas'
        ? 'Lunas'
        : statusFilter === 'cicilan'
        ? 'Cicilan'
        : 'Belum Lunas';
    const classText = classFilter === 'ALL' ? 'Semua Kelas' : `Kelas ${classFilter}`;
    return `${statusText} • ${classText}`;
  }, [statusFilter, classFilter]);

  const handleDownloadFilteredPdf = async () => {
    await exportReportPdf(filteredSummaries, billingMonth, activeFilterLabel);
  };

  const handleDownloadFilteredExcel = () => {
    exportReportExcel(filteredSummaries, billingMonth, activeFilterLabel);
  };

  const handleDownloadAllPdf = async () => {
    await exportReportPdf(summaries, billingMonth, 'Semua Status • Semua Kelas');
  };

  const handleDownloadAllExcel = () => {
    exportReportExcel(summaries, billingMonth, 'Semua Status • Semua Kelas');
  };

  const handleLogout = async () => {
    if (!confirm('Keluar dari akun Admin?')) return;
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
      setAuthSession(null);
    }
  };

  const supabaseEnabled = isSupabaseConfigured();

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-xs text-slate-500">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (supabaseEnabled && !authSession) {
    return <AuthScreen onSuccess={loadData} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 max-w-lg mx-auto shadow-xl shadow-slate-200/60 bg-white sm:my-0">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-emerald-700 to-teal-700 text-white px-4 pt-4 pb-3.5 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SchoolLogo className="w-10 h-10 shrink-0" />
            <div>
              <p className="text-[11px] text-emerald-100 font-medium tracking-wide uppercase">
                Bendahara Infaq
              </p>
              <h1 className="text-lg font-extrabold tracking-tight leading-tight">
                SDIT Qurratu A&apos;yun
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(true)}
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition ${
                dataSource === 'supabase'
                  ? 'bg-emerald-500/30 text-white border border-emerald-300/40'
                  : 'bg-amber-400/20 text-amber-100 border border-amber-300/40'
              }`}
              title="Pengaturan Supabase"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{dataSource === 'supabase' ? 'Supabase' : 'Demo Lokal'}</span>
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
              aria-label="Pengaturan"
            >
              <Settings className="w-4 h-4" />
            </button>
            {supabaseEnabled && authSession && (
              <button
                onClick={handleLogout}
                className="p-2 rounded-full bg-white/10 hover:bg-rose-500/80 transition"
                aria-label="Keluar"
                title={`Keluar (${authSession.user.email})`}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Pemilih Bulan */}
        <div className="mt-3 flex items-center justify-between bg-white/12 backdrop-blur-xs rounded-2xl px-2 py-1.5">
          <button
            onClick={() => setBillingMonth((m) => shiftMonth(m, -1))}
            className="p-1.5 rounded-xl hover:bg-white/15 active:scale-95 transition"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold tracking-wide">
            {formatMonthLabel(billingMonth)}
          </span>
          <button
            onClick={() => setBillingMonth((m) => shiftMonth(m, 1))}
            className="p-1.5 rounded-xl hover:bg-white/15 active:scale-95 transition"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4 space-y-4 bg-slate-50 min-h-[calc(100vh-140px)]">
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Terjadi Kendala Koneksi</p>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        {activeTab === 'beranda' && (
          <DashboardTab
            billingMonth={billingMonth}
            students={students}
            payments={payments}
            summaries={summaries}
            onGoToBelumLunas={() => {
              setStatusFilter('belum');
              setActiveTab('kontrol');
            }}
            onGoToKontrol={() => setActiveTab('kontrol')}
            onOpenImportExcel={() => {
              setActiveTab('siswa');
              setShowImportExcel(true);
            }}
            onDownloadPdf={handleDownloadAllPdf}
            onDownloadExcel={handleDownloadAllExcel}
            onOpenPamphlet={() => setShowPamphlet(true)}
          />
        )}

        {activeTab === 'kontrol' && (
          <>
            {/* Ringkasan Keuangan Bulan Ini */}
            <section className="bg-white rounded-3xl p-4 border border-slate-200/70 shadow-xs space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500 font-medium">Infaq Terkumpul</p>
                  <p className="text-2xl font-extrabold text-emerald-700 tracking-tight">
                    {formatRupiah(stats.collectedTotal)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    dari target {formatRupiah(stats.targetTotal)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-xs">
                    {stats.pct}%
                  </span>
                </div>
              </div>

              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  onClick={() => setStatusFilter('lunas')}
                  className="bg-emerald-50/70 rounded-2xl p-2.5 text-center border border-emerald-100 hover:bg-emerald-100/60 transition"
                >
                  <p className="text-lg font-extrabold text-emerald-700">{stats.lunasCount}</p>
                  <p className="text-[11px] font-medium text-emerald-800">Lunas</p>
                </button>
                <button
                  onClick={() => setStatusFilter('cicilan')}
                  className="bg-amber-50/70 rounded-2xl p-2.5 text-center border border-amber-100 hover:bg-amber-100/60 transition"
                >
                  <p className="text-lg font-extrabold text-amber-700">{stats.cicilanCount}</p>
                  <p className="text-[11px] font-medium text-amber-800">Cicilan</p>
                </button>
                <button
                  onClick={() => setStatusFilter('belum')}
                  className="bg-rose-50/70 rounded-2xl p-2.5 text-center border border-rose-100 hover:bg-rose-100/60 transition"
                >
                  <p className="text-lg font-extrabold text-rose-700">{stats.belumCount}</p>
                  <p className="text-[11px] font-medium text-rose-800">Belum</p>
                </button>
              </div>
            </section>

            {/* Pencarian & Filter */}
            <section className="space-y-2.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama siswa atau wali..."
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-xs"
                  />
                </div>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
                >
                  {classList.map((c) => (
                    <option key={c} value={c}>
                      {c === 'ALL' ? 'Semua Kelas' : `Kelas ${c}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    ['all', 'Semua'],
                    ['belum', 'Belum Bayar'],
                    ['cicilan', 'Cicilan'],
                    ['lunas', 'Lunas'],
                  ] as [StatusFilter, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setStatusFilter(key)}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                      statusFilter === key
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Download Laporan Sesuai Filter */}
              <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500 font-medium">Unduh Laporan Sesuai Filter:</p>
                  <p className="text-[11px] font-bold text-slate-800 truncate">
                    {activeFilterLabel} ({filteredSummaries.length} siswa)
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={handleDownloadFilteredPdf}
                    disabled={filteredSummaries.length === 0}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
                    title="Unduh PDF sesuai filter"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    onClick={handleDownloadFilteredExcel}
                    disabled={filteredSummaries.length === 0}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
                    title="Unduh Excel sesuai filter"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Daftar Siswa */}
            <section className="space-y-2.5">
              {loading ? (
                <div className="text-center py-10 text-xs text-slate-500">Memuat data...</div>
              ) : filteredSummaries.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-3xl border border-slate-200/70 text-xs text-slate-500">
                  Tidak ada data siswa yang cocok dengan filter.
                </div>
              ) : (
                filteredSummaries.map((item) => {
                  const { student, totalPaid, remaining, status, lastReminder } = item;
                  const latestPayment = item.payments[0];

                  return (
                    <div
                      key={student.id}
                      className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-slate-900 text-sm">{student.name}</h3>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                              {student.class_name}
                            </span>
                            {student.infaq_category !== 'Reguler' && (
                              <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10px] font-semibold">
                                {student.infaq_category}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {student.parent_name} • Tarif: {formatRupiah(student.monthly_infaq)}
                          </p>
                        </div>

                        {status === 'lunas' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Lunas
                          </span>
                        )}
                        {status === 'cicilan' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold shrink-0">
                            <Clock className="w-3.5 h-3.5" />
                            Sisa {formatRupiah(remaining)}
                          </span>
                        )}
                        {status === 'belum' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold shrink-0">
                            Belum
                          </span>
                        )}
                      </div>

                      {lastReminder && status !== 'lunas' && (
                        <p className="text-[10px] text-slate-400">
                          Terakhir diingatkan: {formatDateId(lastReminder.sent_at)}
                        </p>
                      )}

                      <div className="flex gap-2">
                        {status !== 'lunas' && (
                          <button
                            onClick={() => setRemindingSummary(item)}
                            className="flex-1 py-2 px-3 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Pengingat WA</span>
                          </button>
                        )}

                        {status !== 'lunas' ? (
                          <button
                            onClick={() => setPayingSummary(item)}
                            className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition active:scale-[0.98]"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Catat Bayar</span>
                          </button>
                        ) : (
                          latestPayment && (
                            <button
                              onClick={() =>
                                setReceiptData({
                                  student,
                                  payment: latestPayment,
                                  totalPaid,
                                })
                              }
                              className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Lihat &amp; Kirim Kuitansi WA</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </>
        )}

        {activeTab === 'siswa' && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-900 text-base">Daftar Siswa &amp; Tarif Infaq</h2>
                <p className="text-xs text-slate-500">
                  Nominal infaq diatur khusus per siswa ({students.length} siswa)
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowImportExcel(true)}
                  className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Impor Excel</span>
                </button>
                <button
                  onClick={() => setEditingStudent(null)}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari siswa..."
                className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 outline-none text-xs"
              />
            </div>

            <div className="space-y-2.5">
              {filteredStudents.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setEditingStudent(s)}
                  className="w-full text-left bg-white rounded-2xl p-3.5 border border-slate-200/80 hover:border-emerald-300 transition flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 text-sm">{s.name}</span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {s.class_name}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {s.parent_name} • {s.parent_wa}
                    </p>
                    {s.notes && (
                      <p className="text-[10px] text-slate-400 mt-0.5 italic">{s.notes}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-emerald-700 text-sm">
                      {formatRupiah(s.monthly_infaq)}
                    </p>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                      {s.infaq_category}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'riwayat' && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-900 text-base">
                  Riwayat {formatMonthLabel(billingMonth)}
                </h2>
                <p className="text-xs text-slate-500">
                  {monthPayments.length} transaksi tercatat
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleDownloadAllPdf}
                  className="px-2.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  onClick={handleDownloadAllExcel}
                  className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
              </div>
            </div>

            {monthPayments.length === 0 ? (
              <div className="text-center py-10 bg-white rounded-3xl border border-slate-200/70 text-xs text-slate-500">
                Belum ada pembayaran tercatat di bulan {formatMonthLabel(billingMonth)}.
              </div>
            ) : (
              <div className="space-y-2.5">
                {monthPayments.map((p) => {
                  const st = students.find((s) => s.id === p.student_id);
                  if (!st) return null;
                  const totalForStudent = monthPayments
                    .filter((mp) => mp.student_id === st.id)
                    .reduce((sum, mp) => sum + mp.amount_paid, 0);

                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-2xl p-3.5 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-bold text-slate-900 text-sm">
                            {st.name}{' '}
                            <span className="text-xs font-medium text-slate-500">
                              ({st.class_name})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateId(p.payment_date)} • {p.payment_method} • {p.receipt_no}
                          </p>
                        </div>
                        <p className="font-extrabold text-emerald-700 text-sm">
                          {formatRupiah(p.amount_paid)}
                        </p>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                        <button
                          onClick={() => setEditingPayment({ student: st, payment: p })}
                          className="px-2.5 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeletePayment(p.id)}
                          className="px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                        <button
                          onClick={() =>
                            setReceiptData({
                              student: st,
                              payment: p,
                              totalPaid: totalForStudent,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Kuitansi WA</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Bottom Navigation Bar (Thumb-friendly) */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2 flex items-center justify-around z-30">
        <button
          onClick={() => setActiveTab('beranda')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
            activeTab === 'beranda' ? 'text-emerald-700 font-bold' : 'text-slate-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px]">Beranda</span>
        </button>

        <button
          onClick={() => setActiveTab('kontrol')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
            activeTab === 'kontrol' ? 'text-emerald-700 font-bold' : 'text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[11px]">Kontrol</span>
        </button>

        <button
          onClick={() => setActiveTab('siswa')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
            activeTab === 'siswa' ? 'text-emerald-700 font-bold' : 'text-slate-400'
          }`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[11px]">Siswa</span>
        </button>

        <button
          onClick={() => setActiveTab('riwayat')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
            activeTab === 'riwayat' ? 'text-emerald-700 font-bold' : 'text-slate-400'
          }`}
        >
          <History className="w-5 h-5" />
          <span className="text-[11px]">Riwayat</span>
        </button>
      </nav>

      {/* Modals */}
      {payingSummary && (
        <PaymentModal
          student={payingSummary.student}
          billingMonth={billingMonth}
          alreadyPaid={payingSummary.totalPaid}
          onClose={() => setPayingSummary(null)}
          onSave={handleSavePayment}
        />
      )}

      {editingPayment && (
        <PaymentModal
          student={editingPayment.student}
          billingMonth={editingPayment.payment.billing_month}
          alreadyPaid={0}
          editingPayment={editingPayment.payment}
          onClose={() => setEditingPayment(null)}
          onSave={handleUpdatePayment}
        />
      )}

      {remindingSummary && (
        <ReminderModal
          student={remindingSummary.student}
          billingMonth={billingMonth}
          remainingAmount={remindingSummary.remaining}
          onClose={() => setRemindingSummary(null)}
          onSent={(type) => handleLogReminder(remindingSummary.student.id, type)}
        />
      )}

      {receiptData && (
        <ReceiptModal
          student={receiptData.student}
          payment={receiptData.payment}
          totalPaidForMonth={receiptData.totalPaid}
          onClose={() => setReceiptData(null)}
        />
      )}

      {editingStudent !== undefined && (
        <StudentModal
          student={editingStudent}
          onClose={() => setEditingStudent(undefined)}
          onSave={handleSaveStudent}
          onDelete={handleDeleteStudent}
        />
      )}

      {showImportExcel && (
        <ImportExcelModal
          onClose={() => setShowImportExcel(false)}
          onImport={handleBulkImport}
        />
      )}

      {showPamphlet && (
        <PamphletModal
          billingMonth={billingMonth}
          onClose={() => setShowPamphlet(false)}
        />
      )}

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} onRefresh={loadData} />
      )}

      {showPasswordRecovery && (
        <ResetPasswordModal onDone={() => setShowPasswordRecovery(false)} />
      )}
    </div>
  );
}

export default App;
