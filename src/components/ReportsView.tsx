import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  CoachingEntry,
  formatShortDate,
  RewardEntry,
  SantriRecord,
  SEVERITY_LABELS,
  SystemSettings,
  TIER_META,
  ViolationEntry,
} from '../types';
import { exportTableToPdf, exportToExcel } from '../services/exportService';

interface ReportsViewProps {
  santri: SantriRecord[];
  rewards: RewardEntry[];
  violations: ViolationEntry[];
  coaching: CoachingEntry[];
  settings: SystemSettings;
}

type ReportType =
  | 'REKAP_POIN'
  | 'REKAP_REWARD'
  | 'REKAP_PELANGGARAN'
  | 'KARAKTER'
  | 'AKADEMIK'
  | 'TAHFIDZ'
  | 'KEDISIPLINAN'
  | 'PEMBINAAN'
  | 'PER_KELAS'
  | 'PER_ASRAMA'
  | 'PER_MUSYRIF'
  | 'SANTRI_TELADAN';

const REPORT_LABELS: Record<ReportType, string> = {
  REKAP_POIN: 'Rekap Poin Akhir Santri',
  REKAP_REWARD: 'Rekap Reward Seluruh Santri',
  REKAP_PELANGGARAN: 'Rekap Pelanggaran',
  KARAKTER: 'Perkembangan Karakter',
  AKADEMIK: 'Prestasi Akademik',
  TAHFIDZ: 'Capaian Tahfidz',
  KEDISIPLINAN: 'Laporan Kedisiplinan',
  PEMBINAAN: 'Laporan Pembinaan',
  PER_KELAS: 'Rekap per Kelas',
  PER_ASRAMA: 'Rekap per Asrama',
  PER_MUSYRIF: 'Rekap per Musyrif',
  SANTRI_TELADAN: 'Laporan Santri Teladan',
};

export const ReportsView: React.FC<ReportsViewProps> = ({
  santri,
  rewards,
  violations,
  coaching,
  settings,
}) => {
  const [type, setType] = useState<ReportType>('REKAP_POIN');
  const [kelas, setKelas] = useState('');
  const [asrama, setAsrama] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const kelasOpts = useMemo(() => Array.from(new Set(santri.map((s) => s.kelasName))).sort(), [santri]);
  const asramaOpts = useMemo(() => Array.from(new Set(santri.map((s) => s.asramaName))).sort(), [santri]);

  const fSantri = useMemo(
    () => santri.filter((s) => (!kelas || s.kelasName === kelas) && (!asrama || s.asramaName === asrama)),
    [santri, kelas, asrama]
  );

  const inRange = (d?: string) => {
    if (!d) return true;
    const day = d.slice(0, 10);
    if (dateFrom && day < dateFrom) return false;
    if (dateTo && day > dateTo) return false;
    return true;
  };

  const reportData = useMemo((): { columns: string[]; rows: (string | number)[][] } => {
    switch (type) {
      case 'REKAP_REWARD':
      case 'AKADEMIK': {
        const list = rewards.filter((r) => {
          if (type === 'AKADEMIK' && r.categoryGroup !== 'AKADEMIK') return false;
          if (kelas && r.santriKelas !== kelas) return false;
          if (asrama && r.santriAsrama !== asrama) return false;
          return inRange(r.eventDate);
        });
        return {
          columns: ['Tanggal', 'Santri', 'Kelas', 'Kategori', 'Bentuk Reward', 'Poin', 'Status'],
          rows: list.map((r) => [formatShortDate(r.eventDate), r.santriName, r.santriKelas || '-', r.categoryGroup, r.categoryName, `+${r.points}`, r.status]),
        };
      }
      case 'REKAP_PELANGGARAN':
      case 'KEDISIPLINAN': {
        const list = violations.filter((v) => {
          if (kelas && v.santriKelas !== kelas) return false;
          if (asrama && v.santriAsrama !== asrama) return false;
          return inRange(v.eventDate);
        });
        return {
          columns: ['Tanggal', 'Santri', 'Kelas', 'Tingkat', 'Pelanggaran', 'Poin', 'Status'],
          rows: list.map((v) => [formatShortDate(v.eventDate), v.santriName, v.santriKelas || '-', SEVERITY_LABELS[v.severity], v.categoryName, v.points, v.status]),
        };
      }
      case 'PEMBINAAN':
        return {
          columns: ['Tanggal', 'Santri', 'Tahap', 'Target Perilaku', 'Pembina', 'Status'],
          rows: coaching.filter((c) => inRange(c.coachingDate)).map((c) => [formatShortDate(c.coachingDate), c.santriName, `Tahap ${c.stage}: ${c.stageLabel}`, c.behaviorTarget, c.coachName, c.status]),
        };
      case 'TAHFIDZ':
        return {
          columns: ['NIS', 'Nama Santri', 'Kelas', 'Halaqah', 'Capaian (Juz)', 'Poin Reward'],
          rows: [...fSantri].sort((a, b) => (b.tahfidzProgressJuz || 0) - (a.tahfidzProgressJuz || 0)).map((s) => [s.nis, s.fullName, s.kelasName, s.halaqahGroup || '-', s.tahfidzProgressJuz || 0, s.totalReward]),
        };
      case 'PER_KELAS':
      case 'PER_ASRAMA':
      case 'PER_MUSYRIF': {
        const map = new Map<string, { count: number; reward: number; violation: number }>();
        fSantri.forEach((s) => {
          const key = type === 'PER_KELAS' ? s.kelasName : type === 'PER_ASRAMA' ? s.asramaName : s.musyrifName || 'Belum Ditentukan';
          const cur = map.get(key) || { count: 0, reward: 0, violation: 0 };
          cur.count += 1;
          cur.reward += s.totalReward;
          cur.violation += s.totalViolation;
          map.set(key, cur);
        });
        const label = type === 'PER_KELAS' ? 'Kelas' : type === 'PER_ASRAMA' ? 'Asrama' : 'Musyrif/Musyrifah';
        return {
          columns: [label, 'Jumlah Santri', 'Total Reward', 'Total Pelanggaran', 'Skor Bersih'],
          rows: Array.from(map.entries()).map(([k, v]) => [k, v.count, `+${v.reward}`, `-${v.violation}`, v.reward - v.violation]),
        };
      }
      case 'SANTRI_TELADAN':
        return {
          columns: ['Peringkat', 'NIS', 'Nama Santri', 'Kelas', 'Asrama', 'Poin Akhir', 'Status'],
          rows: [...fSantri].sort((a, b) => b.finalPoints - a.finalPoints).slice(0, 15).map((s, idx) => [idx + 1, s.nis, s.fullName, s.kelasName, s.asramaName, s.finalPoints, TIER_META[s.tier].label]),
        };
      default:
        return {
          columns: ['NIS', 'Nama Santri', 'Kelas', 'Jurusan', 'Asrama', 'Reward', 'Pelanggaran', 'Poin Akhir', 'Status'],
          rows: fSantri.map((s) => [s.nis, s.fullName, s.kelasName, s.jurusan, s.asramaName, `+${s.totalReward}`, `-${s.totalViolation}`, s.finalPoints, TIER_META[s.tier].label]),
        };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, fSantri, rewards, violations, coaching, kelas, asrama, dateFrom, dateTo]);

  const handleExcel = () => {
    const objRows = reportData.rows.map((r) => {
      const obj: Record<string, unknown> = {};
      reportData.columns.forEach((col, i) => {
        obj[col] = r[i];
      });
      return obj;
    });
    exportToExcel(`Laporan_${type}`, objRows, REPORT_LABELS[type].slice(0, 30));
  };

  const handlePdf = () => {
    exportTableToPdf(
      REPORT_LABELS[type],
      `TA ${settings.activeAcademicYear} (${settings.activeSemester}) · Kelas: ${kelas || 'Semua'} · Asrama: ${asrama || 'Semua'}`,
      reportData.columns,
      reportData.rows,
      `Laporan_${type}_SCMS`,
      settings
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Laporan &amp; Analisis Karakter</h2>
          <p className="text-sm text-slate-600">
            Filter berdasarkan periode, kelas, dan asrama lalu ekspor langsung ke format Excel atau PDF resmi.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 rounded-lg cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Unduh Excel
          </button>
          <button
            onClick={handlePdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <select value={type} onChange={(e) => setType(e.target.value as ReportType)} className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white">
          {(Object.keys(REPORT_LABELS) as ReportType[]).map((k) => (
            <option key={k} value={k}>{REPORT_LABELS[k]}</option>
          ))}
        </select>
        <select value={kelas} onChange={(e) => setKelas(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
          <option value="">Semua Kelas</option>
          {kelasOpts.map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </select>
        <select value={asrama} onChange={(e) => setAsrama(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
          <option value="">Semua Asrama</option>
          {asramaOpts.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
      </div>

      {/* Preview Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">{REPORT_LABELS[type]}</h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">{reportData.rows.length} baris</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                {reportData.columns.map((c) => (
                  <th key={c} className="py-3 px-4 whitespace-nowrap">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportData.columns.length} className="py-10 text-center text-slate-500">
                    Tidak ada data untuk filter laporan ini.
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    {row.map((cell, ci) => (
                      <td key={ci} className="py-2.5 px-4 text-slate-800 whitespace-nowrap tabular-nums">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
