import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, MessageSquare, Plus, Search, ShieldCheck, X } from 'lucide-react';
import {
  canVerifyRole,
  ClarificationEntry,
  formatShortDate,
  SantriRecord,
  SEVERITY_LABELS,
  SystemSettings,
  UserProfile,
  UserRole,
  VIOLATION_STATUS_LABELS,
  ViolationCategory,
  ViolationEntry,
  ViolationSeverity,
  ViolationStatus,
} from '../types';
import {
  createClarification,
  createViolationRecord,
  respondClarification,
  updateViolationStatus,
} from '../services/dataService';

interface ViolationsViewProps {
  santri: SantriRecord[];
  categories: ViolationCategory[];
  violations: ViolationEntry[];
  clarifications: ClarificationEntry[];
  actor: UserProfile;
  effectiveRole: UserRole;
  settings: SystemSettings;
  onRefresh: () => Promise<void>;
}

export const ViolationsView: React.FC<ViolationsViewProps> = ({
  santri,
  categories,
  violations,
  clarifications,
  actor,
  effectiveRole,
  settings,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<ViolationEntry | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [followUpStatus, setFollowUpStatus] = useState('');
  const [clarText, setClarText] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Form state
  const [santriId, setSantriId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [points, setPoints] = useState(-3);
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [chronology, setChronology] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');

  const canVerify = canVerifyRole(effectiveRole);

  const selectedCat = categories.find((c) => c.id === categoryId);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return violations.filter((v) => {
      if (severityFilter && v.severity !== severityFilter) return false;
      if (statusFilter && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.santriName.toLowerCase().includes(q) ||
        v.categoryName.toLowerCase().includes(q) ||
        v.location.toLowerCase().includes(q)
      );
    });
  }, [violations, search, severityFilter, statusFilter]);

  const handleCatSelect = (id: string) => {
    setCategoryId(id);
    const c = categories.find((item) => item.id === id);
    if (c) setPoints(c.points);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((item) => item.id === santriId);
    if (!s || !selectedCat) return;
    setSaving(true);
    setFeedback('');
    try {
      await createViolationRecord(
        {
          santriId: s.id,
          santriName: s.fullName,
          santriKelas: s.kelasName,
          santriAsrama: s.asramaName,
          santriUid: s.santriUid || '',
          waliUid: s.waliUid || '',
          categoryId: selectedCat.id,
          severity: selectedCat.severity,
          categoryName: selectedCat.name,
          points,
          eventDate,
          location,
          chronology,
          evidenceNote,
          reporterUid: actor.uid,
          reporterName: actor.displayName,
          requiresSpecialProcedure: selectedCat.requiresSpecialProcedure || selectedCat.severity === 'BERAT',
          status: 'PENDING',
        },
        actor
      );
      setModalOpen(false);
      setSantriId('');
      setCategoryId('');
      setLocation('');
      setChronology('');
      setEvidenceNote('');
      setFeedback('Laporan disimpan sebagai PENDING. Poin resmi santri tidak berubah sebelum diverifikasi.');
      await onRefresh();
    } catch {
      setFeedback('Gagal menyimpan laporan pelanggaran.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (nextStatus: ViolationStatus) => {
    if (!reviewTarget) return;
    setSaving(true);
    try {
      await updateViolationStatus(
        reviewTarget,
        nextStatus,
        decisionNote,
        followUpStatus || VIOLATION_STATUS_LABELS[nextStatus],
        actor,
        settings
      );
      setReviewTarget(null);
      setDecisionNote('');
      setFollowUpStatus('');
      setFeedback(`Status laporan diperbarui menjadi ${VIOLATION_STATUS_LABELS[nextStatus]}.`);
      await onRefresh();
    } catch {
      setFeedback('Gagal memperbarui status laporan.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddClarification = async (v: ViolationEntry) => {
    if (!clarText.trim()) return;
    setSaving(true);
    try {
      await createClarification(
        {
          violationId: v.id,
          santriId: v.santriId,
          santriName: v.santriName,
          santriUid: v.santriUid || '',
          waliUid: v.waliUid || '',
          type: 'KLARIFIKASI',
          authorUid: actor.uid,
          authorName: actor.displayName,
          authorRole: actor.role,
          message: clarText.trim(),
        },
        actor
      );
      setClarText('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleRespondClar = async (c: ClarificationEntry, status: ClarificationEntry['status']) => {
    await respondClarification(c.id, status, decisionNote || `Tanggapan ${status}`, actor);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Pelanggaran, Klarifikasi &amp; Verifikasi</h2>
          <p className="text-sm text-slate-600">
            Laporan tidak langsung memengaruhi poin resmi sebelum melalui klarifikasi dan verifikasi admin.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Buat Laporan Pelanggaran
        </button>
      </div>

      {/* Safeguard Reminder */}
      <div className="bg-[#FBF6E9] border border-amber-300/70 rounded-xl px-5 py-3.5 flex items-start gap-3 text-xs text-amber-950">
        <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Prinsip Perlindungan Santri:</strong> Tidak boleh ada hukuman fisik, penghinaan,
          perundungan, atau pembatasan kebutuhan dasar. Pelanggaran berat wajib ditangani melalui
          prosedur perlindungan dan pemeriksaan khusus bersama BK &amp; Pimpinan.
        </p>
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
            placeholder="Cari santri, kejadian, atau lokasi..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
          <option value="">Semua Tingkat</option>
          {(['RINGAN', 'SEDANG', 'BERAT'] as ViolationSeverity[]).map((s) => (
            <option key={s} value={s}>{SEVERITY_LABELS[s]}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
          <option value="">Semua Status</option>
          {(Object.keys(VIOLATION_STATUS_LABELS) as ViolationStatus[]).map((st) => (
            <option key={st} value={st}>{VIOLATION_STATUS_LABELS[st]}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Santri</th>
                <th className="py-3 px-4">Tingkat</th>
                <th className="py-3 px-4">Jenis &amp; Lokasi</th>
                <th className="py-3 px-4 text-right">Poin</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Tindak Lanjut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Tidak ada laporan pelanggaran pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((v) => {
                  const clarCount = clarifications.filter((c) => c.violationId === v.id).length;
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
                        {formatShortDate(v.eventDate)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-semibold text-slate-900">{v.santriName}</p>
                        <p className="text-[11px] text-slate-500">{v.santriKelas || '-'} · {v.reporterName}</p>
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${
                        v.severity === 'BERAT' ? 'text-rose-700' : v.severity === 'SEDANG' ? 'text-amber-700' : 'text-slate-600'
                      }`}>
                        {SEVERITY_LABELS[v.severity]}
                        {v.requiresSpecialProcedure && ' · Khusus'}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{v.categoryName}</p>
                        <p className="text-xs text-slate-500 truncate max-w-xs">{v.location} · {v.chronology}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-700 tabular-nums whitespace-nowrap">
                        {v.points}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {VIOLATION_STATUS_LABELS[v.status]}
                        {clarCount > 0 && <span className="text-emerald-700"> · {clarCount} klarifikasi</span>}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => {
                            setReviewTarget(v);
                            setDecisionNote(v.decisionNote || '');
                            setFollowUpStatus(v.followUpStatus || '');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Periksa
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Violation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-slate-900">Buat Laporan Pelanggaran</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Kategori Pelanggaran *</label>
                <select required value={categoryId} onChange={(e) => handleCatSelect(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="">-- Pilih kategori --</option>
                  {categories.filter((c) => c.active).map((c) => (
                    <option key={c.id} value={c.id}>
                      [{SEVERITY_LABELS[c.severity]}] {c.name} ({c.points})
                    </option>
                  ))}
                </select>
              </div>
              {selectedCat?.severity === 'BERAT' && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    Pelanggaran berat wajib melalui prosedur perlindungan &amp; pemeriksaan khusus
                    (melibatkan BK dan Pimpinan Pesantren).
                  </p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Bobot Poin *</label>
                  <input type="number" max={0} min={-500} required value={points} onChange={(e) => setPoints(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Kejadian *</label>
                  <input type="date" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Lokasi Kejadian *</label>
                <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Contoh: Asrama Al-Fatih / Masjid / Kelas" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kronologi Kejadian *</label>
                <textarea required rows={3} value={chronology} onChange={(e) => setChronology(e.target.value)} placeholder="Tuliskan fakta kejadian secara objektif dan proporsional..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bukti / Catatan Saksi</label>
                <input value={evidenceNote} onChange={(e) => setEvidenceNote(e.target.value)} placeholder="Tautan bukti atau nama saksi" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60">
                  {saving ? 'Menyimpan...' : 'Kirim sebagai Pending'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review & Clarification Drawer */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setReviewTarget(null)} />
          <div className="relative z-10 w-full max-w-xl bg-white h-full overflow-y-auto border-l border-slate-200 p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold text-rose-700">
                  {SEVERITY_LABELS[reviewTarget.severity]} · {reviewTarget.points} poin · {VIOLATION_STATUS_LABELS[reviewTarget.status]}
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">{reviewTarget.santriName}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {reviewTarget.categoryName} · {formatShortDate(reviewTarget.eventDate)} · {reviewTarget.location}
                </p>
              </div>
              <button onClick={() => setReviewTarget(null)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <p className="text-xs font-semibold text-slate-500">Kronologi</p>
              <p className="text-slate-800 leading-relaxed">{reviewTarget.chronology}</p>
              {reviewTarget.evidenceNote && (
                <p className="text-xs text-slate-600 pt-1"><strong>Bukti:</strong> {reviewTarget.evidenceNote}</p>
              )}
              <p className="text-xs text-slate-500">Dilaporkan oleh: {reviewTarget.reporterName}</p>
            </div>

            {/* Clarification Thread */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h4 className="text-sm font-bold text-slate-900">Klarifikasi &amp; Banding</h4>
              {clarifications.filter((c) => c.violationId === reviewTarget.id).map((c) => (
                <div key={c.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">{c.authorName} ({c.type})</span>
                    <span className="text-emerald-700 font-medium">{c.status}</span>
                  </div>
                  <p className="text-xs text-slate-700">{c.message}</p>
                  {c.response && <p className="text-xs text-emerald-800 pt-1 border-t border-slate-200">Tanggapan: {c.response}</p>}
                  {canVerify && c.status === 'MENUNGGU' && (
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => handleRespondClar(c, 'DITERIMA')} className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer">Terima</button>
                      <button onClick={() => handleRespondClar(c, 'DITOLAK')} className="text-xs font-medium text-rose-700 hover:underline cursor-pointer">Tolak</button>
                    </div>
                  )}
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  value={clarText}
                  onChange={(e) => setClarText(e.target.value)}
                  placeholder="Tambah catatan pemeriksaan / klarifikasi..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  onClick={() => handleAddClarification(reviewTarget)}
                  disabled={saving}
                  className="px-3 py-2 bg-slate-800 text-white text-xs font-medium rounded-lg cursor-pointer"
                >
                  Kirim
                </button>
              </div>
            </div>

            {/* Verifier Controls */}
            {canVerify && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <h4 className="text-sm font-bold text-slate-900">Keputusan Verifikasi Admin</h4>
                <textarea
                  rows={2}
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="Catatan keputusan & pertimbangan pembinaan..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  value={followUpStatus}
                  onChange={(e) => setFollowUpStatus(e.target.value)}
                  placeholder="Status tindak lanjut (mis. Tahap 2: Nasihat & arahan)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleStatusChange('MENUNGGU_KLARIFIKASI')}
                    className="px-3 py-2 text-xs font-medium bg-amber-50 text-amber-900 border border-amber-200 rounded-lg cursor-pointer"
                  >
                    Minta Klarifikasi
                  </button>
                  <button
                    onClick={() => handleStatusChange('DALAM_VERIFIKASI')}
                    className="px-3 py-2 text-xs font-medium bg-blue-50 text-blue-900 border border-blue-200 rounded-lg cursor-pointer"
                  >
                    Dalam Verifikasi
                  </button>
                  <button
                    onClick={() => handleStatusChange('DISETUJUI')}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold bg-rose-700 text-white rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Setujui &amp; Catat Poin
                  </button>
                  <button
                    onClick={() => handleStatusChange('DALAM_PEMBINAAN')}
                    className="px-3 py-2 text-xs font-semibold bg-[#064E3B] text-white rounded-lg cursor-pointer"
                  >
                    Arahkan Pembinaan
                  </button>
                  <button
                    onClick={() => handleStatusChange('DITOLAK')}
                    className="px-3 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                  >
                    Tolak Laporan
                  </button>
                  <button
                    onClick={() => handleStatusChange('SELESAI')}
                    className="px-3 py-2 text-xs font-medium bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg cursor-pointer"
                  >
                    Tandai Selesai
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
