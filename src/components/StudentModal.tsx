import React, { useState } from 'react';
import { Trash2, UserPlus, X } from 'lucide-react';
import { InfaqCategory, Student } from '../types';

interface StudentModalProps {
  student?: Student | null;
  onClose: () => void;
  onSave: (student: Omit<Student, 'id'> & { id?: string }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

const CATEGORIES: InfaqCategory[] = ['Reguler', 'Subsidi Silang', 'Beasiswa', 'Bersaudara'];

export const StudentModal: React.FC<StudentModalProps> = ({
  student,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState(student?.name || '');
  const [nis, setNis] = useState(student?.nis || '');
  const [className, setClassName] = useState(student?.class_name || '1A');
  const [parentName, setParentName] = useState(student?.parent_name || '');
  const [parentWa, setParentWa] = useState(student?.parent_wa || '');
  const [monthlyInfaq, setMonthlyInfaq] = useState(
    student ? String(student.monthly_infaq) : '350000'
  );
  const [category, setCategory] = useState<string>(student?.infaq_category || 'Reguler');
  const [notes, setNotes] = useState(student?.notes || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericInfaq = Number(monthlyInfaq.replace(/\D/g, ''));
    if (!name.trim() || !parentName.trim() || !parentWa.trim()) {
      alert('Nama siswa, nama wali murid, dan nomor WA wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: student?.id,
        name: name.trim(),
        nis: nis.trim(),
        class_name: className.trim(),
        parent_name: parentName.trim(),
        parent_wa: parentWa.trim(),
        monthly_infaq: numericInfaq,
        infaq_category: category,
        notes: notes.trim(),
        is_active: true,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!student?.id || !onDelete) return;
    if (!confirm(`Hapus data ananda ${student.name}? Riwayat pembayarannya juga akan terhapus.`)) {
      return;
    }
    setSaving(true);
    try {
      await onDelete(student.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-900 text-base">
              {student ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap Siswa
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Ahmad Fauzan"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="1A"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NISN (Opsional)
              </label>
              <input
                type="text"
                value={nis}
                onChange={(e) => setNis(e.target.value)}
                placeholder="0012345678"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Wali Murid
              </label>
              <input
                type="text"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="Bapak Hendra / Ibu Siti"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No. WhatsApp Wali
              </label>
              <input
                type="tel"
                inputMode="tel"
                value={parentWa}
                onChange={(e) => setParentWa(e.target.value)}
                placeholder="081234567890"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nominal Infaq / Bulan (Rp)
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={monthlyInfaq}
                onChange={(e) => setMonthlyInfaq(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm font-bold text-emerald-800"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori Infaq
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Khusus Bendahara (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Keringanan saudara kandung"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
            />
          </div>

          <div className="pt-2 flex gap-2">
            {student && onDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="px-4 py-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-sm flex items-center justify-center"
                title="Hapus Siswa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition active:scale-[0.98]"
            >
              {saving ? 'Menyimpan...' : 'Simpan Data Siswa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
