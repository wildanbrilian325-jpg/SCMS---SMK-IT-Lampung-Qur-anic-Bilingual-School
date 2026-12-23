import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, X } from 'lucide-react';
import {
  canVerifyRole,
  formatShortDate,
  PointTransaction,
  SantriRecord,
  SystemSettings,
  TIER_META,
  UserProfile,
  UserRole,
} from '../types';
import { applyPointTransaction } from '../services/dataService';
import { exportToExcel } from '../services/exportService';

interface PointsLedgerViewProps {
  santri: SantriRecord[];
  transactions: PointTransaction[];
  actor: UserProfile;
  effectiveRole: UserRole;
  settings: SystemSettings;
  onRefresh: () => Promise<void>;
}

export const PointsLedgerView: React.FC<PointsLedgerViewProps> = ({
  santri,
  transactions,
  actor,
  effectiveRole,
  settings,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [santriId, setSantriId] = useState('');
  const [delta, setDelta] = useState(5);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const canAdjust = canVerifyRole(effectiveRole);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (typeFilter && t.type !== typeFilter) return false;
      if (!q) return true;
      return t.santriName.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    });
  }, [transactions, search, typeFilter]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!santriId || delta === 0 || !reason.trim()) return;
    setSaving(true);
    setFeedback('');
    try {
      await applyPointTransaction(
        santriId,
        'PENYESUAIAN',
        Number(delta),
        `Penyesuaian: ${reason.trim()}`,
        'MANUAL_ADJUSTMENT',
        'manual',
        actor,
        settings
      );
      setModalOpen(false);
      setSantriId('');
      setDelta(5);
      setReason('');
      setFeedback('Transaksi penyesuaian tercatat tanpa menghapus riwayat sebelumnya.');
      await onRefresh();
    } catch {
      setFeedback('Gagal mencatat penyesuaian poin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Buku Besar Akumulasi Poin</h2>
          <p className="text-sm text-slate-600">
            Rumus: Poin Akhir = Total Reward − Total Pelanggaran Terverifikasi. Riwayat bersifat permanen dan tidak dapat dihapus.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              exportToExcel(
                'Buku_Poin_SCMS',
                filtered.map((t) => ({
                  Tanggal: formatShortDate(t.createdAt),
                  Santri: t.santriName,
                  Jenis: t.type,
                  Poin: t.points,
                  Saldo_Sebelum: t.balanceBefore,
                  Saldo_Sesudah: t.balanceAfter,
                  Keterangan: t.description,
                  Petugas: t.createdByName,
                })),
                'Transaksi Poin'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Excel
          </button>
          {canAdjust && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Transaksi Penyesuaian
            </button>
          )}
        </div>
      </div>

      {/* Tier Threshold Reference */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
        <span className="font-semibold text-slate-700">Indikator Status Pembinaan:</span>
        <span className={TIER_META.GOLD.colorClass}>Gold ≥ {settings.goldThreshold}</span>
        <span className={TIER_META.SILVER.colorClass}>Silver {settings.silverThreshold}–{settings.goldThreshold - 1}</span>
        <span className={TIER_META.GREEN.colorClass}>Green {settings.greenThreshold}–{settings.silverThreshold - 1}</span>
        <span className={TIER_META.BLUE.colorClass}>Blue {settings.blueThreshold}–{settings.greenThreshold - 1}</span>
        <span className={TIER_META.REGULAR.colorClass}>Regular 0–{settings.blueThreshold - 1}</span>
        <span className={TIER_META.PEMBINAAN.colorClass}>Pembinaan &lt; 0</span>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {feedback}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri atau keterangan transaksi..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
          <option value="">Semua Jenis Transaksi</option>
          <option value="REWARD">Reward (Poin Masuk)</option>
          <option value="PELANGGARAN">Pelanggaran (Poin Keluar)</option>
          <option value="PENYESUAIAN">Penyesuaian Tercatat</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Santri</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Keterangan</th>
                <th className="py-3 px-4 text-right">Perubahan</th>
                <th className="py-3 px-4 text-right">Saldo Akhir</th>
                <th className="py-3 px-4">Dicatat Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Belum ada transaksi poin tercatat.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
                      {formatShortDate(t.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">{t.santriName}</td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-600 whitespace-nowrap">{t.type}</td>
                    <td className="py-3 px-4 text-xs text-slate-700">{t.description}</td>
                    <td className={`py-3 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${t.points >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {t.points >= 0 ? `+${t.points}` : t.points}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {t.balanceBefore} → <span className="font-bold text-slate-900">{t.balanceAfter}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{t.createdByName}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Transaksi Penyesuaian Poin</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdjust} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Pilih Santri *</label>
                <select required value={santriId} onChange={(e) => setSantriId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="">-- Pilih santri --</option>
                  {santri.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName} (Saldo: {s.finalPoints})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nilai Penyesuaian (positif / negatif) *</label>
                <input type="number" required value={delta} onChange={(e) => setDelta(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Alasan Koreksi / Penyesuaian *</label>
                <textarea required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Contoh: Koreksi pencatatan ganda atau apresiasi pemulihan perilaku..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-[#064E3B] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60">
                  {saving ? 'Menyimpan...' : 'Catat Penyesuaian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
