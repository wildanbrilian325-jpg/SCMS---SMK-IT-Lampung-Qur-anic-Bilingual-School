import React, { useState } from 'react';
import { Database, Download, Plus, Save, ShieldAlert, Users } from 'lucide-react';
import {
  ActivityLogEntry,
  formatShortDate,
  MasterDataItem,
  REWARD_GROUP_LABELS,
  RewardCategory,
  RewardGroup,
  ROLE_LABELS,
  SEVERITY_LABELS,
  SystemSettings,
  UserProfile,
  UserRole,
  ViolationCategory,
  ViolationSeverity,
} from '../types';
import {
  exportFullBackupJson,
  saveCategory,
  saveMasterDataItem,
  saveSettings,
  updateUserByAdmin,
} from '../services/dataService';

interface AdminSettingsViewProps {
  users: UserProfile[];
  rewardCategories: RewardCategory[];
  violationCategories: ViolationCategory[];
  masterData: MasterDataItem[];
  activityLogs: ActivityLogEntry[];
  settings: SystemSettings;
  actor: UserProfile;
  effectiveRole: UserRole;
  onRefresh: () => Promise<void>;
}

type SettingsTab = 'USERS' | 'WEIGHTS' | 'MASTER' | 'SYSTEM' | 'AUDIT';

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  users,
  rewardCategories,
  violationCategories,
  masterData,
  activityLogs,
  settings,
  actor,
  effectiveRole,
  onRefresh,
}) => {
  const [tab, setTab] = useState<SettingsTab>('USERS');
  const [sysForm, setSysForm] = useState<SystemSettings>(settings);
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  // Add reward category quick state
  const [newRcGroup, setNewRcGroup] = useState<RewardGroup>('IBADAH');
  const [newRcName, setNewRcName] = useState('');
  const [newRcPoints, setNewRcPoints] = useState(10);

  // Add violation category quick state
  const [newVcSev, setNewVcSev] = useState<ViolationSeverity>('RINGAN');
  const [newVcName, setNewVcName] = useState('');
  const [newVcPoints, setNewVcPoints] = useState(-5);

  // Add master data quick state
  const [mdType, setMdType] = useState<MasterDataItem['type']>('KELAS');
  const [mdName, setMdName] = useState('');
  const [mdMeta, setMdMeta] = useState('');

  const isSuper = effectiveRole === 'SUPERADMIN';

  const handleSaveSystem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(sysForm, actor);
      setFeedback('Pengaturan sekolah & tahun ajaran berhasil disimpan.');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleBackup = async () => {
    setFeedback('Menyiapkan cadangan database JSON...');
    const data = await exportFullBackupJson();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SCMS_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Cadangan database berhasil diunduh.');
  };

  const handleAddRewardCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRcName.trim()) return;
    await saveCategory('reward_categories', { group: newRcGroup, name: newRcName.trim(), points: Number(newRcPoints), active: true }, actor);
    setNewRcName('');
    setFeedback('Kategori reward ditambahkan.');
    await onRefresh();
  };

  const handleAddViolationCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVcName.trim()) return;
    await saveCategory(
      'violation_categories',
      {
        severity: newVcSev,
        name: newVcName.trim(),
        points: -Math.abs(Number(newVcPoints)),
        requiresSpecialProcedure: newVcSev === 'BERAT',
        active: true,
      },
      actor
    );
    setNewVcName('');
    setFeedback('Kategori pelanggaran ditambahkan.');
    await onRefresh();
  };

  const handleAddMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mdName.trim()) return;
    await saveMasterDataItem({ type: mdType, name: mdName.trim(), code: mdName.trim().slice(0, 10).toUpperCase(), meta: mdMeta.trim(), active: true });
    setMdName('');
    setMdMeta('');
    setFeedback('Data master ditambahkan.');
    await onRefresh();
  };

  const tabItems: { id: SettingsTab; label: string }[] = [
    { id: 'USERS', label: 'Akun & Role' },
    { id: 'WEIGHTS', label: 'Bobot Poin' },
    { id: 'MASTER', label: 'Master Data' },
    { id: 'SYSTEM', label: 'Konfigurasi & Backup' },
    { id: 'AUDIT', label: 'Audit Log' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Pengaturan Sistem &amp; Keamanan</h2>
          <p className="text-sm text-slate-600">
            Kelola role pengguna, bobot poin reward/pelanggaran, tahun ajaran, cadangan database, dan audit log.
          </p>
        </div>
        {isSuper && (
          <button
            onClick={handleBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Backup Database JSON
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {tabItems.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {feedback}
        </div>
      )}

      {/* USERS & RBAC */}
      {tab === 'USERS' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-800" />
            <h3 className="text-sm font-bold text-slate-900">Manajemen Akun &amp; Role RBAC ({users.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                  <th className="py-3 px-4">Nama / Email</th>
                  <th className="py-3 px-4">UID</th>
                  <th className="py-3 px-4">Role Akses</th>
                  <th className="py-3 px-4">Status Akun</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{u.displayName}</p>
                      <p className="text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{u.uid}</td>
                    <td className="py-3 px-4">
                      <select
                        disabled={!isSuper}
                        value={u.role}
                        onChange={async (e) => {
                          await updateUserByAdmin(u.uid, { role: e.target.value as UserRole }, actor);
                          setFeedback(`Role ${u.displayName} diperbarui.`);
                          await onRefresh();
                        }}
                        className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs disabled:opacity-60"
                      >
                        {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                          <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        disabled={!isSuper || u.uid === actor.uid}
                        onClick={async () => {
                          await updateUserByAdmin(u.uid, { active: !u.active }, actor);
                          await onRefresh();
                        }}
                        className={`text-xs font-semibold cursor-pointer disabled:opacity-50 ${u.active ? 'text-emerald-700' : 'text-rose-700'}`}
                      >
                        {u.active ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* POINT WEIGHTS */}
      {tab === 'WEIGHTS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Bobot Poin Reward</h3>
            <form onSubmit={handleAddRewardCat} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select value={newRcGroup} onChange={(e) => setNewRcGroup(e.target.value as RewardGroup)} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
                {(Object.keys(REWARD_GROUP_LABELS) as RewardGroup[]).map((g) => (
                  <option key={g} value={g}>{REWARD_GROUP_LABELS[g]}</option>
                ))}
              </select>
              <input required value={newRcName} onChange={(e) => setNewRcName(e.target.value)} placeholder="Nama reward..." className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
              <div className="flex gap-1.5">
                <input type="number" min={1} max={500} value={newRcPoints} onChange={(e) => setNewRcPoints(Number(e.target.value))} className="w-16 px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg" />
                <button type="submit" className="px-3 py-1.5 bg-[#064E3B] text-white text-xs rounded-lg cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
              </div>
            </form>
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto text-xs">
              {rewardCategories.map((c) => (
                <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{c.name}</p>
                    <p className="text-[11px] text-slate-500">{REWARD_GROUP_LABELS[c.group]}</p>
                  </div>
                  <input
                    type="number"
                    defaultValue={c.points}
                    onBlur={async (e) => {
                      const val = Number(e.target.value);
                      if (val !== c.points && val >= 0) {
                        await saveCategory('reward_categories', { ...c, points: val }, actor);
                        await onRefresh();
                      }
                    }}
                    className="w-16 px-2 py-1 text-right font-mono font-semibold text-emerald-700 border border-slate-200 rounded"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Bobot Poin Pelanggaran</h3>
            <form onSubmit={handleAddViolationCat} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select value={newVcSev} onChange={(e) => setNewVcSev(e.target.value as ViolationSeverity)} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
                {(['RINGAN', 'SEDANG', 'BERAT'] as ViolationSeverity[]).map((s) => (
                  <option key={s} value={s}>{SEVERITY_LABELS[s]}</option>
                ))}
              </select>
              <input required value={newVcName} onChange={(e) => setNewVcName(e.target.value)} placeholder="Jenis pelanggaran..." className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
              <div className="flex gap-1.5">
                <input type="number" max={0} min={-500} value={newVcPoints} onChange={(e) => setNewVcPoints(Number(e.target.value))} className="w-16 px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg" />
                <button type="submit" className="px-3 py-1.5 bg-[#064E3B] text-white text-xs rounded-lg cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
              </div>
            </form>
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto text-xs">
              {violationCategories.map((c) => (
                <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{c.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {SEVERITY_LABELS[c.severity]} {c.requiresSpecialProcedure ? '· Prosedur Khusus' : ''}
                    </p>
                  </div>
                  <input
                    type="number"
                    defaultValue={c.points}
                    onBlur={async (e) => {
                      const val = -Math.abs(Number(e.target.value));
                      if (val !== c.points) {
                        await saveCategory('violation_categories', { ...c, points: val }, actor);
                        await onRefresh();
                      }
                    }}
                    className="w-16 px-2 py-1 text-right font-mono font-semibold text-rose-700 border border-slate-200 rounded"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MASTER DATA */}
      {tab === 'MASTER' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-800" />
            <h3 className="text-sm font-bold text-slate-900">Kelas, Asrama, Kamar, Pegawai, Tahun Ajaran &amp; Semester</h3>
          </div>
          <form onSubmit={handleAddMaster} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <select value={mdType} onChange={(e) => setMdType(e.target.value as MasterDataItem['type'])} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="KELAS">Kelas</option>
              <option value="ASRAMA">Asrama</option>
              <option value="KAMAR">Kamar</option>
              <option value="PEGAWAI">Pegawai</option>
              <option value="ACADEMIC_YEAR">Tahun Ajaran</option>
              <option value="SEMESTER">Semester</option>
            </select>
            <input required value={mdName} onChange={(e) => setMdName(e.target.value)} placeholder="Nama item..." className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={mdMeta} onChange={(e) => setMdMeta(e.target.value)} placeholder="Keterangan tambahan..." className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <button type="submit" className="px-4 py-2 bg-[#064E3B] text-white text-xs font-semibold rounded-lg cursor-pointer">Tambah</button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {masterData.map((m) => (
              <div key={m.id} className="border border-slate-200 rounded-lg p-3 text-xs">
                <p className="text-[11px] text-emerald-800 font-semibold">{m.type}</p>
                <p className="font-bold text-slate-900 mt-0.5">{m.name}</p>
                {m.meta && <p className="text-slate-500 mt-0.5">{m.meta}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SYSTEM SETTINGS */}
      {tab === 'SYSTEM' && (
        <form onSubmit={handleSaveSystem} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-3xl">
          <h3 className="text-sm font-bold text-slate-900">Konfigurasi Sekolah &amp; Rentang Poin</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="block sm:col-span-2">
              <span className="font-medium text-slate-700 block mb-1">Nama Sekolah</span>
              <input value={sysForm.schoolName} onChange={(e) => setSysForm({ ...sysForm, schoolName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-medium text-slate-700 block mb-1">Tagline</span>
              <input value={sysForm.tagline} onChange={(e) => setSysForm({ ...sysForm, tagline: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">Tahun Ajaran Aktif</span>
              <input value={sysForm.activeAcademicYear} onChange={(e) => setSysForm({ ...sysForm, activeAcademicYear: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">Semester Aktif</span>
              <select value={sysForm.activeSemester} onChange={(e) => setSysForm({ ...sysForm, activeSemester: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">Nama Pimpinan Pesantren</span>
              <input value={sysForm.headmasterName} onChange={(e) => setSysForm({ ...sysForm, headmasterName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">Nama Kepala Kesiswaan</span>
              <input value={sysForm.kesiswaanHeadName} onChange={(e) => setSysForm({ ...sysForm, kesiswaanHeadName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">Ambang Batas Gold</span>
              <input type="number" value={sysForm.goldThreshold} onChange={(e) => setSysForm({ ...sysForm, goldThreshold: Number(e.target.value) })} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">Ambang Batas Silver</span>
              <input type="number" value={sysForm.silverThreshold} onChange={(e) => setSysForm({ ...sysForm, silverThreshold: Number(e.target.value) })} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">Ambang Batas Green</span>
              <input type="number" value={sysForm.greenThreshold} onChange={(e) => setSysForm({ ...sysForm, greenThreshold: Number(e.target.value) })} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">Ambang Batas Blue</span>
              <input type="number" value={sysForm.blueThreshold} onChange={(e) => setSysForm({ ...sysForm, blueThreshold: Number(e.target.value) })} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
            </label>
            <label className="flex items-center gap-2 sm:col-span-2 pt-2">
              <input type="checkbox" checked={sysForm.whatsappEnabled} onChange={(e) => setSysForm({ ...sysForm, whatsappEnabled: e.target.checked })} />
              <span className="font-medium text-slate-700">Aktifkan opsi integrasi notifikasi WhatsApp API</span>
            </label>
            <label className="block sm:col-span-2">
              <span className="font-medium text-slate-700 block mb-1">Catatan Gateway WhatsApp</span>
              <input value={sysForm.whatsappSenderNote} onChange={(e) => setSysForm({ ...sysForm, whatsappSenderNote: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </label>
          </div>
          {isSuper && (
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#064E3B] hover:bg-[#063A2C] text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-60">
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          )}
        </form>
      )}

      {/* AUDIT LOG */}
      {tab === 'AUDIT' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-800" />
            <h3 className="text-sm font-bold text-slate-900">Audit Log Aktivitas (Permanen)</h3>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {activityLogs.length === 0 ? (
              <p className="p-6 text-center text-slate-500">Belum ada catatan aktivitas.</p>
            ) : (
              activityLogs.map((l) => (
                <div key={l.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {l.action} <span className="font-normal text-slate-500">· {l.target}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {l.actorName} ({l.actorRole}){l.detail ? ` · ${l.detail}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-slate-400 tabular-nums">{formatShortDate(l.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
