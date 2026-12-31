import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { Student } from '../types';
import { formatRupiah, normalizeWaNumber } from '../lib/format';

interface ImportExcelModalProps {
  onClose: () => void;
  onImport: (
    students: Omit<Student, 'id'>[],
    onProgress?: (done: number, total: number) => void
  ) => Promise<void>;
}

interface ParsedResult {
  valid: Omit<Student, 'id'>[];
  skipped: { row: number; reason: string }[];
}

function getField(row: Record<string, unknown>, candidates: string[]): string {
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const foundKey = keys.find(
      (k) => k.trim().toLowerCase() === cand.toLowerCase()
    );
    if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null) {
      return String(row[foundKey]).trim();
    }
  }
  // Partial match fallback
  for (const cand of candidates) {
    const foundKey = keys.find((k) =>
      k.trim().toLowerCase().includes(cand.toLowerCase())
    );
    if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null) {
      return String(row[foundKey]).trim();
    }
  }
  return '';
}

function parseAmount(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export const ImportExcelModal: React.FC<ImportExcelModalProps> = ({
  onClose,
  onImport,
}) => {
  const [fileName, setFileName] = useState<string>('');
  const [parsed, setParsed] = useState<ParsedResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDownloadTemplate = () => {
    const sampleRows = [
      {
        'Nama Siswa': 'Ahmad Fauzan',
        Kelas: '1A',
        NIS: 'QA-2026-001',
        'Wali Murid': 'Ayah/Bunda Ahmad',
        'No WA': '081234567890',
        'Nominal Infaq': 350000,
        Kategori: 'Reguler',
        Catatan: 'Tarif standar',
      },
      {
        'Nama Siswa': 'Aisyah Humaira',
        Kelas: '1A',
        NIS: 'QA-2026-002',
        'Wali Murid': 'Bunda Aisyah',
        'No WA': '081298765432',
        'Nominal Infaq': 250000,
        Kategori: 'Subsidi Silang',
        Catatan: 'Keringanan awal tahun',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    ws['!cols'] = [
      { wch: 24 },
      { wch: 10 },
      { wch: 15 },
      { wch: 22 },
      { wch: 16 },
      { wch: 15 },
      { wch: 16 },
      { wch: 25 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
    XLSX.writeFile(wb, 'Template-Data-Siswa-SDIT-Qurratu-Ayun.xlsx');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setErrorMsg('File Excel tidak memiliki sheet yang bisa dibaca.');
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: '',
      });

      const valid: Omit<Student, 'id'>[] = [];
      const skipped: { row: number; reason: string }[] = [];

      rows.forEach((row, index) => {
        const rowNum = index + 2; // Header is row 1
        const name = getField(row, ['nama siswa', 'nama lengkap', 'nama']);
        const className = getField(row, ['kelas', 'rombel']) || '1A';
        const nis = getField(row, ['nis', 'nisn', 'id siswa']);
        const parentName =
          getField(row, ['wali murid', 'nama wali', 'orang tua', 'wali']) ||
          `Ayah/Bunda ${name}`;
        const rawWa = getField(row, ['no wa', 'whatsapp', 'wa', 'no hp', 'telepon', 'hp']);
        const parentWa = normalizeWaNumber(rawWa);
        const rawInfaq = getField(row, [
          'nominal infaq',
          'infaq',
          'nominal',
          'tarif',
          'spp',
        ]);
        const monthlyInfaq = parseAmount(rawInfaq);
        const category = getField(row, ['kategori', 'jenis']) || 'Reguler';
        const notes = getField(row, ['catatan', 'keterangan']);

        if (!name) {
          skipped.push({ row: rowNum, reason: 'Nama siswa kosong' });
          return;
        }
        if (!parentWa) {
          skipped.push({ row: rowNum, reason: `No WA kosong (${name})` });
          return;
        }

        valid.push({
          name,
          nis,
          class_name: className,
          parent_name: parentName,
          parent_wa: parentWa,
          monthly_infaq: monthlyInfaq,
          infaq_category: category,
          notes,
          is_active: true,
        });
      });

      setParsed({ valid, skipped });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal membaca file: ${err.message}`
          : 'Format file tidak dikenali.'
      );
      setParsed(null);
    }
  };

  const handleConfirmImport = async () => {
    if (!parsed || parsed.valid.length === 0) return;
    setImporting(true);
    setErrorMsg(null);
    try {
      await onImport(parsed.valid, (done, total) => {
        setProgress({ done, total });
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengimpor data siswa.'
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-bold text-slate-900 text-base">Impor Data Siswa (Excel)</h3>
              <p className="text-[11px] text-slate-500">Cocok untuk input massal 500+ siswa</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-3.5 space-y-2.5">
            <p className="text-xs text-emerald-900 leading-relaxed">
              Siapkan file <b>.xlsx / .xls / .csv</b> dengan kolom:{' '}
              <span className="font-semibold">
                Nama Siswa, Kelas, Wali Murid, No WA, Nominal Infaq
              </span>
              .
            </p>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="w-full py-2 px-3 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Template Excel (.xlsx)</span>
            </button>
          </div>

          <label className="block border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-5 text-center cursor-pointer transition bg-slate-50/60">
            <Upload className="w-7 h-7 text-emerald-600 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-800">
              {fileName ? fileName : 'Ketuk untuk pilih file Excel / CSV'}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Format didukung: .xlsx, .xls, .csv
            </p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {errorMsg}
            </div>
          )}

          {parsed && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-extrabold text-emerald-800 text-base">
                      {parsed.valid.length}
                    </p>
                    <p className="text-[11px] text-emerald-700">Siap Diimpor</p>
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <p className="font-extrabold text-amber-800 text-base">
                      {parsed.skipped.length}
                    </p>
                    <p className="text-[11px] text-amber-700">Dilewati</p>
                  </div>
                </div>
              </div>

              {parsed.valid.length > 0 && (
                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-700">
                    Pratinjau 3 Data Pertama:
                  </p>
                  {parsed.valid.slice(0, 3).map((s, i) => (
                    <div
                      key={i}
                      className="text-[11px] flex items-center justify-between py-1 border-b border-slate-200/60 last:border-0"
                    >
                      <span className="font-medium text-slate-800">
                        {s.name} ({s.class_name})
                      </span>
                      <span className="font-bold text-emerald-700">
                        {formatRupiah(s.monthly_infaq)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {parsed.skipped.length > 0 && (
                <div className="bg-amber-50/70 rounded-xl p-2.5 text-[11px] text-amber-900 max-h-24 overflow-y-auto">
                  <p className="font-bold mb-1">Baris dilewati:</p>
                  {parsed.skipped.slice(0, 5).map((sk, idx) => (
                    <p key={idx}>
                      • Baris {sk.row}: {sk.reason}
                    </p>
                  ))}
                  {parsed.skipped.length > 5 && (
                    <p>...dan {parsed.skipped.length - 5} baris lainnya.</p>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!parsed || parsed.valid.length === 0 || importing}
            onClick={handleConfirmImport}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition active:scale-[0.98]"
          >
            {importing
              ? progress
                ? `Mengimpor ${progress.done} / ${progress.total} siswa...`
                : 'Mengimpor...'
              : parsed && parsed.valid.length > 0
              ? `Impor ${parsed.valid.length} Siswa Sekarang`
              : 'Pilih File Excel Terlebih Dahulu'}
          </button>
        </div>
      </div>
    </div>
  );
};
