import React, { useMemo, useRef, useState } from 'react';
import { Download, Eye, FileSpreadsheet, Pencil, Plus, Printer, Search, Trash2, Upload, X } from 'lucide-react';
import {
  calculateTier,
  canManageMasterRole,
  formatShortDate,
  PointTransaction,
  SantriRecord,
  SystemSettings,
  TIER_META,
  UserProfile,
  UserRole,
} from '../types';
import { deleteSantriRecord, saveSantri } from '../services/dataService';
import { exportTableToPdf, exportToExcel, generateSantriProfilePdf, parseExcelFile } from '../services/exportService';

interface SantriViewProps {
  santri: SantriRecord[];
  transactions: PointTransaction[];
  actor: UserProfile;
  effectiveRole: UserRole;
  settings: SystemSettings;
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: Omit<SantriRecord, 'id' | 'createdAt' | 'updatedAt'> = {
  nis: '',
  nisn: '',
  fullName: '',
  photoUrl: '',
  gender: 'L',
  birthPlace: '',
  birthDate: '',
  kelasName: 'X RPL A',
  jurusan: 'Rekayasa Perangkat Lunak',
  entryYear: new Date().getFullYear(),
  asramaName: 'Asrama Al-Fatih',
  blok: 'A',
  kamarNumber: '',
  waliName: '',
  waliWhatsapp: '',
  waliUid: '',
  musyrifName: '',
  musyrifUid: '',
  santriUid: '',
  halaqahGroup: '',
  tahfidzProgressJuz: 0,
  status: 'AKTIF',
  totalReward: 0,
  totalViolation: 0,
  finalPoints: 0,
  tier: 'REGULAR',
};

export const SantriView: React.FC<SantriViewProps> = ({
  santri,
  transactions,
  actor,
  effectiveRole,
  settings,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState('');
  const [filterJurusan, setFilterJurusan] = useState('');
  const [filterAsrama, setFilterAsrama] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SantriRecord | null>(null);
  const [detailSantri, setDetailSantri] = useState<SantriRecord | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const canManage = canManageMasterRole(effectiveRole);

  const kelasOpts = useMemo(() => Array.from(new Set(santri.map((s) => s.kelasName))).sort(), [santri]);
  const jurusanOpts = useMemo(() => Array.from(new Set(santri.map((s) => s.jurusan))).sort(), [santri]);
  const asramaOpts = useMemo(() => Array.from(new Set(santri.map((s) => s.asramaName))).sort(), [santri]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return santri.filter((s) => {
      if (filterKelas && s.kelasName !== filterKelas) return false;
      if (filterJurusan && s.jurusan !== filterJurusan) return false;
      if (filterAsrama && s.asramaName !== filterAsrama) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.asramaName.toLowerCase().includes(q)
      );
    });
  }, [santri, search, filterKelas, filterJurusan, filterAsrama]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (s: SantriRecord) => {
    setEditing(s);
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = s;
    setForm({ ...EMPTY_FORM, ...rest });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const now = new Date().toISOString();
      const finalPoints = Number(form.totalReward) - Number(form.totalViolation);
      await saveSantri(
        {
          ...form,
          finalPoints,
          tier: calculateTier(finalPoints, settings),
          createdAt: editing ? editing.createdAt : now,
          updatedAt: now,
        },
        actor,
        editing?.id
      );
      setModalOpen(false);
      setFeedback(editing ? 'Data santri berhasil diperbarui.' : 'Santri baru berhasil ditambahkan.');
      await onRefresh();
    } catch {
      setFeedback('Gagal menyimpan data santri. Periksa hak akses dan kelengkapan data.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: SantriRecord) => {
    if (!window.confirm(`Hapus data santri "${s.fullName}"?`)) return;
    await deleteSantriRecord(s.id, s.fullName, actor);
    setFeedback('Data santri telah dihapus.');
    await onRefresh();
  };

  const handleExportExcel = () => {
    exportToExcel(
      'Data_Induk_Santri_SCMS',
      filtered.map((s) => ({
        NIS: s.nis,
        NISN: s.nisn,
        Nama: s.fullName,
        JK: s.gender,
        Kelas: s.kelasName,
        Jurusan: s.jurusan,
        Asrama: s.asramaName,
        Blok: s.blok || '',
        Kamar: s.kamarNumber || '',
        Wali: s.waliName || '',
        WhatsApp_Wali: s.waliWhatsapp || '',
        Musyrif: s.musyrifName || '',
        Tahfidz_Juz: s.tahfidzProgressJuz || 0,
        Status: s.status,
        Reward: s.totalReward,
        Pelanggaran: s.totalViolation,
        Poin_Akhir: s.finalPoints,
        Tier: s.tier,
      })),
      'Master Santri'
    );
  };

  const handleExportPdf = () => {
    exportTableToPdf(
      'Data Induk Santri',
      `Total: ${filtered.length} santri · TA ${settings.activeAcademicYear} (${settings.activeSemester})`,
      ['NIS', 'Nama Lengkap', 'Kelas', 'Jurusan', 'Asrama', 'Wali', 'Reward', 'Pelang.', 'Poin', 'Status'],
      filtered.map((s) => [
        s.nis,
        s.fullName,
        s.kelasName,
        s.jurusan,
        s.asramaName,
        s.waliName || '-',
        `+${s.totalReward}`,
        `-${s.totalViolation}`,
        s.finalPoints,
        s.tier,
      ]),
      'Data_Induk_Santri_SCMS',
      settings
    );
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback('');
    try {
      const rows = await parseExcelFile(file);
      let imported = 0;
      const now = new Date().toISOString();
      for (const row of rows.slice(0, 50)) {
        const nis = String(row.NIS || row.nis || '').trim();
        const fullName = String(row.Nama || row.fullName || '').trim();
        if (!nis || !fullName) continue;
        await saveSantri(
          {
            ...EMPTY_FORM,
            nis,
            nisn: String(row.NISN || row.nisn || nis),
            fullName,
            gender: String(row.JK || row.gender || 'L').toUpperCase() === 'P' ? 'P' : 'L',
            kelasName: String(row.Kelas || row.kelasName || 'X RPL A'),
            jurusan: String(row.Jurusan || row.jurusan || 'Rekayasa Perangkat Lunak'),
            asramaName: String(row.Asrama || row.asramaName || 'Asrama Al-Fatih'),
            blok: String(row.Blok || row.blok || 'A'),
            kamarNumber: String(row.Kamar || row.kamarNumber || ''),
            waliName: String(row.Wali || row.waliName || ''),
            waliWhatsapp: String(row.WhatsApp_Wali || row.waliWhatsapp || ''),
            musyrifName: String(row.Musyrif || row.musyrifName || ''),
            createdAt: now,
            updatedAt: now,
          },
          actor
        );
        imported++;
      }
      setFeedback(`Berhasil mengimpor ${imported} data santri dari Excel.`);
      await onRefresh();
    } catch {
      setFeedback('Gagal membaca file Excel. Pastikan format kolom NIS, Nama, Kelas, Jurusan, Asrama.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Master Data Santri</h2>
          <p className="text-sm text-slate-600">
            Menampilkan {filtered.length} dari {santri.length} data induk santri
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <>
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImportExcel} className="hidden" />
              <button
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Impor Excel
              </button>
            </>
          )}
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Ekspor Excel
          </button>
          <button
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Cetak PDF
          </button>
          {canManage && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Santri
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIS, atau NISN..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
          />
        </div>
        <select
          value={filterKelas}
          onChange={(e) => setFilterKelas(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">Semua Kelas</option>
          {kelasOpts.map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </select>
        <select
          value={filterJurusan}
          onChange={(e) => setFilterJurusan(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">Semua Jurusan</option>
          {jurusanOpts.map((j) => (
            <option key={j} value={j}>{j}</option>
          ))}
        </select>
        <select
          value={filterAsrama}
          onChange={(e) => setFilterAsrama(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">Semua Asrama</option>
          {asramaOpts.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                <th className="py-3 px-4">NIS / NISN</th>
                <th className="py-3 px-4">Nama Santri</th>
                <th className="py-3 px-4">Kelas &amp; Jurusan</th>
                <th className="py-3 px-4">Asrama / Kamar</th>
                <th className="py-3 px-4">Wali Santri</th>
                <th className="py-3 px-4 text-right">Reward</th>
                <th className="py-3 px-4 text-right">Pelang.</th>
                <th className="py-3 px-4 text-right">Poin Akhir</th>
                <th className="py-3 px-4">Indikator</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500">
                    Tidak ada data santri yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {s.nis} · {s.nisn}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {s.fullName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {s.kelasName} · {s.jurusan}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {s.asramaName} · {s.blok || '-'}/{s.kamarNumber || '-'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {s.waliName || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                      +{s.totalReward}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-rose-700 tabular-nums">
                      -{s.totalViolation}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {s.finalPoints}
                    </td>
                    <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${TIER_META[s.tier].colorClass}`}>
                      {TIER_META[s.tier].label}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setDetailSantri(s)}
                          className="p-1.5 text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 rounded cursor-pointer"
                          title="Detail profil"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canManage && (
                          <button
                            onClick={() => openEdit(s)}
                            className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded cursor-pointer"
                            title="Edit data"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {effectiveRole === 'SUPERADMIN' && (
                          <button
                            onClick={() => handleDelete(s)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-slate-900">
                {editing ? 'Edit Data Santri' : 'Tambah Santri Baru'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="NIS" required>
                <input required value={form.nis} onChange={(e) => setForm({ ...form, nis: e.target.value })} className={inputCls} />
              </Field>
              <Field label="NISN" required>
                <input required value={form.nisn} onChange={(e) => setForm({ ...form, nisn: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Nama Lengkap" required className="sm:col-span-2">
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Jenis Kelamin">
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })} className={inputCls}>
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </Field>
              <Field label="Tahun Masuk">
                <input type="number" value={form.entryYear || 2026} onChange={(e) => setForm({ ...form, entryYear: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="Tempat Lahir">
                <input value={form.birthPlace || ''} onChange={(e) => setForm({ ...form, birthPlace: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Tanggal Lahir">
                <input type="date" value={form.birthDate || ''} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Kelas" required>
                <input required value={form.kelasName} onChange={(e) => setForm({ ...form, kelasName: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Jurusan / Program Keahlian" required>
                <input required value={form.jurusan} onChange={(e) => setForm({ ...form, jurusan: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Asrama" required>
                <input required value={form.asramaName} onChange={(e) => setForm({ ...form, asramaName: e.target.value })} className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Blok">
                  <input value={form.blok || ''} onChange={(e) => setForm({ ...form, blok: e.target.value })} className={inputCls} />
                </Field>
                <Field label="No. Kamar">
                  <input value={form.kamarNumber || ''} onChange={(e) => setForm({ ...form, kamarNumber: e.target.value })} className={inputCls} />
                </Field>
              </div>
              <Field label="Nama Wali Santri">
                <input value={form.waliName || ''} onChange={(e) => setForm({ ...form, waliName: e.target.value })} className={inputCls} />
              </Field>
              <Field label="No. WhatsApp Wali">
                <input value={form.waliWhatsapp || ''} onChange={(e) => setForm({ ...form, waliWhatsapp: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Nama Musyrif / Musyrifah">
                <input value={form.musyrifName || ''} onChange={(e) => setForm({ ...form, musyrifName: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Kelompok Halaqah">
                <input value={form.halaqahGroup || ''} onChange={(e) => setForm({ ...form, halaqahGroup: e.target.value })} className={inputCls} />
              </Field>
              <Field label="Capaian Tahfidz (Juz)">
                <input type="number" step="0.5" min="0" max="30" value={form.tahfidzProgressJuz || 0} onChange={(e) => setForm({ ...form, tahfidzProgressJuz: Number(e.target.value) })} className={inputCls} />
              </Field>
              <Field label="Status Santri">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as SantriRecord['status'] })} className={inputCls}>
                  <option value="AKTIF">Aktif</option>
                  <option value="CUTI">Cuti</option>
                  <option value="LULUS">Lulus</option>
                  <option value="PINDAH">Pindah</option>
                </select>
              </Field>
              <Field label="UID Akun Santri (opsional)">
                <input value={form.santriUid || ''} onChange={(e) => setForm({ ...form, santriUid: e.target.value })} placeholder="Hubungkan portal santri" className={inputCls} />
              </Field>
              <Field label="UID Akun Wali (opsional)">
                <input value={form.waliUid || ''} onChange={(e) => setForm({ ...form, waliUid: e.target.value })} placeholder="Hubungkan portal wali" className={inputCls} />
              </Field>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-60">
                  {saving ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Profile Drawer */}
      {detailSantri && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setDetailSantri(null)} />
          <div className="relative z-10 w-full max-w-xl bg-white h-full overflow-y-auto border-l border-slate-200 p-6 space-y-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-mono text-slate-500">
                  NIS {detailSantri.nis} · NISN {detailSantri.nisn}
                </p>
                <h3 className="text-xl font-bold text-slate-900 mt-0.5">{detailSantri.fullName}</h3>
                <p className="text-xs text-slate-600 mt-1">
                  {detailSantri.kelasName} · {detailSantri.jurusan} · {detailSantri.asramaName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => generateSantriProfilePdf(detailSantri, settings)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-800 text-white text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak PDF
                </button>
                <button onClick={() => setDetailSantri(null)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="border border-slate-200 rounded-lg p-3">
                <p className="text-[11px] text-slate-500">Total Reward</p>
                <p className="text-xl font-bold font-mono text-emerald-700 tabular-nums">+{detailSantri.totalReward}</p>
              </div>
              <div className="border border-slate-200 rounded-lg p-3">
                <p className="text-[11px] text-slate-500">Pelanggaran</p>
                <p className="text-xl font-bold font-mono text-rose-700 tabular-nums">-{detailSantri.totalViolation}</p>
              </div>
              <div className="border border-slate-200 rounded-lg p-3">
                <p className="text-[11px] text-slate-500">Poin Akhir · {TIER_META[detailSantri.tier].label}</p>
                <p className="text-xl font-bold font-mono text-slate-900 tabular-nums">{detailSantri.finalPoints}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs border-t border-slate-100 pt-4">
              <div><span className="text-slate-500 block">Blok / Kamar</span><span className="font-medium text-slate-900">Blok {detailSantri.blok || '-'} · Kamar {detailSantri.kamarNumber || '-'}</span></div>
              <div><span className="text-slate-500 block">Musyrif/Musyrifah</span><span className="font-medium text-slate-900">{detailSantri.musyrifName || '-'}</span></div>
              <div><span className="text-slate-500 block">Wali Santri</span><span className="font-medium text-slate-900">{detailSantri.waliName || '-'}</span></div>
              <div><span className="text-slate-500 block">WhatsApp Wali</span><span className="font-mono text-slate-900">{detailSantri.waliWhatsapp || '-'}</span></div>
              <div><span className="text-slate-500 block">Kelompok Halaqah</span><span className="font-medium text-slate-900">{detailSantri.halaqahGroup || '-'}</span></div>
              <div><span className="text-slate-500 block">Capaian Tahfidz</span><span className="font-mono font-medium text-slate-900">{detailSantri.tahfidzProgressJuz || 0} Juz</span></div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h4 className="text-sm font-bold text-slate-900 mb-3">Riwayat Transaksi Poin</h4>
              <div className="divide-y divide-slate-100">
                {transactions.filter((t) => t.santriId === detailSantri.id).length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">Belum ada transaksi poin tercatat.</p>
                ) : (
                  transactions
                    .filter((t) => t.santriId === detailSantri.id)
                    .map((t) => (
                      <div key={t.id} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900">{t.description}</p>
                          <p className="text-[11px] text-slate-500">
                            {t.type} · {formatShortDate(t.createdAt)} · Saldo: {t.balanceBefore} → {t.balanceAfter}
                          </p>
                        </div>
                        <span className={`text-xs font-mono font-bold tabular-nums shrink-0 ${t.points >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {t.points >= 0 ? `+${t.points}` : t.points}
                        </span>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const inputCls =
  'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 bg-white';

const Field: React.FC<{ label: string; required?: boolean; className?: string; children: React.ReactNode }> = ({
  label,
  required,
  className = '',
  children,
}) => (
  <label className={`block ${className}`}>
    <span className="block text-xs font-medium text-slate-700 mb-1">
      {label} {required && <span className="text-rose-600">*</span>}
    </span>
    {children}
  </label>
);
