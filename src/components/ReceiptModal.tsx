import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { CheckCircle2, Download, MessageCircle, Share2, X } from 'lucide-react';
import { InfaqPayment, Student } from '../types';
import { formatDateId, formatMonthLabel, formatRupiah } from '../lib/format';
import { buildReceiptMessage, createWhatsAppUrl } from '../lib/whatsapp';
import { SchoolLogo } from './SchoolLogo';

interface ReceiptModalProps {
  student: Student;
  payment: InfaqPayment;
  totalPaidForMonth: number;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  student,
  payment,
  totalPaidForMonth,
  onClose,
}) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const remaining = Math.max(0, student.monthly_infaq - totalPaidForMonth);
  const isFullyPaid = remaining === 0;
  const waMessage = buildReceiptMessage(student, payment, isFullyPaid, remaining);
  const waUrl = createWhatsAppUrl(student.parent_wa, waMessage);

  const handleDownloadPng = async () => {
    if (!receiptRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(receiptRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `Kuitansi-${student.name.replace(/\s+/g, '-')}-${payment.billing_month}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Gagal membuat gambar kuitansi:', err);
      alert('Gagal mengunduh gambar kuitansi. Silakan coba lagi.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShareNative = async () => {
    if (!receiptRef.current || !navigator.share) {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const dataUrl = await toPng(receiptRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File(
        [blob],
        `Kuitansi-${student.name.replace(/\s+/g, '-')}-${payment.billing_month}.png`,
        { type: 'image/png' }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Bukti Infaq ${student.name}`,
          text: waMessage,
          files: [file],
        });
      } else {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold">
            <CheckCircle2 className="w-5 h-5" />
            <span>Bukti Pembayaran Siap Kirim</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Kartu Kuitansi yang akan di-capture ke PNG */}
          <div
            ref={receiptRef}
            className="bg-white border-2 border-emerald-600/20 rounded-2xl overflow-hidden shadow-sm"
          >
            <div className="bg-gradient-to-r from-emerald-700 to-teal-600 text-white px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <SchoolLogo className="w-11 h-11 shrink-0" />
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-emerald-100 font-medium">
                      Bukti Pembayaran Infaq
                    </p>
                    <h3 className="text-lg font-bold tracking-tight">
                      SDIT Qurratu A&apos;yun
                    </h3>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/20 backdrop-blur-xs">
                    {isFullyPaid ? 'LUNAS' : 'CICILAN'}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-3 text-sm">
              <div className="flex justify-between items-center pb-2.5 border-b border-dashed border-slate-200">
                <span className="text-slate-500 text-xs">No. Kuitansi</span>
                <span className="font-mono font-semibold text-slate-800 text-xs">
                  {payment.receipt_no}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-y-2.5 text-xs">
                <span className="text-slate-500">Nama Ananda</span>
                <span className="font-semibold text-slate-900 text-right">{student.name}</span>

                <span className="text-slate-500">Kelas</span>
                <span className="font-medium text-slate-800 text-right">{student.class_name}</span>

                <span className="text-slate-500">Bulan Infaq</span>
                <span className="font-semibold text-emerald-700 text-right">
                  {formatMonthLabel(payment.billing_month)}
                </span>

                <span className="text-slate-500">Tanggal Bayar</span>
                <span className="font-medium text-slate-800 text-right">
                  {formatDateId(payment.payment_date)}
                </span>

                <span className="text-slate-500">Metode</span>
                <span className="font-medium text-slate-800 text-right">
                  {payment.payment_method}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200 bg-emerald-50/70 -mx-2 px-3 py-2.5 rounded-xl flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-900">Nominal Diterima</span>
                <span className="text-lg font-extrabold text-emerald-700">
                  {formatRupiah(payment.amount_paid)}
                </span>
              </div>

              {!isFullyPaid && (
                <div className="text-[11px] text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg text-center font-medium">
                  Sisa infaq bulan ini: {formatRupiah(remaining)}
                </div>
              )}

              <p className="text-[11px] text-center text-slate-500 pt-2 italic">
                Jazākumullāhu khairan katsīran. Semoga menjadi amal jariyah yang penuh keberkahan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleDownloadPng}
              disabled={downloading}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-sm transition active:scale-[0.98]"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Menyimpan...' : 'Simpan PNG'}</span>
            </button>

            <button
              onClick={handleShareNative}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-sm transition active:scale-[0.98]"
            >
              <Share2 className="w-4 h-4" />
              <span>Bagikan HP</span>
            </button>
          </div>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition active:scale-[0.98]"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Kirim Ucapan &amp; Rincian ke WA Wali</span>
          </a>
        </div>
      </div>
    </div>
  );
};
