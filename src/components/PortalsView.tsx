import React, { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Printer, Send } from 'lucide-react';
import {
  AwardEntry,
  CoachingEntry,
  formatShortDate,
  PointTransaction,
  RewardEntry,
  SantriRecord,
  SEVERITY_LABELS,
  SystemSettings,
  TIER_META,
  UserProfile,
  VIOLATION_STATUS_LABELS,
  ViolationEntry,
} from '../types';
import { createClarification, updateReflectionJournal } from '../services/dataService';
import { generateAwardCertificatePdf } from '../services/exportService';

interface PortalsViewProps {
  mode: 'wali' | 'santri';
  santri: SantriRecord[];
  rewards: RewardEntry[];
  violations: ViolationEntry[];
  transactions: PointTransaction[];
  coaching: CoachingEntry[];
  awards: AwardEntry[];
  actor: UserProfile;
  settings: SystemSettings;
  isPreviewMode: boolean;
  onRefresh: () => Promise<void>;
}

const ISLAMIC_QUOTES = [
  'Sesungguhnya orang yang paling mulia di antara kalian di sisi Allah ialah orang yang paling bertakwa. (QS. Al-Hujurat: 13)',
  'Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lainnya.',
  'Setiap langkah kecil menuju kedisiplinan dan kejujuran hari ini adalah pondasi akhlak mulia esok hari.',
];

export const PortalsView: React.FC<PortalsViewProps> = ({
  mode,
  santri,
  rewards,
  violations,
  transactions,
  coaching,
  awards,
  actor,
  settings,
  isPreviewMode,
  onRefresh,
}) => {
  const availableSantri = useMemo(() => {
    if (isPreviewMode || actor.role === 'SUPERADMIN' || actor.role === 'PIMPINAN') return santri;
    return santri.filter((s) => (mode === 'wali' ? s.waliUid === actor.uid : s.santriUid === actor.uid));
  }, [santri, actor, mode, isPreviewMode]);

  const [selectedId, setSelectedId] = useState(availableSantri[0]?.id || '');
  const current = availableSantri.find((s) => s.id === selectedId) || availableSantri[0];
  const [reflectionDraft, setReflectionDraft] = useState('');
  const [appealViolationId, setAppealViolationId] = useState('');
  const [appealText, setAppealText] = useState('');
  const [feedback, setFeedback] = useState('');

  if (!current) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <h3 className="text-base font-bold text-slate-900">
          {mode === 'wali' ? 'Belum Ada Data Anak Terhubung' : 'Belum Ada Profil Santri Terhubung'}
        </h3>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Hubungi Admin Kesiswaan untuk menautkan UID akun Anda ({actor.uid}) ke data induk santri.
        </p>
      </div>
    );
  }

  const sRewards = rewards.filter((r) => r.santriId === current.id);
  const sViolations = violations.filter((v) => v.santriId === current.id);
  const sCoaching = coaching.filter((c) => c.santriId === current.id && (mode === 'santri' || c.sharedWithParent));
  const sAwards = awards.filter((a) => a.santriId === current.id && a.status === 'DITERBITKAN');
  const sTx = transactions.filter((t) => t.santriId === current.id).slice().reverse();

  const chartData = sTx.map((t) => ({
    label: formatShortDate(t.createdAt),
    saldo: t.balanceAfter,
  }));

  const handleSaveReflection = async (coachId: string) => {
    if (!reflectionDraft.trim()) return;
    await updateReflectionJournal(coachId, reflectionDraft.trim());
    setReflectionDraft('');
    setFeedback('Jurnal refleksi berhasil disimpan.');
    await onRefresh();
  };

  const handleSendClarification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealViolationId || !appealText.trim()) return;
    await createClarification(
      {
        violationId: appealViolationId,
        santriId: current.id,
        santriName: current.fullName,
        santriUid: current.santriUid || '',
        waliUid: current.waliUid || '',
        type: mode === 'santri' ? 'BANDING' : 'KLARIFIKASI',
        authorUid: actor.uid,
        authorName: actor.displayName,
        authorRole: actor.role,
        message: appealText.trim(),
      },
      actor
    );
    setAppealText('');
    setAppealViolationId('');
    setFeedback(mode === 'santri' ? 'Pengajuan klarifikasi / banding berhasil dikirim.' : 'Tanggapan wali santri berhasil dikirim.');
    await onRefresh();
  };

  const quote = ISLAMIC_QUOTES[new Date().getDate() % ISLAMIC_QUOTES.length];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {mode === 'wali' ? 'Portal Wali Santri' : 'Portal Pribadi Santri'}
          </h2>
          <p className="text-sm text-slate-600">
            {mode === 'wali'
              ? 'Pantau capaian prestasi, kedisiplinan, dan catatan pembinaan yang dibagikan sekolah.'
              : 'Lihat perkembangan karakter, target perbaikan diri, dan penghargaan yang diraih.'}
          </p>
        </div>
        {availableSantri.length > 1 && (
          <select
            value={current.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {availableSantri.map((s) => (
              <option key={s.id} value={s.id}>{s.fullName} ({s.kelasName})</option>
            ))}
          </select>
        )}
      </div>

      {/* Positive Islamic Motivation Banner */}
      <div className="bg-[#063A2C] text-white rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-300 mb-1">
            {current.kelasName} · {current.asramaName} · {current.halaqahGroup || 'Halaqah Qur’an'}
          </p>
          <h3 className="text-2xl font-bold">{current.fullName}</h3>
          <p className="text-xs text-emerald-100/90 mt-2 italic max-w-2xl">&ldquo;{quote}&rdquo;</p>
        </div>
        <div className="flex items-center gap-6 shrink-0 border-t md:border-t-0 md:border-l border-white/15 pt-4 md:pt-0 md:pl-6">
          <div>
            <p className="text-[11px] text-emerald-200">Poin Akhir</p>
            <p className="text-3xl font-bold font-mono text-amber-300 tabular-nums">{current.finalPoints}</p>
          </div>
          <div>
            <p className="text-[11px] text-emerald-200">Status</p>
            <p className="text-lg font-bold text-white">{TIER_META[current.tier].label}</p>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total Reward</p>
          <p className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1">+{current.totalReward}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Pelanggaran Terverifikasi</p>
          <p className="text-2xl font-bold font-mono text-rose-700 tabular-nums mt-1">-{current.totalViolation}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Capaian Tahfidz</p>
          <p className="text-2xl font-bold font-mono text-amber-700 tabular-nums mt-1">{current.tahfidzProgressJuz || 0} Juz</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Piagam Penghargaan</p>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">{sAwards.length}</p>
        </div>
      </div>

      {/* Points Progress Chart */}
      {chartData.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Grafik Perkembangan Poin</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Area type="monotone" dataKey="saldo" name="Poin Akhir" stroke="#064E3B" fill="#D1FAE5" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Rewards & Violations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Riwayat Prestasi &amp; Reward</h3>
          <div className="divide-y divide-slate-100">
            {sRewards.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Belum ada catatan reward.</p>
            ) : (
              sRewards.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{r.categoryName}</p>
                    <p className="text-slate-500">{formatShortDate(r.eventDate)} · {r.status}</p>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">+{r.points}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Catatan Kedisiplinan</h3>
          <div className="divide-y divide-slate-100">
            {sViolations.length === 0 ? (
              <p className="text-xs text-emerald-700 py-4">Alhamdulillah, tidak ada catatan pelanggaran.</p>
            ) : (
              sViolations.map((v) => (
                <div key={v.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{v.categoryName}</p>
                    <p className="text-slate-500">
                      {SEVERITY_LABELS[v.severity]} · {formatShortDate(v.eventDate)} · {VIOLATION_STATUS_LABELS[v.status]}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-rose-700 tabular-nums">{v.points}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Coaching & Certificates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Target Perbaikan &amp; Pembinaan</h3>
          {sCoaching.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">Tidak ada program pembinaan aktif yang dibagikan.</p>
          ) : (
            sCoaching.map((c) => (
              <div key={c.id} className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                <p className="font-semibold text-emerald-900">Tahap {c.stage}: {c.stageLabel}</p>
                <p className="text-slate-700"><strong>Target:</strong> {c.behaviorTarget}</p>
                <p className="text-slate-500">Evaluasi: {c.evaluationDate ? formatShortDate(c.evaluationDate) : 'Menunggu jadwal'}</p>
                {c.reflectionJournal && (
                  <p className="bg-emerald-50 rounded-lg p-2 text-emerald-900">{c.reflectionJournal}</p>
                )}
                {mode === 'santri' && (
                  <div className="flex gap-2 pt-1">
                    <input
                      value={reflectionDraft}
                      onChange={(e) => setReflectionDraft(e.target.value)}
                      placeholder="Tulis jurnal refleksi diri..."
                      className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                    <button
                      onClick={() => handleSaveReflection(c.id)}
                      className="px-3 py-1.5 bg-[#064E3B] text-white rounded-lg text-xs font-medium cursor-pointer"
                    >
                      Simpan
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Piagam Penghargaan</h3>
            {sAwards.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada piagam diterbitkan.</p>
            ) : (
              sAwards.map((a) => (
                <div key={a.id} className="py-2 flex items-center justify-between gap-2 border-b border-slate-100 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{a.program}</p>
                    <p className="text-slate-500">{a.period} · {a.certificateNumber}</p>
                  </div>
                  <button
                    onClick={() => generateAwardCertificatePdf(a, settings)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FBF6E9] border border-amber-300 text-amber-900 rounded cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF
                  </button>
                </div>
              ))
            )}
          </div>

          {sViolations.length > 0 && (
            <form onSubmit={handleSendClarification} className="border-t border-slate-100 pt-4 space-y-2">
              <h4 className="text-xs font-bold text-slate-900">
                {mode === 'santri' ? 'Ajukan Klarifikasi / Banding' : 'Tanggapan Wali Santri'}
              </h4>
              <select
                required
                value={appealViolationId}
                onChange={(e) => setAppealViolationId(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="">-- Pilih laporan --</option>
                {sViolations.map((v) => (
                  <option key={v.id} value={v.id}>{v.categoryName} ({formatShortDate(v.eventDate)})</option>
                ))}
              </select>
              <textarea
                required
                rows={2}
                value={appealText}
                onChange={(e) => setAppealText(e.target.value)}
                placeholder="Tuliskan penjelasan atau tanggapan Anda secara santun..."
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#064E3B] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim {mode === 'santri' ? 'Klarifikasi' : 'Tanggapan'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
