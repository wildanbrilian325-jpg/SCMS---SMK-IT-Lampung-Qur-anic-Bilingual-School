import React, { useEffect, useState } from 'react';
import { Lock, Plus, Shield, X } from 'lucide-react';
import {
  CounselingAccessLog,
  CounselingEntry,
  formatShortDate,
  SantriRecord,
  UserProfile,
} from '../types';
import { fetchCollection, logCounselingAccess, saveCounselingRecord } from '../services/dataService';

interface CounselingViewProps {
  santri: SantriRecord[];
  actor: UserProfile;
}

export const CounselingView: React.FC<CounselingViewProps> = ({ santri, actor }) => {
  const [records, setRecords] = useState<CounselingEntry[]>([]);
  const [logs, setLogs] = useState<CounselingAccessLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [santriId, setSantriId] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState('');
  const [confidentialNotes, setConfidentialNotes] = useState('');
  const [followUpPlan, setFollowUpPlan] = useState('');
  const [behaviorChangeStatus, setBehaviorChangeStatus] = useState<CounselingEntry['behaviorChangeStatus']>('PROSES');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [recs, access] = await Promise.all([
        fetchCollection<CounselingEntry>('counseling_records', 100),
        fetchCollection<CounselingAccessLog>('counseling_access_logs', 50),
      ]);
      setRecords(recs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setLogs(access.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      await logCounselingAccess('LIST_VIEW', actor, 'READ_LIST');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((i) => i.id === santriId);
    if (!s) return;
    setSaving(true);
    try {
      await saveCounselingRecord(
        {
          santriId: s.id,
          santriName: s.fullName,
          sessionDate,
          counselorUid: actor.uid,
          counselorName: actor.displayName,
          topic,
          confidentialNotes,
          followUpPlan,
          behaviorChangeStatus,
        },
        actor
      );
      setModalOpen(false);
      setSantriId('');
      setTopic('');
      setConfidentialNotes('');
      setFollowUpPlan('');
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Layanan Konseling BK (Rahasia)</h2>
          <p className="text-sm text-slate-600">
            Catatan konseling dilindungi pembatasan akses ketat dan tidak ditampilkan di portal wali maupun santri.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Catat Sesi Konseling
        </button>
      </div>

      <div className="bg-slate-900 text-slate-100 rounded-xl px-5 py-3.5 flex items-center gap-3 text-xs">
        <Lock className="w-4 h-4 text-amber-300 shrink-0" />
        <p>
          Zona akses terbatas khusus <strong>BK / Konselor</strong> dan <strong>Superadmin</strong>.
          Setiap pembukaan atau penambahan catatan terekam pada log akses konseling.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Memuat catatan konseling...
        </div>
      ) : records.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Belum ada catatan konseling tersimpan.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {records.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{r.santriName}</h3>
                  <p className="text-xs text-slate-500">
                    {formatShortDate(r.sessionDate)} · Konselor: {r.counselorName}
                  </p>
                </div>
                <span className="text-xs font-semibold text-emerald-800">{r.behaviorChangeStatus}</span>
              </div>
              <p className="text-xs font-semibold text-slate-800">Topik: {r.topic}</p>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{r.confidentialNotes}</p>
              {r.followUpPlan && (
                <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <strong>Rencana Tindak Lanjut:</strong> {r.followUpPlan}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Counseling Access Audit Trail */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-emerald-800" />
          <h3 className="text-sm font-bold text-slate-900">Log Akses Catatan Konseling</h3>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {logs.slice(0, 10).map((l) => (
            <div key={l.id} className="py-2 flex items-center justify-between gap-3">
              <span className="text-slate-700">
                <strong>{l.actorName}</strong> · {l.action} ({l.recordId})
              </span>
              <span className="font-mono text-slate-500 tabular-nums">{formatShortDate(l.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Catatan Konseling Rahasia</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Santri *</label>
                <select required value={santriId} onChange={(e) => setSantriId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="">-- Pilih santri --</option>
                  {santri.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName} ({s.kelasName})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Sesi *</label>
                  <input type="date" required value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Perkembangan Perilaku</label>
                  <select value={behaviorChangeStatus} onChange={(e) => setBehaviorChangeStatus(e.target.value as CounselingEntry['behaviorChangeStatus'])} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    <option value="PROSES">Proses</option>
                    <option value="MEMBAIK">Membaik</option>
                    <option value="STABIL">Stabil</option>
                    <option value="PERLU_LANJUTAN">Perlu Lanjutan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Topik Konseling *</label>
                <input required value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hasil Konsultasi (Rahasia) *</label>
                <textarea required rows={4} value={confidentialNotes} onChange={(e) => setConfidentialNotes(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Rencana Tindak Lanjut</label>
                <textarea rows={2} value={followUpPlan} onChange={(e) => setFollowUpPlan(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-[#064E3B] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60">
                  {saving ? 'Menyimpan...' : 'Simpan Rahasia'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
