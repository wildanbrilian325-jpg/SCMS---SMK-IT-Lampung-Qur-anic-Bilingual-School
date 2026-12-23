import React, { useState } from 'react';
import { CheckCircle2, HeartHandshake, Pencil, Plus, X } from 'lucide-react';
import {
  COACHING_STAGES,
  CoachingEntry,
  formatShortDate,
  SantriRecord,
  UserProfile,
  UserRole,
} from '../types';
import { saveCoachingRecord } from '../services/dataService';

interface CoachingViewProps {
  santri: SantriRecord[];
  records: CoachingEntry[];
  actor: UserProfile;
  effectiveRole: UserRole;
  onRefresh: () => Promise<void>;
}

export const CoachingView: React.FC<CoachingViewProps> = ({
  santri,
  records,
  actor,
  effectiveRole,
  onRefresh,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CoachingEntry | null>(null);
  const [santriId, setSantriId] = useState('');
  const [violationRef, setViolationRef] = useState('');
  const [stage, setStage] = useState(1);
  const [coachingDate, setCoachingDate] = useState(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState('');
  const [behaviorTarget, setBehaviorTarget] = useState('');
  const [reflectionJournal, setReflectionJournal] = useState('');
  const [evaluationDate, setEvaluationDate] = useState('');
  const [evaluationResult, setEvaluationResult] = useState('');
  const [sharedWithParent, setSharedWithParent] = useState(true);
  const [pimpinanApproved, setPimpinanApproved] = useState(false);
  const [status, setStatus] = useState<CoachingEntry['status']>('AKTIF');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const openCreate = () => {
    setEditing(null);
    setSantriId('');
    setViolationRef('');
    setStage(1);
    setCoachingDate(new Date().toISOString().slice(0, 10));
    setMethod('');
    setBehaviorTarget('');
    setReflectionJournal('');
    setEvaluationDate('');
    setEvaluationResult('');
    setSharedWithParent(true);
    setPimpinanApproved(false);
    setStatus('AKTIF');
    setModalOpen(true);
  };

  const openEdit = (r: CoachingEntry) => {
    setEditing(r);
    setSantriId(r.santriId);
    setViolationRef(r.violationRef || '');
    setStage(r.stage);
    setCoachingDate(r.coachingDate);
    setMethod(r.method || '');
    setBehaviorTarget(r.behaviorTarget);
    setReflectionJournal(r.reflectionJournal || '');
    setEvaluationDate(r.evaluationDate || '');
    setEvaluationResult(r.evaluationResult || '');
    setSharedWithParent(Boolean(r.sharedWithParent));
    setPimpinanApproved(Boolean(r.pimpinanApproved));
    setStatus(r.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((i) => i.id === santriId);
    if (!s) return;
    const stageInfo = COACHING_STAGES.find((st) => st.stage === Number(stage)) || COACHING_STAGES[0];
    setSaving(true);
    setFeedback('');
    try {
      await saveCoachingRecord(
        {
          santriId: s.id,
          santriName: s.fullName,
          santriUid: s.santriUid || '',
          waliUid: s.waliUid || '',
          violationRef,
          stage: stageInfo.stage,
          stageLabel: stageInfo.label,
          coachingDate,
          coachUid: editing?.coachUid || actor.uid,
          coachName: editing?.coachName || actor.displayName,
          method,
          behaviorTarget,
          reflectionJournal,
          evaluationDate,
          evaluationResult,
          sharedWithParent,
          requiresPimpinanApproval: stageInfo.stage === 8,
          pimpinanApproved,
          status,
        },
        actor,
        editing?.id,
        editing?.createdAt
      );
      setModalOpen(false);
      setFeedback('Catatan pembinaan berhasil disimpan.');
      await onRefresh();
    } catch {
      setFeedback('Gagal menyimpan catatan pembinaan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Sistem Pembinaan Karakter (8 Tahap)</h2>
          <p className="text-sm text-slate-600">
            Pendekatan edukatif tanpa hukuman fisik, penghinaan, atau pembatasan kebutuhan dasar.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Pembinaan
        </button>
      </div>

      {/* 8-stage overview strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-xs font-bold text-slate-700 mb-3">Tahapan Pembinaan Santri</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {COACHING_STAGES.map((st) => {
            const count = records.filter((r) => r.stage === st.stage && r.status !== 'SELESAI').length;
            return (
              <div key={st.stage} className="border border-slate-200 rounded-lg p-3">
                <p className="font-mono text-[11px] font-semibold text-emerald-800">Tahap {st.stage}</p>
                <p className="font-medium text-slate-900 mt-0.5 leading-snug">{st.label}</p>
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">{count} santri aktif</p>
              </div>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Records List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {records.length === 0 ? (
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Belum ada program pembinaan yang berjalan.
          </div>
        ) : (
          records.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-emerald-800 font-semibold">
                    Tahap {r.stage}: {r.stageLabel}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{r.santriName}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatShortDate(r.coachingDate)} · Pembina: {r.coachName}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs font-semibold ${r.status === 'SELESAI' ? 'text-emerald-700' : r.status === 'EVALUASI' ? 'text-amber-700' : 'text-blue-700'}`}>
                    {r.status}
                  </span>
                  <button onClick={() => openEdit(r)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded cursor-pointer">
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-700 border-t border-slate-100 pt-3">
                {r.violationRef && <p><span className="text-slate-500">Terkait:</span> {r.violationRef}</p>}
                <p><span className="text-slate-500">Bentuk pembinaan:</span> {r.method || '-'}</p>
                <p><span className="text-slate-500">Target perilaku:</span> {r.behaviorTarget}</p>
                {r.reflectionJournal && (
                  <p className="text-emerald-900 bg-emerald-50/70 rounded-lg p-2.5 mt-2">
                    <strong>Jurnal Refleksi Santri:</strong> {r.reflectionJournal}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-slate-500">
                  <span>Evaluasi: {r.evaluationDate ? formatShortDate(r.evaluationDate) : 'Belum dijadwalkan'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{r.sharedWithParent ? 'Dibagikan ke Wali' : 'Internal Sekolah'}</span>
                  {r.requiresPimpinanApproval && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className={r.pimpinanApproved ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                        {r.pimpinanApproved ? 'Disetujui Pimpinan' : 'Menunggu Persetujuan Pimpinan'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-emerald-800" />
                <h3 className="text-lg font-bold text-slate-900">
                  {editing ? 'Perbarui Pembinaan' : 'Program Pembinaan Baru'}
                </h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Santri *</label>
                  <select required value={santriId} onChange={(e) => setSantriId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="">-- Pilih santri --</option>
                    {santri.map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tahap Pembinaan *</label>
                  <select value={stage} onChange={(e) => setStage(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    {COACHING_STAGES.map((st) => (
                      <option key={st.stage} value={st.stage}>{st.stage}. {st.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Pembinaan *</label>
                  <input type="date" required value={coachingDate} onChange={(e) => setCoachingDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jadwal Evaluasi</label>
                  <input type="date" value={evaluationDate} onChange={(e) => setEvaluationDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Terkait Catatan Pelanggaran (opsional)</label>
                <input value={violationRef} onChange={(e) => setViolationRef(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bentuk Pembinaan / Pendekatan</label>
                <input value={method} onChange={(e) => setMethod(e.target.value)} placeholder="Contoh: Dialog empat mata, murojaah komitmen..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Target Perubahan Perilaku *</label>
                <textarea required rows={2} value={behaviorTarget} onChange={(e) => setBehaviorTarget(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Jurnal Refleksi Santri</label>
                <textarea rows={2} value={reflectionJournal} onChange={(e) => setReflectionJournal(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hasil Evaluasi</label>
                <textarea rows={2} value={evaluationResult} onChange={(e) => setEvaluationResult(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status Penyelesaian</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value as CoachingEntry['status'])} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="AKTIF">Aktif</option>
                    <option value="EVALUASI">Evaluasi</option>
                    <option value="SELESAI">Selesai</option>
                  </select>
                </div>
                <div className="space-y-1.5 pt-4">
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input type="checkbox" checked={sharedWithParent} onChange={(e) => setSharedWithParent(e.target.checked)} />
                    Tampilkan di Portal Wali Santri
                  </label>
                  {(effectiveRole === 'PIMPINAN' || effectiveRole === 'SUPERADMIN') && (
                    <label className="flex items-center gap-2 text-xs text-emerald-800 font-medium">
                      <input type="checkbox" checked={pimpinanApproved} onChange={(e) => setPimpinanApproved(e.target.checked)} />
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Persetujuan Pimpinan
                    </label>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-[#064E3B] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60">
                  {saving ? 'Menyimpan...' : 'Simpan Pembinaan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
