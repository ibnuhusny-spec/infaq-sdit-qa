import React, { useState } from 'react';
import { Banknote, Calendar, CreditCard, Wallet, X } from 'lucide-react';
import { InfaqPayment, PaymentMethod, Student } from '../types';
import {
  formatMonthLabel,
  formatRupiah,
  generateReceiptNo,
  getTodayIso,
} from '../lib/format';

interface PaymentModalProps {
  student: Student;
  billingMonth: string;
  alreadyPaid: number;
  editingPayment?: InfaqPayment | null;
  onClose: () => void;
  onSave: (payment: Omit<InfaqPayment, 'id'>) => Promise<void>;
}

const METHODS: PaymentMethod[] = ['Transfer', 'Tunai', 'QRIS'];

export const PaymentModal: React.FC<PaymentModalProps> = ({
  student,
  billingMonth,
  alreadyPaid,
  editingPayment,
  onClose,
  onSave,
}) => {
  const remaining = Math.max(0, student.monthly_infaq - alreadyPaid);
  const [amount, setAmount] = useState<string>(
    editingPayment
      ? String(editingPayment.amount_paid)
      : String(remaining || student.monthly_infaq)
  );
  const [method, setMethod] = useState<PaymentMethod>(
    (editingPayment?.payment_method as PaymentMethod) || 'Transfer'
  );
  const [paymentDate, setPaymentDate] = useState<string>(
    editingPayment?.payment_date || getTodayIso()
  );
  const [notes, setNotes] = useState<string>(editingPayment?.notes || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount.replace(/\D/g, ''));
    if (!numericAmount || numericAmount <= 0) {
      alert('Mohon masukkan nominal pembayaran yang valid.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        student_id: student.id,
        billing_month: editingPayment?.billing_month || billingMonth,
        amount_paid: numericAmount,
        expected_amount: student.monthly_infaq,
        payment_date: paymentDate,
        payment_method: method,
        receipt_no: editingPayment?.receipt_no || generateReceiptNo(billingMonth),
        notes: notes.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              {editingPayment ? 'Edit Pembayaran Infaq' : 'Catat Pembayaran Infaq'}
            </h3>
            <p className="text-xs text-slate-500">
              {student.name} ({student.class_name}) • {formatMonthLabel(billingMonth)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between text-xs">
            <div>
              <p className="text-slate-500">Infaq Bulanan ({student.infaq_category})</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">
                {formatRupiah(student.monthly_infaq)}
              </p>
            </div>
            {alreadyPaid > 0 && (
              <div className="text-right">
                <p className="text-slate-500">Sudah Masuk</p>
                <p className="font-bold text-emerald-700 text-sm mt-0.5">
                  {formatRupiah(alreadyPaid)}
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nominal Diterima (Rp)
            </label>
            <div className="relative">
              <Banknote className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none font-bold text-slate-900"
                required
              />
            </div>
            {remaining > 0 && (
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setAmount(String(remaining))}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-medium hover:bg-emerald-100"
                >
                  Lunasi ({formatRupiah(remaining)})
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(String(Math.round(remaining / 2)))}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-medium hover:bg-slate-200"
                >
                  Separuh ({formatRupiah(Math.round(remaining / 2))})
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    method === m
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {m === 'Transfer' && <CreditCard className="w-3.5 h-3.5" />}
                  {m === 'Tunai' && <Wallet className="w-3.5 h-3.5" />}
                  {m === 'QRIS' && <Banknote className="w-3.5 h-3.5" />}
                  <span>{m}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tanggal Bayar
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm text-slate-800"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Transfer BSI a.n. Ayah"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition active:scale-[0.98]"
          >
            {saving
              ? 'Menyimpan...'
              : editingPayment
              ? 'Simpan Perubahan'
              : 'Simpan & Buat Kuitansi'}
          </button>
        </form>
      </div>
    </div>
  );
};
