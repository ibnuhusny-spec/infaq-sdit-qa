import React, { useState } from 'react';
import { Copy, Check, MessageCircle, Sparkles, X } from 'lucide-react';
import { ReminderTemplateType, Student } from '../types';
import {
  buildReminderMessage,
  createWhatsAppUrl,
  REMINDER_TEMPLATE_LABELS,
} from '../lib/whatsapp';
import { formatMonthLabel, formatRupiah } from '../lib/format';

interface ReminderModalProps {
  student: Student;
  billingMonth: string;
  remainingAmount: number;
  onClose: () => void;
  onSent: (templateType: ReminderTemplateType) => Promise<void>;
}

const TEMPLATE_KEYS: ReminderTemplateType[] = [
  'pengingat_halus',
  'awal_bulan',
  'konfirmasi_transfer',
];

export const ReminderModal: React.FC<ReminderModalProps> = ({
  student,
  billingMonth,
  remainingAmount,
  onClose,
  onSent,
}) => {
  const [templateType, setTemplateType] = useState<ReminderTemplateType>('pengingat_halus');
  const [message, setMessage] = useState<string>(() =>
    buildReminderMessage(student, billingMonth, remainingAmount, 'pengingat_halus')
  );
  const [copied, setCopied] = useState(false);

  const handleSelectTemplate = (type: ReminderTemplateType) => {
    setTemplateType(type);
    setMessage(buildReminderMessage(student, billingMonth, remainingAmount, type));
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendWa = async () => {
    await onSent(templateType);
    const url = createWhatsAppUrl(student.parent_wa, message);
    window.open(url, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Kirim Pengingat Ramah</span>
            </h3>
            <p className="text-xs text-slate-500">
              {student.parent_name} • {student.name} ({formatMonthLabel(billingMonth)})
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

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="bg-amber-50 border border-amber-200/70 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-amber-900 font-medium">Sisa Infaq Bulan Ini</span>
            <span className="font-bold text-amber-800 text-sm">
              {formatRupiah(remainingAmount)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Pilih Gaya Bahasa Pengingat
            </label>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {TEMPLATE_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTemplate(key)}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    templateType === key
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {REMINDER_TEMPLATE_LABELS[key]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Pratinjau Pesan (Bisa Diedit)
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
              </button>
            </div>
            <textarea
              rows={9}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 rounded-2xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-xs leading-relaxed text-slate-800 bg-slate-50/50"
            />
          </div>

          <button
            type="button"
            onClick={handleSendWa}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition active:scale-[0.98]"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Buka WhatsApp &amp; Kirim Pesan</span>
          </button>
        </div>
      </div>
    </div>
  );
};
