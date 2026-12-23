import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Plus, Printer, Search, X, XCircle } from 'lucide-react';
import {
  canVerifyRole,
  formatShortDate,
  REWARD_GROUP_LABELS,
  REWARD_STATUS_LABELS,
  RewardCategory,
  RewardEntry,
  RewardGroup,
  SantriRecord,
  SystemSettings,
  UserProfile,
  UserRole,
} from '../types';
import { createRewardRecord, verifyRewardRecord } from '../services/dataService';
import { generateRewardCertificatePdf } from '../services/exportService';

interface RewardsViewProps {
  santri: SantriRecord[];
  categories: RewardCategory[];
  rewards: RewardEntry[];
  actor: UserProfile;
  effectiveRole: UserRole;
  settings: SystemSettings;
  onRefresh: () => Promise<void>;
}

export const RewardsView: React.FC<RewardsViewProps> = ({
  santri,
  categories,
  rewards,
  actor,
  effectiveRole,
  settings,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [santriId, setSantriId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [points, setPoints] = useState(10);
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [autoVerify, setAutoVerify] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const canVerify = canVerifyRole(effectiveRole);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rewards.filter((r) => {
      if (groupFilter && r.categoryGroup !== groupFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (!q) return true;
      return r.santriName.toLowerCase().includes(q) || r.categoryName.toLowerCase().includes(q);
    });
  }, [rewards, search, groupFilter, statusFilter]);

  const handleCategoryChange = (id: string) => {
    setCategoryId(id);
    const cat = categories.find((c) => c.id === id);
    if (cat) setPoints(cat.points);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((item) => item.id === santriId);
    const cat = categories.find((item) => item.id === categoryId);
    if (!s || !cat) return;
    setSaving(true);
    setFeedback('');
    try {
      await createRewardRecord(
        {
          santriId: s.id,
          santriName: s.fullName,
          santriKelas: s.kelasName,
          santriAsrama: s.asramaName,
          santriUid: s.santriUid || '',
          waliUid: s.waliUid || '',
          categoryId: cat.id,
          categoryGroup: cat.group,
          categoryName: cat.name,
          points,
          eventDate,
          description,
          evidenceNote,
          giverUid: actor.uid,
          giverName: actor.displayName,
          status: 'PENDING',
        },
        actor,
        settings,
        canVerify && autoVerify
      );
      setModalOpen(false);
      setSantriId('');
      setCategoryId('');
      setDescription('');
      setEvidenceNote('');
      setFeedback('Reward berhasil dicatat.');
      await onRefresh();
    } catch {
      setFeedback('Gagal mencatat reward.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (r: RewardEntry, decision: 'DISETUJUI' | 'DITOLAK') => {
    setFeedback('');
    try {
      await verifyRewardRecord(
        r,
        decision,
        decision === 'DISETUJUI' ? 'Diverifikasi sesuai bukti prestasi.' : 'Ditolak saat verifikasi admin.',
        actor,
        settings
      );
      setFeedback(`Reward ${r.santriName} telah ${decision.toLowerCase()}.`);
      await onRefresh();
    } catch {
      setFeedback('Gagal memverifikasi reward.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Sistem Reward &amp; Poin Prestasi</h2>
          <p className="text-sm text-slate-600">
            Apresiasi ibadah, tahfidz Al-Qur&apos;an, akhlak, akademik, kebersihan, dan kepemimpinan.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Input Reward Santri
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri atau prestasi..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
          <option value="">Semua Kategori Reward</option>
          {(Object.keys(REWARD_GROUP_LABELS) as RewardGroup[]).map((g) => (
            <option key={g} value={g}>{REWARD_GROUP_LABELS[g]}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
          <option value="">Semua Status</option>
          <option value="PENDING">Pending</option>
          <option value="DISETUJUI">Disetujui</option>
          <option value="DITOLAK">Ditolak</option>
        </select>
      </div>

      {/* Rewards Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Santri</th>
                <th className="py-3 px-4">Kategori &amp; Bentuk Prestasi</th>
                <th className="py-3 px-4">Pemberi</th>
                <th className="py-3 px-4 text-right">Poin</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Belum ada data reward pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap font-mono tabular-nums">
                      {formatShortDate(r.eventDate)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{r.santriName}</p>
                      <p className="text-[11px] text-slate-500">{r.santriKelas || '-'} · {r.santriAsrama || '-'}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{r.categoryName}</p>
                      <p className="text-xs text-slate-500">
                        {REWARD_GROUP_LABELS[r.categoryGroup as RewardGroup] || r.categoryGroup}
                        {r.description ? ` · ${r.description}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{r.giverName}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                      +{r.points}
                    </td>
                    <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${
                      r.status === 'DISETUJUI' ? 'text-emerald-700' : r.status === 'DITOLAK' ? 'text-rose-700' : 'text-amber-700'
                    }`}>
                      {REWARD_STATUS_LABELS[r.status]}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {canVerify && r.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleVerify(r, 'DISETUJUI')}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                              title="Setujui & Tambah Poin"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleVerify(r, 'DITOLAK')}
                              className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                              title="Tolak"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {r.status === 'DISETUJUI' && (
                          <button
                            onClick={() => generateRewardCertificatePdf(r, settings)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-900 bg-[#FBF6E9] border border-amber-300/80 rounded hover:bg-amber-100/70 cursor-pointer"
                            title="Cetak sertifikat penghargaan"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Piagam
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Reference Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-4 h-4 text-amber-700" />
          <h3 className="text-sm font-bold text-slate-900">Referensi Bobot Poin Reward</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(Object.keys(REWARD_GROUP_LABELS) as RewardGroup[]).map((grp) => (
            <div key={grp} className="border-t border-slate-100 pt-2">
              <p className="text-xs font-bold text-emerald-900 mb-1.5">{REWARD_GROUP_LABELS[grp]}</p>
              <ul className="space-y-1 text-xs text-slate-600">
                {categories
                  .filter((c) => c.group === grp && c.active)
                  .map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">{c.name}</span>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums shrink-0">+{c.points}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Create Reward Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-slate-900">Input Reward Santri</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Pilih Santri *</label>
                <select required value={santriId} onChange={(e) => setSantriId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="">-- Pilih santri --</option>
                  {santri.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName} ({s.kelasName})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kategori &amp; Bentuk Reward *</label>
                <select required value={categoryId} onChange={(e) => handleCategoryChange(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="">-- Pilih reward --</option>
                  {categories.filter((c) => c.active).map((c) => (
                    <option key={c.id} value={c.id}>
                      [{REWARD_GROUP_LABELS[c.group]}] {c.name} (+{c.points})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Poin Reward *</label>
                  <input type="number" min={1} max={500} required value={points} onChange={(e) => setPoints(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal *</label>
                  <input type="date" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Deskripsi Prestasi</label>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Uraikan perilaku positif atau capaian santri..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bukti / Referensi Dokumentasi</label>
                <input value={evidenceNote} onChange={(e) => setEvidenceNote(e.target.value)} placeholder="Tautan foto / nomor piagam / catatan saksi" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              {canVerify && (
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input type="checkbox" checked={autoVerify} onChange={(e) => setAutoVerify(e.target.checked)} className="rounded border-slate-300 text-emerald-700" />
                  Langsung verifikasi dan tambahkan ke poin resmi santri
                </label>
              )}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60">
                  {saving ? 'Menyimpan...' : 'Simpan Reward'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
