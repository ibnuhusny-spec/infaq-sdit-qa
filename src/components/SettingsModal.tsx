import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  ServerOff,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  clearSupabaseConfig,
  getSupabaseConfig,
  infaqService,
  isSupabaseConfigured,
  saveSupabaseConfig,
} from '../lib/supabase';

interface SettingsModalProps {
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, onRefresh }) => {
  const initial = getSupabaseConfig();
  const [url, setUrl] = useState(initial.url);
  const [anonKey, setAnonKey] = useState(initial.anonKey);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      saveSupabaseConfig(url, anonKey);
      const res = await infaqService.testConnection();
      if (res.ok) {
        setStatusMsg({
          ok: true,
          text: 'Alhamdulillah, terhubung ke Supabase! Data otomatis dimuat.',
        });
        await onRefresh();
      } else {
        setStatusMsg({
          ok: false,
          text: `Gagal terhubung: ${res.error}. Pastikan tabel sudah dibuat dari supabase/schema.sql.`,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSeedDemo = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await infaqService.seedDemoToSupabase();
      setStatusMsg({
        ok: true,
        text: 'Data contoh siswa & pembayaran berhasil dikirim ke Supabase!',
      });
      await onRefresh();
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal mengirim data contoh.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    clearSupabaseConfig();
    setUrl('');
    setAnonKey('');
    setStatusMsg({
      ok: true,
      text: 'Koneksi Supabase dilepas. Beralih ke Mode Demo Lokal.',
    });
    await onRefresh();
  };

  const handleResetPayments = async () => {
    if (
      !confirm(
        'Kosongkan seluruh riwayat pembayaran & log pengingat? Data siswa tetap tersimpan aman.'
      )
    ) {
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      await infaqService.resetPaymentsOnly();
      await onRefresh();
      setStatusMsg({
        ok: true,
        text: 'Seluruh riwayat pembayaran & pengingat berhasil dikosongkan.',
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal mengosongkan pembayaran.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResetAll = async () => {
    const confirmText = prompt(
      'PERINGATAN: Ini akan menghapus SEMUA data siswa, pembayaran, dan pengingat!\nKetik KOSONGKAN untuk melanjutkan:'
    );
    if (confirmText?.trim().toUpperCase() !== 'KOSONGKAN') {
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      await infaqService.resetAllData();
      await onRefresh();
      setStatusMsg({
        ok: true,
        text: 'Seluruh data aplikasi berhasil dikosongkan.',
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal mengosongkan aplikasi.',
      });
    } finally {
      setBusy(false);
    }
  };

  const connected = isSupabaseConfigured();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-900 text-base">Koneksi Database Supabase</h3>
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
          <div
            className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
              connected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            {connected ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <ServerOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold">
                {connected ? 'Mode Online (Supabase Aktif)' : 'Mode Demo Lokal (Browser)'}
              </p>
              <p className="mt-0.5 opacity-90 leading-relaxed">
                {connected
                  ? 'Data tersimpan aman di cloud Supabase dan bisa diakses dari HP lain.'
                  : 'Saat ini data tersimpan di HP/browser ini saja. Masukkan kredensial Supabase di bawah untuk sinkronisasi online.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleTestAndSave} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supabase Project URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://xxxxx.supabase.co"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-xs font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supabase Anon / Public Key
              </label>
              <textarea
                rows={3}
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-xs font-mono"
                required
              />
            </div>

            {statusMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-medium ${
                  statusMsg.ok
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
              <span>Simpan &amp; Uji Koneksi Supabase</span>
            </button>
          </form>

          {connected && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={handleSeedDemo}
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs flex items-center justify-center gap-2"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Isi Data Contoh ke Supabase (Opsional)</span>
              </button>
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs"
              >
                Putuskan &amp; Kembali ke Mode Lokal
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-rose-100 space-y-2">
            <p className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>Kosongkan / Reset Data</span>
            </p>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={handleResetPayments}
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Kosongkan Riwayat Pembayaran Saja</span>
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Kosongkan Semua Data (Siswa &amp; Pembayaran)</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 text-[11px] text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-800 mb-1">Panduan Singkat Setup Supabase:</p>
            <ol className="list-decimal list-inside space-y-0.5">
              <li>Buat project gratis di supabase.com.</li>
              <li>
                Buka menu <b>SQL Editor</b>, lalu jalankan isi file{' '}
                <code className="bg-slate-200 px-1 rounded">supabase/schema.sql</code>.
              </li>
              <li>
                Buka <b>Project Settings &rarr; API</b>, salin Project URL &amp; anon public key ke
                form di atas.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
