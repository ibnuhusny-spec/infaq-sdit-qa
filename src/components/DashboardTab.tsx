import React, { useMemo } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  TrendingUp,
  Upload,
  Wallet,
} from 'lucide-react';
import { InfaqPayment, Student, StudentMonthSummary } from '../types';
import { formatMonthLabel, formatRupiah, getTodayIso } from '../lib/format';

interface DashboardTabProps {
  billingMonth: string;
  students: Student[];
  payments: InfaqPayment[];
  summaries: StudentMonthSummary[];
  onGoToBelumLunas: () => void;
  onGoToKontrol: () => void;
  onOpenImportExcel: () => void;
  onDownloadPdf: () => void;
  onDownloadExcel: () => void;
  onOpenPamphlet: () => void;
}

function getPreviousMonths(baseMonth: string, count: number): string[] {
  const [y, m] = baseMonth.split('-').map(Number);
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    result.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return result;
}

function getShortMonthName(billingMonth: string): string {
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const m = Number(billingMonth.split('-')[1]) - 1;
  return names[m] || billingMonth;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  billingMonth,
  payments,
  summaries,
  onGoToBelumLunas,
  onGoToKontrol,
  onOpenImportExcel,
  onDownloadPdf,
  onDownloadExcel,
  onOpenPamphlet,
}) => {
  const todayIso = getTodayIso();

  const stats = useMemo(() => {
    const targetTotal = summaries.reduce((s, x) => s + x.student.monthly_infaq, 0);
    const collectedMonth = summaries.reduce((s, x) => s + x.totalPaid, 0);
    const remainingTotal = summaries.reduce((s, x) => s + x.remaining, 0);
    const lunasCount = summaries.filter((x) => x.status === 'lunas').length;
    const cicilanCount = summaries.filter((x) => x.status === 'cicilan').length;
    const belumCount = summaries.filter((x) => x.status === 'belum').length;
    const pct = targetTotal > 0 ? Math.min(100, Math.round((collectedMonth / targetTotal) * 100)) : 0;

    // Harian (Hari Ini)
    const dailyTotal = payments
      .filter((p) => p.payment_date === todayIso)
      .reduce((s, p) => s + p.amount_paid, 0);

    // Pekanan (7 hari terakhir)
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 6);
    const weekAgoIso = weekAgo.toISOString().slice(0, 10);
    const weeklyTotal = payments
      .filter((p) => p.payment_date >= weekAgoIso && p.payment_date <= todayIso)
      .reduce((s, p) => s + p.amount_paid, 0);

    return {
      targetTotal,
      collectedMonth,
      remainingTotal,
      lunasCount,
      cicilanCount,
      belumCount,
      pct,
      dailyTotal,
      weeklyTotal,
    };
  }, [summaries, payments, todayIso]);

  // Grafik 6 Bulan Terakhir
  const monthlyChart = useMemo(() => {
    const months = getPreviousMonths(billingMonth, 6);
    const data = months.map((m) => {
      const total = payments
        .filter((p) => p.billing_month === m)
        .reduce((s, p) => s + p.amount_paid, 0);
      return { month: m, label: getShortMonthName(m), total };
    });
    const max = Math.max(...data.map((d) => d.total), 1);
    return { data, max };
  }, [payments, billingMonth]);

  // Progres per Kelas
  const classProgress = useMemo(() => {
    const map = new Map<string, { target: number; paid: number; lunas: number; total: number }>();
    summaries.forEach((s) => {
      const cls = s.student.class_name || 'Lainnya';
      const cur = map.get(cls) || { target: 0, paid: 0, lunas: 0, total: 0 };
      cur.target += s.student.monthly_infaq;
      cur.paid += s.totalPaid;
      cur.total += 1;
      if (s.status === 'lunas') cur.lunas += 1;
      map.set(cls, cur);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([className, val]) => ({
        className,
        ...val,
        pct: val.target > 0 ? Math.min(100, Math.round((val.paid / val.target) * 100)) : 0,
      }));
  }, [summaries]);

  return (
    <div className="space-y-4">
      {/* Kartu Utama Saldo / Infaq Bulan Ini */}
      <section className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-700 text-white rounded-3xl p-5 shadow-lg shadow-emerald-700/20 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-emerald-100 font-medium flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              <span>Saldo Infaq Masuk ({formatMonthLabel(billingMonth)})</span>
            </p>
            <p className="text-3xl font-extrabold tracking-tight mt-1">
              {formatRupiah(stats.collectedMonth)}
            </p>
            <p className="text-[11px] text-emerald-100/90 mt-0.5">
              Target {formatRupiah(stats.targetTotal)} • Sisa {formatRupiah(stats.remainingTotal)}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-xs font-extrabold">
            {stats.pct}%
          </span>
        </div>

        <div className="w-full h-2.5 bg-black/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-300 to-emerald-200 rounded-full transition-all duration-500"
            style={{ width: `${stats.pct}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="bg-white/12 rounded-2xl p-2.5 text-center backdrop-blur-xs">
            <p className="text-base font-extrabold">{stats.lunasCount}</p>
            <p className="text-[10px] text-emerald-100 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Lunas
            </p>
          </div>
          <div className="bg-white/12 rounded-2xl p-2.5 text-center backdrop-blur-xs">
            <p className="text-base font-extrabold">{stats.cicilanCount}</p>
            <p className="text-[10px] text-emerald-100 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3" /> Cicilan
            </p>
          </div>
          <button
            onClick={onGoToBelumLunas}
            className="bg-rose-500/35 hover:bg-rose-500/50 border border-rose-300/30 rounded-2xl p-2.5 text-center transition"
          >
            <p className="text-base font-extrabold">{stats.belumCount}</p>
            <p className="text-[10px] text-rose-100 flex items-center justify-center gap-1">
              <AlertCircle className="w-3 h-3" /> Belum
            </p>
          </button>
        </div>
      </section>

      {/* Informasi Harian, Pekanan, Bulanan */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="bg-gradient-to-br from-sky-50 to-blue-50 border border-sky-200/70 rounded-2xl p-3 space-y-1">
          <div className="flex items-center gap-1 text-sky-700 text-[11px] font-semibold">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Hari Ini</span>
          </div>
          <p className="text-xs sm:text-sm font-extrabold text-sky-950 truncate">
            {formatRupiah(stats.dailyTotal)}
          </p>
        </div>

        <div className="bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-200/70 rounded-2xl p-3 space-y-1">
          <div className="flex items-center gap-1 text-violet-700 text-[11px] font-semibold">
            <CalendarRange className="w-3.5 h-3.5" />
            <span>7 Hari</span>
          </div>
          <p className="text-xs sm:text-sm font-extrabold text-violet-950 truncate">
            {formatRupiah(stats.weeklyTotal)}
          </p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/70 rounded-2xl p-3 space-y-1">
          <div className="flex items-center gap-1 text-emerald-700 text-[11px] font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Bulan Ini</span>
          </div>
          <p className="text-xs sm:text-sm font-extrabold text-emerald-950 truncate">
            {formatRupiah(stats.collectedMonth)}
          </p>
        </div>
      </section>

      {/* Tombol Aksi Cepat & Laporan Yayasan */}
      <section className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Aksi Cepat &amp; Laporan Yayasan
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={onDownloadPdf}
            className="p-3 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98]"
          >
            <FileText className="w-4 h-4" />
            <span>Laporan PDF</span>
          </button>

          <button
            onClick={onDownloadExcel}
            className="p-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Laporan Excel</span>
          </button>

          <button
            onClick={onGoToKontrol}
            className="p-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <Wallet className="w-4 h-4 text-amber-600" />
            <span>Catat / Tagih WA</span>
          </button>

          <button
            onClick={onOpenImportExcel}
            className="p-3 rounded-2xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <Upload className="w-4 h-4 text-sky-600" />
            <span>Impor Excel Siswa</span>
          </button>

          <button
            onClick={onOpenPamphlet}
            className="col-span-2 p-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98]"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Buat Pamflet Imbauan Umum (PNG untuk Grup WA)</span>
          </button>
        </div>
      </section>

      {/* Grafik Pemasukan 6 Bulan Terakhir */}
      <section className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            <span>Grafik Infaq 6 Bulan Terakhir</span>
          </h2>
        </div>

        <div className="flex items-end justify-between gap-2 h-36 pt-4 px-1">
          {monthlyChart.data.map((bar) => {
            const heightPct = Math.max(8, Math.round((bar.total / monthlyChart.max) * 100));
            const isCurrent = bar.month === billingMonth;
            return (
              <div key={bar.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[9px] font-bold text-slate-500 truncate max-w-full">
                  {bar.total > 0 ? `${Math.round(bar.total / 1000)}rb` : '0'}
                </span>
                <div className="w-full max-w-[34px] flex-1 flex items-end bg-slate-100 rounded-xl overflow-hidden">
                  <div
                    className={`w-full rounded-xl transition-all duration-500 ${
                      isCurrent
                        ? 'bg-gradient-to-t from-emerald-600 to-teal-400'
                        : 'bg-gradient-to-t from-sky-500 to-cyan-300'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-bold ${
                    isCurrent ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Grafik Pelunasan per Kelas */}
      {classProgress.length > 0 && (
        <section className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
          <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Progres Pelunasan per Kelas
          </h2>
          <div className="space-y-2.5">
            {classProgress.map((cls) => (
              <div key={cls.className} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">
                    Kelas {cls.className}{' '}
                    <span className="font-normal text-slate-500">
                      ({cls.lunas}/{cls.total} lunas)
                    </span>
                  </span>
                  <span className="font-extrabold text-emerald-700">{cls.pct}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${cls.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
