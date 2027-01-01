import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Download,
  Image as ImageIcon,
  Palette,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { formatMonthLabel } from '../lib/format';
import { SchoolLogo } from './SchoolLogo';

interface PamphletModalProps {
  billingMonth: string;
  onClose: () => void;
}

type TemplateId = 'zamrud' | 'langit' | 'senja';

interface TemplatePreset {
  id: TemplateId;
  name: string;
  bgClass: string;
  cardBorder: string;
  badgeBg: string;
  accentText: string;
  footerBg: string;
  defaultTitle: string;
  defaultBody: string;
}

const TEMPLATES: TemplatePreset[] = [
  {
    id: 'zamrud',
    name: 'Zamrud Islami',
    bgClass: 'bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700',
    cardBorder: 'border-amber-300/40',
    badgeBg: 'bg-amber-400/20 text-amber-200 border border-amber-300/30',
    accentText: 'text-amber-300',
    footerBg: 'bg-black/20 border-t border-white/15',
    defaultTitle: 'Imbauan Infaq Bulanan',
    defaultBody:
      "Bismillāhirrahmānirrahīm.\nAssalāmu'alaikum Warahmatullāhi Wabarakātuh.\n\nDengan penuh hormat, kami mengajak Ayah/Bunda wali murid SDIT Qurratu A'yun untuk menunaikan Infaq Bulanan ananda. Semoga setiap rupiah yang dititipkan menjadi amal jariyah dan pembuka pintu keberkahan bagi keluarga.",
  },
  {
    id: 'langit',
    name: 'Biru Amanah',
    bgClass: 'bg-gradient-to-br from-sky-800 via-cyan-700 to-teal-700',
    cardBorder: 'border-sky-200/40',
    badgeBg: 'bg-white/20 text-sky-100 border border-white/25',
    accentText: 'text-sky-200',
    footerBg: 'bg-sky-950/30 border-t border-white/15',
    defaultTitle: 'Pengingat Lembut Infaq Sekolah',
    defaultBody:
      "Bismillāhirrahmānirrahīm.\nAssalāmu'alaikum Warahmatullāhi Wabarakātuh.\n\nSemoga Ayah/Bunda sekeluarga senantiasa sehat dan dalam lindungan Allah SWT. Kami mengingatkan dengan hormat penunaian Infaq Bulanan SDIT Qurratu A'yun. Mohon berkenan mengirimkan bukti transfer kepada Bendahara setelah menunaikannya.",
  },
  {
    id: 'senja',
    name: 'Hangat Senja',
    bgClass: 'bg-gradient-to-br from-amber-700 via-orange-700 to-rose-700',
    cardBorder: 'border-amber-200/40',
    badgeBg: 'bg-white/20 text-amber-100 border border-white/25',
    accentText: 'text-amber-200',
    footerBg: 'bg-black/20 border-t border-white/15',
    defaultTitle: 'Bersama Dukung Pendidikan Ananda',
    defaultBody:
      "Bismillāhirrahmānirrahīm.\nAssalāmu'alaikum Warahmatullāhi Wabarakātuh.\n\nTerima kasih atas sinergi Ayah/Bunda dalam mendukung kegiatan belajar di SDIT Qurratu A'yun. Bagi yang belum berkesempatan menunaikan Infaq bulan ini, kami persilakan dengan penuh kelapangan. Jika ada kendala, jangan sungkan menghubungi Bendahara.",
  },
];

const LS_BANK_INFO = 'qa_pamphlet_bank_info';

export const PamphletModal: React.FC<PamphletModalProps> = ({
  billingMonth,
  onClose,
}) => {
  const posterRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<TemplateId>('zamrud');
  const currentTemplate = TEMPLATES.find((t) => t.id === selectedId) || TEMPLATES[0];

  const [periodLabel, setPeriodLabel] = useState(formatMonthLabel(billingMonth));
  const [title, setTitle] = useState(currentTemplate.defaultTitle);
  const [body, setBody] = useState(currentTemplate.defaultBody);
  const [bankInfo, setBankInfo] = useState(
    () =>
      localStorage.getItem(LS_BANK_INFO) ||
      "Transfer BSI: 1234-5678-90 a.n. SDIT Qurratu A'yun\nKonfirmasi WA Bendahara: 0812-xxxx-xxxx"
  );
  const [busy, setBusy] = useState(false);

  const handleSelectTemplate = (tpl: TemplatePreset) => {
    setSelectedId(tpl.id);
    setTitle(tpl.defaultTitle);
    setBody(tpl.defaultBody);
  };

  const handleBankInfoChange = (val: string) => {
    setBankInfo(val);
    localStorage.setItem(LS_BANK_INFO, val);
  };

  const handleDownloadPng = async () => {
    if (!posterRef.current) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `Pamflet-Infaq-SDIT-QA-${billingMonth}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error(err);
      alert('Gagal membuat gambar pamflet. Silakan coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleShareNative = async () => {
    if (!posterRef.current) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `Pamflet-Infaq-SDIT-QA-${billingMonth}.png`, {
        type: 'image/png',
      });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: title,
          text: `${title} - ${periodLabel}`,
          files: [file],
        });
      } else {
        const link = document.createElement('a');
        link.download = `Pamflet-Infaq-SDIT-QA-${billingMonth}.png`;
        link.href = dataUrl;
        link.click();
      }
    } catch {
      // User canceled share
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-emerald-700 font-bold">
            <ImageIcon className="w-5 h-5" />
            <span>Pamflet Imbauan Umum (PNG)</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Pemilih Template */}
          <div>
            <p className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pilih Desain Pamflet</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition ${
                    selectedId === tpl.id
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>

          {/* Pratinjau Pamflet yang akan di-capture ke PNG */}
          <div
            ref={posterRef}
            className={`${currentTemplate.bgClass} text-white rounded-3xl p-5 shadow-lg relative overflow-hidden border ${currentTemplate.cardBorder}`}
          >
            {/* Ornamen dekoratif */}
            <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/10 blur-xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-white/10 blur-xl pointer-events-none" />

            <div className="relative z-10 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <SchoolLogo className="w-11 h-11 p-1 rounded-xl shrink-0" />
                  <div>
                    <p className={`text-[10px] font-bold uppercase tracking-widest ${currentTemplate.accentText}`}>
                      SDIT Qurratu A&apos;yun
                    </p>
                    <h3 className="text-base font-extrabold leading-tight">{title}</h3>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${currentTemplate.badgeBg}`}>
                  {periodLabel}
                </span>
              </div>

              <div className="bg-white/12 backdrop-blur-xs rounded-2xl p-3.5 border border-white/15 text-[11.5px] leading-relaxed whitespace-pre-line">
                {body}
              </div>

              {bankInfo.trim() && (
                <div className="bg-white text-slate-800 rounded-2xl p-3 shadow-sm">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 mb-0.5 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Informasi Penyaluran</span>
                  </p>
                  <p className="text-[11px] font-semibold leading-snug whitespace-pre-line text-slate-700">
                    {bankInfo}
                  </p>
                </div>
              )}

              <div className={`-mx-5 -mb-5 px-5 py-2.5 text-center text-[10px] text-white/90 italic ${currentTemplate.footerBg}`}>
                Jazākumullāhu khairan katsīran • Semoga menjadi amal jariyah penuh keberkahan
              </div>
            </div>
          </div>

          {/* Editor Teks Pamflet */}
          <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-700">Sesuaikan Teks Pamflet (Opsional)</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul pamflet"
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                placeholder="Bulan / Periode"
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none focus:border-emerald-500"
              />
            </div>
            <textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed outline-none focus:border-emerald-500"
            />
            <textarea
              rows={2}
              value={bankInfo}
              onChange={(e) => handleBankInfoChange(e.target.value)}
              placeholder="Info rekening / nomor WA konfirmasi"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed outline-none focus:border-emerald-500"
            />
          </div>

          {/* Tombol Unduh & Bagikan */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={busy}
              className="py-3 px-4 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
            >
              <Download className="w-4 h-4" />
              <span>{busy ? 'Memproses...' : 'Unduh PNG'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareNative}
              disabled={busy}
              className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/25 transition active:scale-[0.98]"
            >
              <Share2 className="w-4 h-4" />
              <span>Bagikan ke WA / HP</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
