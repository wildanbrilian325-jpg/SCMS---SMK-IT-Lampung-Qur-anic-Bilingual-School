import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, Plus, Trophy } from 'lucide-react';
import {
  AwardEntry,
  CoachingEntry,
  formatShortDate,
  NavPage,
  RewardEntry,
  SantriRecord,
  SEVERITY_LABELS,
  TIER_META,
  UserRole,
  ViolationEntry,
} from '../types';

interface DashboardViewProps {
  santri: SantriRecord[];
  rewards: RewardEntry[];
  violations: ViolationEntry[];
  coaching: CoachingEntry[];
  awards: AwardEntry[];
  effectiveRole: UserRole;
  seeded: boolean;
  seeding: boolean;
  onSeedData: () => void;
  onNavigate: (page: NavPage) => void;
}

const CHART_COLORS = ['#064E3B', '#C5962C', '#059669', '#1D4ED8', '#64748B', '#BE123C'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  santri,
  rewards,
  violations,
  coaching,
  awards,
  effectiveRole,
  seeded,
  seeding,
  onSeedData,
  onNavigate,
}) => {
  const monthPrefix = new Date().toISOString().slice(0, 7);

  const stats = useMemo(() => {
    const activeSantri = santri.filter((s) => s.status === 'AKTIF');
    const rewardsThisMonth = rewards.filter((r) => r.eventDate?.startsWith(monthPrefix) || r.createdAt?.startsWith(monthPrefix));
    const violationsThisMonth = violations.filter((v) => v.eventDate?.startsWith(monthPrefix) || v.createdAt?.startsWith(monthPrefix));
    const totalPrestasiPoin = rewards.filter((r) => r.status === 'DISETUJUI').reduce((acc, r) => acc + r.points, 0);
    const goldCount = activeSantri.filter((s) => s.tier === 'GOLD').length;
    const silverCount = activeSantri.filter((s) => s.tier === 'SILVER').length;
    const greenCount = activeSantri.filter((s) => s.tier === 'GREEN').length;
    const blueCount = activeSantri.filter((s) => s.tier === 'BLUE').length;
    const pembinaanCount = activeSantri.filter((s) => s.tier === 'PEMBINAAN').length;
    const pendingVerify =
      rewards.filter((r) => r.status === 'PENDING').length +
      violations.filter((v) => ['PENDING', 'MENUNGGU_KLARIFIKASI', 'DALAM_VERIFIKASI'].includes(v.status)).length;
    const activeCoaching = coaching.filter((c) => c.status !== 'SELESAI').length;
    const issuedAwards = awards.filter((a) => a.status === 'DITERBITKAN').length;

    return {
      activeSantri: activeSantri.length,
      rewardsThisMonth: rewardsThisMonth.length,
      violationsThisMonth: violationsThisMonth.length,
      totalPrestasiPoin,
      goldCount,
      silverCount,
      greenCount,
      blueCount,
      pembinaanCount,
      pendingVerify,
      activeCoaching,
      issuedAwards,
    };
  }, [santri, rewards, violations, coaching, awards, monthPrefix]);

  // Monthly Reward vs Violation chart
  const monthlyData = useMemo(() => {
    const map = new Map<string, { label: string; reward: number; pelanggaran: number; karakter: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('id-ID', { month: 'short' });
      map.set(key, { label, reward: 0, pelanggaran: 0, karakter: 0 });
    }
    rewards.forEach((r) => {
      const k = (r.eventDate || r.createdAt || '').slice(0, 7);
      const row = map.get(k);
      if (row) {
        row.reward += r.points;
        row.karakter = row.reward - row.pelanggaran;
      }
    });
    violations.forEach((v) => {
      const k = (v.eventDate || v.createdAt || '').slice(0, 7);
      const row = map.get(k);
      if (row) {
        row.pelanggaran += Math.abs(v.points);
        row.karakter = row.reward - row.pelanggaran;
      }
    });
    return Array.from(map.values());
  }, [rewards, violations]);

  // Achievement by Class
  const classData = useMemo(() => {
    const map = new Map<string, number>();
    santri.forEach((s) => {
      map.set(s.kelasName, (map.get(s.kelasName) || 0) + s.totalReward);
    });
    return Array.from(map.entries())
      .map(([name, poin]) => ({ name, poin }))
      .sort((a, b) => b.poin - a.poin)
      .slice(0, 8);
  }, [santri]);

  // Achievement by Dormitory
  const dormData = useMemo(() => {
    const map = new Map<string, number>();
    santri.forEach((s) => {
      map.set(s.asramaName, (map.get(s.asramaName) || 0) + s.totalReward);
    });
    return Array.from(map.entries()).map(([name, poin]) => ({ name, poin }));
  }, [santri]);

  // Violation categories breakdown
  const violationSeverityData = useMemo(() => {
    const counts: Record<string, number> = { RINGAN: 0, SEDANG: 0, BERAT: 0 };
    violations.forEach((v) => {
      counts[v.severity] = (counts[v.severity] || 0) + 1;
    });
    return Object.entries(counts).map(([k, value]) => ({
      name: SEVERITY_LABELS[k as keyof typeof SEVERITY_LABELS] || k,
      value,
    }));
  }, [violations]);

  // Character Tier distribution
  const tierData = useMemo(() => {
    return (['GOLD', 'SILVER', 'GREEN', 'BLUE', 'REGULAR', 'PEMBINAAN'] as const).map((tier) => ({
      name: TIER_META[tier].label,
      value: santri.filter((s) => s.tier === tier).length,
      color: TIER_META[tier].chartColor,
    }));
  }, [santri]);

  // Top Santri points progression comparison
  const topSantri = useMemo(() => {
    return [...santri].sort((a, b) => b.finalPoints - a.finalPoints).slice(0, 5);
  }, [santri]);

  const kpiCards = [
    { label: 'Santri Aktif', value: stats.activeSantri, sub: 'Terdaftar aktif' },
    { label: 'Reward Bulan Ini', value: stats.rewardsThisMonth, sub: 'Laporan apresiasi' },
    { label: 'Pelanggaran Bulan Ini', value: stats.violationsThisMonth, sub: 'Tercatat sistem' },
    { label: 'Total Poin Prestasi', value: stats.totalPrestasiPoin, sub: 'Reward terverifikasi' },
    { label: 'Kategori Gold', value: stats.goldCount, sub: '≥ 100 poin' },
    { label: 'Kategori Silver', value: stats.silverCount, sub: '75–99 poin' },
    { label: 'Kategori Green', value: stats.greenCount, sub: '50–74 poin' },
    { label: 'Kategori Blue', value: stats.blueCount, sub: '25–49 poin' },
    { label: 'Dalam Pembinaan', value: stats.pembinaanCount, sub: 'Poin di bawah 0' },
    { label: 'Menunggu Verifikasi', value: stats.pendingVerify, sub: 'Perlu ditinjau' },
    { label: 'Pembinaan Berjalan', value: stats.activeCoaching, sub: 'Belum selesai' },
    { label: 'Piagam Diterbitkan', value: stats.issuedAwards, sub: 'Arsip penghargaan' },
  ];

  return (
    <div className="space-y-8">
      {/* Seed Prompt for empty database (Superadmin only) */}
      {!seeded && santri.length === 0 && effectiveRole === 'SUPERADMIN' && (
        <div className="bg-white border border-amber-300/70 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Inisialisasi Data Awal Sekolah</h3>
            <p className="text-sm text-slate-600 mt-1">
              Database masih kosong. Muat paket data awal (kategori reward &amp; pelanggaran sesuai
              standar pesantren, kelas, asrama, dan 8 santri contoh) untuk mulai menggunakan SCMS.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedData}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#064E3B] hover:bg-[#063A2C] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Memuat Data...' : 'Muat Data Awal SCMS'}
          </button>
        </div>
      )}

      {/* Quick Actions Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Ringkasan Karakter Santri</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Indikator poin bersifat pembinaan positif dan berorientasi pada perbaikan akhlakul karimah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('rewards')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Catat Reward
          </button>
          <button
            onClick={() => onNavigate('violations')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Laporkan Kedisiplinan
          </button>
          <button
            onClick={() => onNavigate('leaderboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FBF6E9] border border-amber-300/80 hover:bg-amber-100/70 text-amber-900 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
            Santri Teladan
          </button>
        </div>
      </div>

      {/* 12 KPI Grid (Flat hairline panels, zero nested boxes, tabular numerals) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {kpiCards.map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500 truncate">{k.label}</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1.5">
              {k.value}
            </p>
            <p className="text-[11px] text-slate-400 mt-1 truncate">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Monthly Reward vs Violation & Character Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Reward &amp; Pelanggaran per Bulan</h3>
            <p className="text-xs text-slate-500">Perbandingan total poin positif dan pelanggaran 6 bulan terakhir</p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="reward" name="Poin Reward" fill="#064E3B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pelanggaran" name="Poin Pelanggaran" fill="#BE123C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Sebaran Status Karakter</h3>
            <p className="text-xs text-slate-500">Proporsi santri berdasarkan rentang poin</p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={tierData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={84} paddingAngle={2}>
                  {tierData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Class, Dormitory, Character Net Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900">Perkembangan Karakter</h3>
          <p className="text-xs text-slate-500 mb-4">Selisih poin bersih bulanan</p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Area type="monotone" dataKey="karakter" name="Skor Bersih" stroke="#064E3B" fill="#D1FAE5" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900">Prestasi per Kelas</h3>
          <p className="text-xs text-slate-500 mb-4">Akumulasi poin reward per rombel</p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={72} tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="poin" name="Total Poin" fill="#C5962C" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900">Prestasi per Asrama</h3>
          <p className="text-xs text-slate-500 mb-4">Total poin positif lingkungan asrama</p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dormData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Line type="monotone" dataKey="poin" name="Poin Asrama" stroke="#059669" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 3: Violation Categories & Student Point Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900">Kategori Pelanggaran</h3>
          <p className="text-xs text-slate-500 mb-4">Distribusi laporan berdasarkan tingkat pelanggaran</p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={violationSeverityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="value" name="Jumlah Laporan" radius={[4, 4, 0, 0]}>
                  {violationSeverityData.map((_, i) => (
                    <Cell key={i} fill={i === 0 ? '#D97706' : i === 1 ? '#EA580C' : '#BE123C'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900">Perkembangan Poin Santri Teladan</h3>
          <p className="text-xs text-slate-500 mb-4">Lima capaian poin akhir tertinggi periode berjalan</p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSantri.map((s) => ({ name: s.fullName.split(' ').slice(0, 2).join(' '), poin: s.finalPoints }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="poin" name="Poin Akhir" radius={[4, 4, 0, 0]}>
                  {topSantri.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activities Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Reward Terbaru</h3>
            <button onClick={() => onNavigate('rewards')} className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer">
              Lihat Semua
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {rewards.slice(0, 5).length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Belum ada catatan reward.</p>
            ) : (
              rewards.slice(0, 5).map((r) => (
                <div key={r.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{r.santriName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {r.categoryName} · {formatShortDate(r.eventDate)}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums shrink-0">
                    +{r.points}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Pelanggaran &amp; Pembinaan Terbaru</h3>
            <button onClick={() => onNavigate('violations')} className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer">
              Kelola
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {violations.slice(0, 3).map((v) => (
              <div key={v.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{v.santriName}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {v.categoryName} · {v.status}
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-rose-700 tabular-nums shrink-0">
                  {v.points}
                </span>
              </div>
            ))}
            {coaching.slice(0, 2).map((c) => (
              <div key={c.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{c.santriName}</p>
                  <p className="text-xs text-slate-500 truncate">
                    Tahap {c.stage}: {c.stageLabel}
                  </p>
                </div>
                <span className="text-xs font-medium text-amber-700 shrink-0">Binaan</span>
              </div>
            ))}
            {violations.length === 0 && coaching.length === 0 && (
              <p className="text-xs text-slate-500 py-4">Belum ada laporan pelanggaran atau pembinaan.</p>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Santri Teladan &amp; Penghargaan</h3>
            <button onClick={() => onNavigate('leaderboard')} className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer">
              Leaderboard
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {topSantri.slice(0, 3).map((s, idx) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {idx + 1}. {s.fullName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {s.kelasName} · {TIER_META[s.tier].label}
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-amber-700 tabular-nums shrink-0">
                  {s.finalPoints} poin
                </span>
              </div>
            ))}
            {awards.slice(0, 2).map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{a.program}</p>
                  <p className="text-xs text-slate-500 truncate">{a.recipientLabel}</p>
                </div>
                <span className="text-xs font-medium text-emerald-700 shrink-0">{a.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
