import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Plus, Printer, Trophy, X } from 'lucide-react';
import {
  AWARD_PROGRAMS,
  AwardEntry,
  canVerifyRole,
  isStaffRole,
  RewardEntry,
  SantriRecord,
  SystemSettings,
  TIER_META,
  UserProfile,
  UserRole,
} from '../types';
import { saveAward } from '../services/dataService';
import { generateAwardCertificatePdf } from '../services/exportService';

interface LeaderboardAwardsViewProps {
  santri: SantriRecord[];
  rewards: RewardEntry[];
  awards: AwardEntry[];
  actor: UserProfile;
  effectiveRole: UserRole;
  settings: SystemSettings;
  onRefresh: () => Promise<void>;
}

type LeaderTab = 'KESELURUHAN' | 'TAHFIDZ' | 'DISIPLIN' | 'AKHLAK' | 'AKADEMIK' | 'PEDULI' | 'KAMAR' | 'KELAS' | 'HALAQAH';

export const LeaderboardAwardsView: React.FC<LeaderboardAwardsViewProps> = ({
  santri,
  rewards,
  awards,
  actor,
  effectiveRole,
  settings,
  onRefresh,
}) => {
  const [tab, setTab] = useState<LeaderTab>('KESELURUHAN');
  const [period, setPeriod] = useState('Bulanan');
  const [modalOpen, setModalOpen] = useState(false);
  const [program, setProgram] = useState(AWARD_PROGRAMS[0]);
  const [santriId, setSantriId] = useState('');
  const [recipientLabel, setRecipientLabel] = useState('');
  const [teamScore, setTeamScore] = useState(95);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const canNominate = isStaffRole(effectiveRole);
  const canApprove = canVerifyRole(effectiveRole);

  const rows = useMemo(() => {
    const scoreBySantri = (group: string) => {
      const m = new Map<string, number>();
      rewards
        .filter((r) => r.status === 'DISETUJUI' && r.categoryGroup === group)
        .forEach((r) => m.set(r.santriId, (m.get(r.santriId) || 0) + r.points));
      return m;
    };

    if (tab === 'KESELURUHAN') {
      return [...santri]
        .filter((s) => s.finalPoints > 0)
        .sort((a, b) => b.finalPoints - a.finalPoints)
        .slice(0, 10)
        .map((s) => ({ id: s.id, title: s.fullName, sub: `${s.kelasName} · ${TIER_META[s.tier].label}`, score: s.finalPoints, unit: 'poin' }));
    }
    if (tab === 'TAHFIDZ') {
      const m = scoreBySantri('TAHFIDZ');
      return [...santri]
        .map((s) => ({ id: s.id, title: s.fullName, sub: `${s.tahfidzProgressJuz || 0} Juz · ${s.halaqahGroup || '-'}`, score: (m.get(s.id) || 0) + (s.tahfidzProgressJuz || 0), unit: 'skor' }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
    }
    if (tab === 'DISIPLIN' || tab === 'AKHLAK' || tab === 'AKADEMIK' || tab === 'PEDULI') {
      const grp = tab === 'DISIPLIN' ? 'IBADAH' : tab === 'PEDULI' ? 'KEBERSIHAN' : tab;
      const m = scoreBySantri(grp);
      return [...santri]
        .map((s) => ({ id: s.id, title: s.fullName, sub: `${s.kelasName} · ${s.asramaName}`, score: m.get(s.id) || 0, unit: 'poin' }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
    }
    if (tab === 'KELAS') {
      const m = new Map<string, number>();
      santri.forEach((s) => m.set(s.kelasName, (m.get(s.kelasName) || 0) + s.totalReward));
      return Array.from(m.entries())
        .map(([name, score]) => ({ id: name, title: name, sub: 'Akumulasi reward rombel', score, unit: 'poin' }))
        .sort((a, b) => b.score - a.score);
    }
    if (tab === 'KAMAR') {
      const m = new Map<string, number>();
      santri.forEach((s) => {
        const key = `${s.asramaName} · Kamar ${s.kamarNumber || '-'}`;
        m.set(key, (m.get(key) || 0) + s.totalReward);
      });
      return Array.from(m.entries())
        .map(([name, score]) => ({ id: name, title: name, sub: 'Akumulasi poin kebersihan & prestasi', score, unit: 'poin' }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
    }
    const m = new Map<string, number>();
    santri.forEach((s) => {
      const key = s.halaqahGroup || 'Halaqah Umum';
      m.set(key, (m.get(key) || 0) + (s.tahfidzProgressJuz || 0));
    });
    return Array.from(m.entries())
      .map(([name, score]) => ({ id: name, title: name, sub: 'Total capaian juz kelompok', score, unit: 'juz' }))
      .sort((a, b) => b.score - a.score);
  }, [santri, rewards, tab]);

  const handleNominate = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((i) => i.id === santriId);
    const label = recipientLabel.trim() || (s ? `${s.fullName} (${s.kelasName})` : '');
    if (!label) return;
    setSaving(true);
    try {
      await saveAward(
        {
          program,
          santriId: s?.id || '',
          santriName: s?.fullName || '',
          santriUid: s?.santriUid || '',
          waliUid: s?.waliUid || '',
          recipientLabel: label,
          period,
          teamScore,
          reason,
          status: 'NOMINASI',
          nominatedByName: actor.displayName,
        },
        actor
      );
      setModalOpen(false);
      setRecipientLabel('');
      setReason('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleApproveAndIssue = async (a: AwardEntry, nextStatus: 'DISETUJUI' | 'DITERBITKAN') => {
    const certNum = a.certificateNumber || `SCMS/LQBS/${new Date().getFullYear()}/${String(Math.floor(Math.random() * 900) + 100)}`;
    await saveAward(
      {
        ...a,
        status: nextStatus,
        certificateNumber: nextStatus === 'DITERBITKAN' ? certNum : a.certificateNumber,
        approvedByName: settings.headmasterName || actor.displayName,
        issuedDate: new Date().toISOString().slice(0, 10),
      },
      actor,
      a.id,
      a.createdAt
    );
    await onRefresh();
  };

  const tabs: { id: LeaderTab; label: string }[] = [
    { id: 'KESELURUHAN', label: 'Keseluruhan' },
    { id: 'TAHFIDZ', label: 'Tahfidz' },
    { id: 'DISIPLIN', label: 'Disiplin' },
    { id: 'AKHLAK', label: 'Akhlak' },
    { id: 'AKADEMIK', label: 'Akademik' },
    { id: 'PEDULI', label: 'Peduli' },
    { id: 'KAMAR', label: 'Kamar Terbersih' },
    { id: 'KELAS', label: 'Kelas Terbaik' },
    { id: 'HALAQAH', label: 'Kelompok' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Leaderboard Prestasi &amp; Program Penghargaan</h2>
          <p className="text-sm text-slate-600">
            Menampilkan capaian positif untuk menginspirasi, bukan mempermalukan santri dengan poin rendah.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            {['Harian', 'Mingguan', 'Bulanan', 'Semester', 'Tahunan'].map((p) => (
              <option key={p} value={p}>Periode: {p}</option>
            ))}
          </select>
          {canNominate && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajukan Nominasi
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Belum ada data prestasi pada kategori ini.</p>
          ) : (
            rows.map((r, idx) => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <span className={`w-7 text-center font-mono text-sm font-bold tabular-nums shrink-0 ${idx < 3 ? 'text-amber-700' : 'text-slate-400'}`}>
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{r.title}</p>
                    <p className="text-xs text-slate-500 truncate">{r.sub}</p>
                  </div>
                </div>
                <span className="text-sm font-mono font-bold text-emerald-800 tabular-nums shrink-0">
                  {r.score} {r.unit}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Automated Awards & Certificate Archive */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-700" />
          <h3 className="text-lg font-bold text-slate-900">Nominasi &amp; Arsip Piagam Penghargaan</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {awards.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Belum ada nominasi penghargaan periode ini.
            </div>
          ) : (
            awards.map((a) => (
              <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-amber-800">{a.period}</span>
                    <span className="font-semibold text-emerald-800">{a.status}</span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900">{a.program}</h4>
                  <p className="text-sm font-medium text-emerald-900 mt-1">{a.recipientLabel}</p>
                  {a.reason && <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{a.reason}</p>}
                  {a.certificateNumber && (
                    <p className="text-[11px] font-mono text-slate-500 mt-2">No. {a.certificateNumber}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  {canApprove && a.status === 'NOMINASI' && (
                    <button
                      onClick={() => handleApproveAndIssue(a, 'DISETUJUI')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-50 text-emerald-900 rounded-lg cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Setujui
                    </button>
                  )}
                  {canApprove && a.status === 'DISETUJUI' && (
                    <button
                      onClick={() => handleApproveAndIssue(a, 'DITERBITKAN')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#064E3B] text-white rounded-lg cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" />
                      Terbitkan Piagam
                    </button>
                  )}
                  {a.status === 'DITERBITKAN' && (
                    <button
                      onClick={() => generateAwardCertificatePdf(a, settings)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#FBF6E9] border border-amber-300 text-amber-900 rounded-lg cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Unduh Piagam PDF
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Ajukan Nominasi Penghargaan</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleNominate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Program Penghargaan *</label>
                <select value={program} onChange={(e) => setProgram(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  {AWARD_PROGRAMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Pilih Santri (atau isi label kamar/kelompok di bawah)</label>
                <select value={santriId} onChange={(e) => setSantriId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="">-- Santri / Kelompok --</option>
                  {santri.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName} ({s.kelasName})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Label Penerima Piagam</label>
                <input value={recipientLabel} onChange={(e) => setRecipientLabel(e.target.value)} placeholder="Contoh: Kamar 101 Asrama Al-Fatih" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Skor Penilaian Tim (0–100)</label>
                <input type="number" min={0} max={100} value={teamScore} onChange={(e) => setTeamScore(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Alasan / Capaian Utama</label>
                <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-[#064E3B] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60">
                  {saving ? 'Menyimpan...' : 'Kirim Nominasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
