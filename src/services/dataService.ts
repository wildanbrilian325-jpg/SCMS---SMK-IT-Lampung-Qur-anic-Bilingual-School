import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ActivityLogEntry,
  AwardEntry,
  calculateTier,
  ClarificationEntry,
  CoachingEntry,
  CounselingAccessLog,
  CounselingEntry,
  MasterDataItem,
  NotificationEntry,
  PointTransaction,
  RewardCategory,
  RewardEntry,
  safeId,
  SantriRecord,
  SystemSettings,
  UserProfile,
  ViolationCategory,
  ViolationEntry,
} from '../types';

export const DEFAULT_SETTINGS: SystemSettings = {
  schoolName: "SMK IT Lampung Qur'anic Bilingual School",
  tagline: "Building Noble Character, Discipline, Achievement, and Qur'anic Generation.",
  activeAcademicYear: '2026/2027',
  activeSemester: 'Ganjil',
  whatsappEnabled: false,
  whatsappSenderNote: 'Konfigurasi gateway WhatsApp siap dihubungkan melalui API resmi.',
  goldThreshold: 100,
  silverThreshold: 75,
  greenThreshold: 50,
  blueThreshold: 25,
  headmasterName: 'Ust. H. Ahmad Fauzan, M.Pd.I',
  kesiswaanHeadName: 'Ust. Muhammad Ridho, S.Kom',
  seeded: false,
  updatedAt: new Date().toISOString(),
};

export const INITIAL_REWARD_CATEGORIES: Omit<RewardCategory, 'id'>[] = [
  // A. Ibadah dan Kedisiplinan
  { group: 'IBADAH', name: 'Shalat berjamaah tepat waktu', points: 5, description: 'Hadir shaf awal sebelum iqamah', active: true },
  { group: 'IBADAH', name: 'Menjadi imam shalat', points: 5, description: 'Memimpin shalat berjamaah dengan baik', active: true },
  { group: 'IBADAH', name: 'Konsisten menjalankan program ibadah', points: 10, description: 'Disiplin ibadah wajib dan sunnah mingguan', active: true },
  { group: 'IBADAH', name: 'Menjadi teladan kedisiplinan', points: 15, description: 'Menjadi contoh tertib jadwal pesantren', active: true },
  { group: 'IBADAH', name: 'Disiplin selama satu bulan', points: 20, description: 'Nihil keterlambatan selama satu bulan penuh', active: true },
  // B. Tahfidz Al-Qur'an
  { group: 'TAHFIDZ', name: 'Setoran hafalan mencapai target', points: 10, description: 'Ziyadah sesuai target harian/pekanan', active: true },
  { group: 'TAHFIDZ', name: 'Murojaah konsisten', points: 5, description: 'Menjaga kelancaran hafalan lama', active: true },
  { group: 'TAHFIDZ', name: 'Menyelesaikan target hafalan bulanan', points: 20, description: 'Tuntas target juz/halaman bulanan', active: true },
  { group: 'TAHFIDZ', name: 'Lulus ujian tahfidz', points: 25, description: 'Lulus tasmi atau ujian juz', active: true },
  { group: 'TAHFIDZ', name: 'Menjadi santri tahfidz terbaik', points: 30, description: 'Capaian tahfidz & tajwid unggul periode ini', active: true },
  // C. Akhlak dan Adab
  { group: 'AKHLAK', name: 'Sopan kepada guru dan pembina', points: 5, description: 'Menunjukkan adab dan bahasa santun', active: true },
  { group: 'AKHLAK', name: 'Membantu teman', points: 5, description: 'Tolong-menolong dalam kebaikan', active: true },
  { group: 'AKHLAK', name: 'Menjadi teladan akhlak', points: 15, description: 'Konsisten berakhlakul karimah', active: true },
  { group: 'AKHLAK', name: 'Menunjukkan kepedulian sosial', points: 10, description: 'Aktif dalam bakti sosial & kepedulian sesama', active: true },
  { group: 'AKHLAK', name: 'Menjadi penengah konflik secara positif', points: 10, description: 'Mendamaikan perselisihan dengan bijak', active: true },
  // D. Akademik
  { group: 'AKADEMIK', name: 'Mendapat nilai akademik terbaik', points: 20, description: 'Nilai tertinggi evaluasi mata pelajaran', active: true },
  { group: 'AKADEMIK', name: 'Juara kelas', points: 25, description: 'Peringkat terbaik di kelas', active: true },
  { group: 'AKADEMIK', name: 'Juara lomba sekolah', points: 25, description: 'Meraih juara kompetisi internal sekolah', active: true },
  { group: 'AKADEMIK', name: 'Juara tingkat kabupaten', points: 40, description: 'Prestasi kompetisi tingkat kabupaten/kota', active: true },
  { group: 'AKADEMIK', name: 'Juara tingkat provinsi', points: 60, description: 'Prestasi kompetisi tingkat provinsi', active: true },
  { group: 'AKADEMIK', name: 'Juara tingkat nasional', points: 100, description: 'Prestasi kompetisi tingkat nasional', active: true },
  // E. Kebersihan dan Kemandirian
  { group: 'KEBERSIHAN', name: 'Kamar terbersih', points: 10, description: 'Penilaian kebersihan asrama terbaik', active: true },
  { group: 'KEBERSIHAN', name: 'Piket terbaik', points: 10, description: 'Melaksanakan tugas piket dengan tuntas', active: true },
  { group: 'KEBERSIHAN', name: 'Menjaga fasilitas sekolah', points: 5, description: 'Merawat sarana belajar dan asrama', active: true },
  { group: 'KEBERSIHAN', name: 'Menjadi penggerak kebersihan', points: 10, description: 'Mengajak teman menjaga lingkungan bersih', active: true },
  // F. Kepemimpinan
  { group: 'KEPEMIMPINAN', name: 'Menjadi ketua kegiatan yang baik', points: 10, description: 'Mengkoordinasikan kegiatan dengan amanah', active: true },
  { group: 'KEPEMIMPINAN', name: 'Menjalankan tanggung jawab dengan baik', points: 10, description: 'Menyelesaikan amanah tepat waktu', active: true },
  { group: 'KEPEMIMPINAN', name: 'Menjadi pengurus teladan', points: 20, description: 'Kinerja organisasi santri sangat baik', active: true },
];

export const INITIAL_VIOLATION_CATEGORIES: Omit<ViolationCategory, 'id'>[] = [
  // A. Ringan
  { severity: 'RINGAN', name: 'Terlambat kegiatan', points: -3, requiresSpecialProcedure: false, description: 'Hadir melewati waktu mulai kegiatan', active: true },
  { severity: 'RINGAN', name: 'Tidak merapikan tempat tidur', points: -3, requiresSpecialProcedure: false, description: 'Tempat tidur belum rapi saat inspeksi pagi', active: true },
  { severity: 'RINGAN', name: 'Tidak melaksanakan piket', points: -5, requiresSpecialProcedure: false, description: 'Melewatkan jadwal piket kamar/kelas', active: true },
  { severity: 'RINGAN', name: 'Tidak menjaga kebersihan', points: -5, requiresSpecialProcedure: false, description: 'Membuang sampah sembarangan atau mengotori area', active: true },
  { severity: 'RINGAN', name: 'Berisik saat jam istirahat', points: -5, requiresSpecialProcedure: false, description: 'Mengganggu ketenangan jam istirahat asrama', active: true },
  { severity: 'RINGAN', name: 'Tidak membawa perlengkapan kegiatan', points: -3, requiresSpecialProcedure: false, description: 'Perlengkapan belajar/ibadah tidak lengkap', active: true },
  // B. Sedang
  { severity: 'SEDANG', name: 'Tidak mengikuti shalat berjamaah tanpa alasan', points: -10, requiresSpecialProcedure: false, description: 'Absen shalat berjamaah tanpa uzur syar’i', active: true },
  { severity: 'SEDANG', name: 'Tidak mengikuti halaqah tanpa izin', points: -10, requiresSpecialProcedure: false, description: 'Tidak hadir setoran halaqah tanpa izin ustadz', active: true },
  { severity: 'SEDANG', name: 'Berkata kasar', points: -15, requiresSpecialProcedure: false, description: 'Mengucapkan kata tidak pantas kepada sesama', active: true },
  { severity: 'SEDANG', name: 'Tidak menaati instruksi pembina', points: -10, requiresSpecialProcedure: false, description: 'Mengabaikan arahan musyrif/guru', active: true },
  { severity: 'SEDANG', name: 'Menggunakan barang orang lain tanpa izin', points: -15, requiresSpecialProcedure: false, description: 'Ghasab atau memakai barang milik teman tanpa izin', active: true },
  { severity: 'SEDANG', name: 'Mengulangi pelanggaran ringan', points: -10, requiresSpecialProcedure: false, description: 'Pengulangan pelanggaran ringan secara beruntun', active: true },
  // C. Berat (prosedur perlindungan & pemeriksaan khusus)
  { severity: 'BERAT', name: 'Keluar asrama tanpa izin', points: -30, requiresSpecialProcedure: true, description: 'Meninggalkan lingkungan pesantren tanpa surat izin resmi', active: true },
  { severity: 'BERAT', name: 'Perundungan', points: -40, requiresSpecialProcedure: true, description: 'Wajib prosedur perlindungan & pemeriksaan khusus BK/Pimpinan', active: true },
  { severity: 'BERAT', name: 'Perkelahian', points: -40, requiresSpecialProcedure: true, description: 'Wajib penanganan keselamatan & mediasi khusus', active: true },
  { severity: 'BERAT', name: 'Merusak fasilitas dengan sengaja', points: -30, requiresSpecialProcedure: true, description: 'Tindakan perusakan sarana prasarana sekolah/asrama', active: true },
  { severity: 'BERAT', name: 'Membawa barang yang dilarang', points: -30, requiresSpecialProcedure: true, description: 'Membawa benda terlarang sesuai tata tertib', active: true },
  { severity: 'BERAT', name: 'Melakukan intimidasi', points: -40, requiresSpecialProcedure: true, description: 'Wajib prosedur perlindungan & pemeriksaan khusus', active: true },
];

export async function logActivity(
  actor: { uid: string; displayName: string; role: string },
  action: string,
  target: string,
  detail = ''
): Promise<void> {
  const id = safeId('log');
  try {
    await setDoc(doc(db, 'activity_logs', id), {
      actorUid: actor.uid,
      actorName: actor.displayName.slice(0, 150),
      actorRole: actor.role.slice(0, 40),
      action: action.slice(0, 120),
      target: target.slice(0, 200),
      detail: detail.slice(0, 500),
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `activity_logs/${id}`);
  }
}

export async function createNotification(payload: Omit<NotificationEntry, 'id' | 'createdAt' | 'isRead'>): Promise<void> {
  const id = safeId('ntf');
  try {
    await setDoc(doc(db, 'notifications', id), {
      ...payload,
      title: payload.title.slice(0, 160),
      message: payload.message.slice(0, 500),
      category: payload.category.slice(0, 40),
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function loadSettings(): Promise<SystemSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'global'));
    if (snap.exists()) {
      return { ...DEFAULT_SETTINGS, ...(snap.data() as SystemSettings) };
    }
    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: SystemSettings, actor: UserProfile): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'global'), {
      schoolName: settings.schoolName.slice(0, 160),
      tagline: settings.tagline.slice(0, 240),
      activeAcademicYear: settings.activeAcademicYear.slice(0, 40),
      activeSemester: settings.activeSemester.slice(0, 30),
      whatsappEnabled: Boolean(settings.whatsappEnabled),
      whatsappSenderNote: settings.whatsappSenderNote.slice(0, 200),
      goldThreshold: Number(settings.goldThreshold),
      silverThreshold: Number(settings.silverThreshold),
      greenThreshold: Number(settings.greenThreshold),
      blueThreshold: Number(settings.blueThreshold),
      headmasterName: settings.headmasterName.slice(0, 150),
      kesiswaanHeadName: settings.kesiswaanHeadName.slice(0, 150),
      seeded: Boolean(settings.seeded),
      updatedAt: new Date().toISOString(),
    });
    await logActivity(actor, 'Memperbarui Pengaturan Sistem', 'settings/global', `TA ${settings.activeAcademicYear} ${settings.activeSemester}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/global');
  }
}

export async function fetchCollection<T>(
  colName: string,
  maxItems = 200,
  constraints: { field: string; op: '==' | '>=' | '<='; value: string | boolean | number }[] = [],
  orderField?: string,
  direction: 'asc' | 'desc' = 'desc'
): Promise<T[]> {
  try {
    const parts = [];
    for (const c of constraints) {
      parts.push(where(c.field, c.op, c.value));
    }
    if (orderField) {
      parts.push(orderBy(orderField, direction));
    }
    parts.push(limit(maxItems));
    const q = query(collection(db, colName), ...parts);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) } as T));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function saveSantri(
  data: Omit<SantriRecord, 'id'>,
  actor: UserProfile,
  existingId?: string
): Promise<string> {
  const id = existingId || safeId('snt');
  const now = new Date().toISOString();
  const payload = {
    nis: data.nis.trim().slice(0, 40),
    nisn: data.nisn.trim().slice(0, 40),
    fullName: data.fullName.trim().slice(0, 160),
    photoUrl: (data.photoUrl || '').slice(0, 500),
    gender: data.gender,
    birthPlace: (data.birthPlace || '').slice(0, 100),
    birthDate: (data.birthDate || '').slice(0, 30),
    kelasName: data.kelasName.slice(0, 60),
    jurusan: data.jurusan.slice(0, 80),
    entryYear: Number(data.entryYear || new Date().getFullYear()),
    asramaName: data.asramaName.slice(0, 80),
    blok: (data.blok || '').slice(0, 40),
    kamarNumber: (data.kamarNumber || '').slice(0, 30),
    waliName: (data.waliName || '').slice(0, 150),
    waliWhatsapp: (data.waliWhatsapp || '').slice(0, 40),
    waliUid: (data.waliUid || '').slice(0, 128),
    musyrifName: (data.musyrifName || '').slice(0, 150),
    musyrifUid: (data.musyrifUid || '').slice(0, 128),
    santriUid: (data.santriUid || '').slice(0, 128),
    halaqahGroup: (data.halaqahGroup || '').slice(0, 80),
    tahfidzProgressJuz: Number(data.tahfidzProgressJuz || 0),
    status: data.status,
    totalReward: Number(data.totalReward || 0),
    totalViolation: Number(data.totalViolation || 0),
    finalPoints: Number(data.finalPoints || 0),
    tier: data.tier,
    createdAt: existingId ? data.createdAt : now,
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'santri', id), payload);
    await logActivity(actor, existingId ? 'Memperbarui Data Santri' : 'Menambah Santri Baru', payload.fullName, `NIS ${payload.nis}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `santri/${id}`);
  }
}

export async function deleteSantriRecord(id: string, name: string, actor: UserProfile): Promise<void> {
  try {
    await deleteDoc(doc(db, 'santri', id));
    await logActivity(actor, 'Menghapus Data Santri', name, `ID ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `santri/${id}`);
  }
}

export async function createRewardRecord(
  input: Omit<RewardEntry, 'id' | 'createdAt' | 'updatedAt'>,
  actor: UserProfile,
  settings: SystemSettings,
  autoApprove = false
): Promise<string> {
  const id = safeId('rwd');
  const now = new Date().toISOString();
  const payload = {
    santriId: input.santriId.slice(0, 128),
    santriName: input.santriName.slice(0, 160),
    santriKelas: (input.santriKelas || '').slice(0, 60),
    santriAsrama: (input.santriAsrama || '').slice(0, 80),
    santriUid: (input.santriUid || '').slice(0, 128),
    waliUid: (input.waliUid || '').slice(0, 128),
    categoryId: (input.categoryId || '').slice(0, 128),
    categoryGroup: String(input.categoryGroup).slice(0, 40),
    categoryName: input.categoryName.slice(0, 160),
    points: Math.max(1, Math.min(500, Number(input.points))),
    eventDate: input.eventDate.slice(0, 30),
    description: (input.description || '').slice(0, 600),
    evidenceNote: (input.evidenceNote || '').slice(0, 500),
    giverUid: actor.uid,
    giverName: actor.displayName.slice(0, 150),
    status: autoApprove ? 'DISETUJUI' : input.status,
    verifierUid: autoApprove ? actor.uid : '',
    verifierName: autoApprove ? actor.displayName.slice(0, 150) : '',
    verificationNote: autoApprove ? 'Diverifikasi otomatis saat input.' : '',
    createdAt: now,
    updatedAt: now,
  };

  try {
    if (autoApprove) {
      await setDoc(doc(db, 'reward_records', id), payload);
      await applyPointTransaction(
        input.santriId,
        'REWARD',
        payload.points,
        `Reward: ${payload.categoryName}`,
        'REWARD',
        id,
        actor,
        settings
      );
    } else {
      await setDoc(doc(db, 'reward_records', id), payload);
    }
    await logActivity(actor, 'Input Reward Santri', input.santriName, `+${payload.points} · ${payload.categoryName}`);
    await createNotification({
      targetRole: autoApprove ? 'SANTRI' : 'ADMIN_KESISWAAN',
      targetUid: input.santriUid || '',
      title: autoApprove ? 'Reward Baru Disetujui' : 'Reward Menunggu Verifikasi',
      message: `${input.santriName} memperoleh +${payload.points} poin (${payload.categoryName}).`,
      category: 'REWARD',
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reward_records/${id}`);
  }
}

export async function verifyRewardRecord(
  record: RewardEntry,
  decision: 'DISETUJUI' | 'DITOLAK',
  note: string,
  actor: UserProfile,
  settings: SystemSettings
): Promise<void> {
  const now = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'reward_records', record.id), {
      status: decision,
      verifierUid: actor.uid,
      verifierName: actor.displayName.slice(0, 150),
      verificationNote: note.slice(0, 400),
      updatedAt: now,
    });
    if (decision === 'DISETUJUI' && record.status !== 'DISETUJUI') {
      await applyPointTransaction(
        record.santriId,
        'REWARD',
        record.points,
        `Reward: ${record.categoryName}`,
        'REWARD',
        record.id,
        actor,
        settings
      );
    }
    await logActivity(actor, `Verifikasi Reward (${decision})`, record.santriName, `${record.categoryName} (+${record.points})`);
    await createNotification({
      targetUid: record.santriUid || '',
      targetRole: 'WALI_SANTRI',
      title: `Hasil Verifikasi Reward: ${decision}`,
      message: `Reward "${record.categoryName}" untuk ${record.santriName} telah ${decision.toLowerCase()}.`,
      category: 'VERIFIKASI',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reward_records/${record.id}`);
  }
}

export async function createViolationRecord(
  input: Omit<ViolationEntry, 'id' | 'createdAt' | 'updatedAt'>,
  actor: UserProfile
): Promise<string> {
  const id = safeId('vlt');
  const now = new Date().toISOString();
  const payload = {
    santriId: input.santriId.slice(0, 128),
    santriName: input.santriName.slice(0, 160),
    santriKelas: (input.santriKelas || '').slice(0, 60),
    santriAsrama: (input.santriAsrama || '').slice(0, 80),
    santriUid: (input.santriUid || '').slice(0, 128),
    waliUid: (input.waliUid || '').slice(0, 128),
    categoryId: (input.categoryId || '').slice(0, 128),
    severity: input.severity,
    categoryName: input.categoryName.slice(0, 160),
    points: Math.min(0, Math.max(-500, Number(input.points))),
    eventDate: input.eventDate.slice(0, 30),
    location: input.location.slice(0, 120),
    chronology: input.chronology.slice(0, 1000),
    evidenceNote: (input.evidenceNote || '').slice(0, 500),
    reporterUid: actor.uid,
    reporterName: actor.displayName.slice(0, 150),
    requiresSpecialProcedure: Boolean(input.requiresSpecialProcedure || input.severity === 'BERAT'),
    status: input.status === 'DRAFT' ? 'DRAFT' : 'PENDING',
    decisionNote: '',
    verifierUid: '',
    verifierName: '',
    followUpStatus: input.severity === 'BERAT' ? 'Perlu Pemeriksaan Khusus & Perlindungan' : 'Menunggu Verifikasi',
    createdAt: now,
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'violation_records', id), payload);
    await logActivity(actor, 'Laporan Pelanggaran Baru', input.santriName, `${payload.severity} · ${payload.categoryName} (${payload.points})`);
    await createNotification({
      targetRole: 'ADMIN_KESISWAAN',
      targetUid: input.santriUid || '',
      title: 'Laporan Pelanggaran Baru (Pending)',
      message: `${input.santriName}: ${payload.categoryName}. Poin resmi belum berubah sebelum verifikasi.`,
      category: 'PELANGGARAN',
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `violation_records/${id}`);
  }
}

export async function updateViolationStatus(
  record: ViolationEntry,
  nextStatus: ViolationEntry['status'],
  decisionNote: string,
  followUpStatus: string,
  actor: UserProfile,
  settings: SystemSettings
): Promise<void> {
  const now = new Date().toISOString();
  const alreadyCounted = ['DISETUJUI', 'DALAM_PEMBINAAN', 'SELESAI'].includes(record.status);
  const willCount = ['DISETUJUI', 'DALAM_PEMBINAAN'].includes(nextStatus);
  try {
    await updateDoc(doc(db, 'violation_records', record.id), {
      status: nextStatus,
      decisionNote: decisionNote.slice(0, 500),
      verifierUid: actor.uid,
      verifierName: actor.displayName.slice(0, 150),
      followUpStatus: followUpStatus.slice(0, 120),
      updatedAt: now,
    });
    if (!alreadyCounted && willCount) {
      await applyPointTransaction(
        record.santriId,
        'PELANGGARAN',
        record.points,
        `Pelanggaran (${record.severity}): ${record.categoryName}`,
        'VIOLATION',
        record.id,
        actor,
        settings
      );
    }
    await logActivity(actor, `Update Status Pelanggaran (${nextStatus})`, record.santriName, decisionNote || record.categoryName);
    await createNotification({
      targetUid: record.santriUid || '',
      targetRole: 'WALI_SANTRI',
      title: `Status Laporan Pelanggaran: ${nextStatus}`,
      message: `${record.santriName} — ${record.categoryName}. ${decisionNote || 'Silakan cek detail di portal.'}`,
      category: 'VERIFIKASI',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `violation_records/${record.id}`);
  }
}

export async function applyPointTransaction(
  santriId: string,
  type: 'REWARD' | 'PELANGGARAN' | 'PENYESUAIAN',
  pointsDelta: number,
  description: string,
  referenceType: string,
  referenceId: string,
  actor: UserProfile,
  settings: SystemSettings
): Promise<void> {
  const santriRef = doc(db, 'santri', santriId);
  const txId = safeId('ptx');
  const now = new Date().toISOString();
  try {
    const snap = await getDoc(santriRef);
    if (!snap.exists()) {
      throw new Error('Data santri tidak ditemukan.');
    }
    const s = snap.data() as Omit<SantriRecord, 'id'>;
    const balanceBefore = Number(s.finalPoints || 0);
    let totalReward = Number(s.totalReward || 0);
    let totalViolation = Number(s.totalViolation || 0);
    if (type === 'REWARD') {
      totalReward += Math.abs(pointsDelta);
    } else if (type === 'PELANGGARAN') {
      totalViolation += Math.abs(pointsDelta);
    } else {
      if (pointsDelta >= 0) totalReward += pointsDelta;
      else totalViolation += Math.abs(pointsDelta);
    }
    const finalPoints = totalReward - totalViolation;
    const tier = calculateTier(finalPoints, settings);

    const batch = writeBatch(db);
    batch.update(santriRef, {
      totalReward,
      totalViolation,
      finalPoints,
      tier,
      updatedAt: now,
    });
    batch.set(doc(db, 'point_transactions', txId), {
      santriId,
      santriName: s.fullName,
      santriUid: s.santriUid || '',
      waliUid: s.waliUid || '',
      type,
      points: pointsDelta,
      balanceBefore,
      balanceAfter: finalPoints,
      referenceType: referenceType.slice(0, 60),
      referenceId: referenceId.slice(0, 128),
      description: description.slice(0, 400),
      createdByUid: actor.uid,
      createdByName: actor.displayName.slice(0, 150),
      createdAt: now,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `point_transactions/${txId}`);
  }
}

export async function createClarification(
  payload: Omit<ClarificationEntry, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
  actor: UserProfile
): Promise<string> {
  const id = safeId('clr');
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'clarifications', id), {
      violationId: payload.violationId.slice(0, 128),
      santriId: payload.santriId.slice(0, 128),
      santriName: (payload.santriName || '').slice(0, 160),
      santriUid: (payload.santriUid || '').slice(0, 128),
      waliUid: (payload.waliUid || '').slice(0, 128),
      type: payload.type,
      authorUid: actor.uid,
      authorName: actor.displayName.slice(0, 150),
      authorRole: actor.role,
      message: payload.message.slice(0, 1000),
      response: '',
      status: 'MENUNGGU',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity(actor, `Mengajukan ${payload.type}`, payload.santriName || payload.santriId, payload.message.slice(0, 160));
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `clarifications/${id}`);
  }
}

export async function respondClarification(
  id: string,
  status: ClarificationEntry['status'],
  response: string,
  actor: UserProfile
): Promise<void> {
  try {
    await updateDoc(doc(db, 'clarifications', id), {
      status,
      response: response.slice(0, 600),
      updatedAt: new Date().toISOString(),
    });
    await logActivity(actor, `Tanggapan Klarifikasi (${status})`, id, response.slice(0, 160));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `clarifications/${id}`);
  }
}

export async function saveCoachingRecord(
  payload: Omit<CoachingEntry, 'id' | 'createdAt' | 'updatedAt'>,
  actor: UserProfile,
  existingId?: string,
  existingCreatedAt?: string
): Promise<string> {
  const id = existingId || safeId('cch');
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'coaching_records', id), {
      santriId: payload.santriId.slice(0, 128),
      santriName: payload.santriName.slice(0, 160),
      santriUid: (payload.santriUid || '').slice(0, 128),
      waliUid: (payload.waliUid || '').slice(0, 128),
      violationRef: (payload.violationRef || '').slice(0, 200),
      stage: Number(payload.stage),
      stageLabel: payload.stageLabel.slice(0, 120),
      coachingDate: payload.coachingDate.slice(0, 30),
      coachUid: existingId ? payload.coachUid : actor.uid,
      coachName: existingId ? payload.coachName : actor.displayName.slice(0, 150),
      method: (payload.method || '').slice(0, 200),
      behaviorTarget: payload.behaviorTarget.slice(0, 500),
      reflectionJournal: (payload.reflectionJournal || '').slice(0, 1000),
      evaluationDate: (payload.evaluationDate || '').slice(0, 30),
      evaluationResult: (payload.evaluationResult || '').slice(0, 500),
      sharedWithParent: Boolean(payload.sharedWithParent),
      requiresPimpinanApproval: Boolean(payload.requiresPimpinanApproval || payload.stage === 8),
      pimpinanApproved: Boolean(payload.pimpinanApproved),
      status: payload.status,
      createdAt: existingCreatedAt || now,
      updatedAt: now,
    });
    await logActivity(actor, existingId ? 'Memperbarui Pembinaan' : 'Membuat Pembinaan Baru', payload.santriName, `Tahap ${payload.stage}: ${payload.stageLabel}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coaching_records/${id}`);
  }
}

export async function updateReflectionJournal(id: string, reflection: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'coaching_records', id), {
      reflectionJournal: reflection.slice(0, 1000),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `coaching_records/${id}`);
  }
}

export async function saveCounselingRecord(
  payload: Omit<CounselingEntry, 'id' | 'createdAt' | 'updatedAt'>,
  actor: UserProfile,
  existingId?: string,
  existingCreatedAt?: string
): Promise<string> {
  const id = existingId || safeId('cns');
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'counseling_records', id), {
      santriId: payload.santriId.slice(0, 128),
      santriName: payload.santriName.slice(0, 160),
      sessionDate: payload.sessionDate.slice(0, 30),
      counselorUid: existingId ? payload.counselorUid : actor.uid,
      counselorName: existingId ? payload.counselorName : actor.displayName.slice(0, 150),
      topic: payload.topic.slice(0, 200),
      confidentialNotes: payload.confidentialNotes.slice(0, 2000),
      followUpPlan: (payload.followUpPlan || '').slice(0, 800),
      behaviorChangeStatus: payload.behaviorChangeStatus,
      createdAt: existingCreatedAt || now,
      updatedAt: now,
    });
    await logCounselingAccess(id, actor, existingId ? 'UPDATE' : 'CREATE');
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `counseling_records/${id}`);
  }
}

export async function logCounselingAccess(recordId: string, actor: UserProfile, action: string): Promise<void> {
  const id = safeId('cal');
  try {
    await setDoc(doc(db, 'counseling_access_logs', id), {
      recordId: recordId.slice(0, 128),
      actorUid: actor.uid,
      actorName: actor.displayName.slice(0, 150),
      action: action.slice(0, 60),
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `counseling_access_logs/${id}`);
  }
}

export async function saveAward(
  payload: Omit<AwardEntry, 'id' | 'createdAt' | 'updatedAt'>,
  actor: UserProfile,
  existingId?: string,
  existingCreatedAt?: string
): Promise<string> {
  const id = existingId || safeId('awd');
  const now = new Date().toISOString();
  try {
    await setDoc(doc(db, 'achievement_awards', id), {
      program: payload.program.slice(0, 120),
      santriId: (payload.santriId || '').slice(0, 128),
      santriName: (payload.santriName || '').slice(0, 160),
      santriUid: (payload.santriUid || '').slice(0, 128),
      waliUid: (payload.waliUid || '').slice(0, 128),
      recipientLabel: payload.recipientLabel.slice(0, 160),
      period: payload.period.slice(0, 60),
      teamScore: Number(payload.teamScore || 0),
      reason: (payload.reason || '').slice(0, 400),
      status: payload.status,
      certificateNumber: (payload.certificateNumber || '').slice(0, 80),
      nominatedByName: (payload.nominatedByName || actor.displayName).slice(0, 150),
      approvedByName: (payload.approvedByName || '').slice(0, 150),
      issuedDate: (payload.issuedDate || '').slice(0, 30),
      createdAt: existingCreatedAt || now,
      updatedAt: now,
    });
    await logActivity(actor, `Penghargaan: ${payload.status}`, payload.recipientLabel, payload.program);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `achievement_awards/${id}`);
  }
}

export async function saveCategory(
  colName: 'reward_categories' | 'violation_categories',
  data: (Omit<RewardCategory, 'id'> | Omit<ViolationCategory, 'id'>) & { id?: string },
  actor: UserProfile
): Promise<void> {
  const id = data.id || safeId(colName === 'reward_categories' ? 'rc' : 'vc');
  const { id: _unused, ...rest } = data as Record<string, unknown>;
  try {
    await setDoc(doc(db, colName, id), rest);
    await logActivity(actor, `Mengelola Kategori (${colName})`, String(rest.name || id), `Poin: ${String(rest.points)}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${colName}/${id}`);
  }
}

export async function saveMasterDataItem(item: Omit<MasterDataItem, 'id'>, id?: string): Promise<void> {
  const docId = id || safeId('md');
  try {
    await setDoc(doc(db, 'master_data', docId), {
      type: item.type,
      name: item.name.slice(0, 160),
      code: (item.code || '').slice(0, 60),
      meta: (item.meta || '').slice(0, 300),
      active: Boolean(item.active),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `master_data/${docId}`);
  }
}

export async function updateUserByAdmin(uid: string, patch: Partial<UserProfile>, actor: UserProfile): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    await logActivity(actor, 'Mengubah Role / Akun Pengguna', uid, `Role: ${patch.role || '-'} · Aktif: ${String(patch.active)}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function markNotificationRead(notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notifId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
  }
}

export async function seedInitialSchoolData(actor: UserProfile): Promise<void> {
  const now = new Date().toISOString();
  const batch = writeBatch(db);

  // Guard: check if already seeded
  const existingSettings = await getDoc(doc(db, 'settings', 'global'));
  if (existingSettings.exists() && existingSettings.data().seeded === true) {
    return;
  }

  // 1. Settings
  batch.set(doc(db, 'settings', 'global'), {
    ...DEFAULT_SETTINGS,
    seeded: true,
    updatedAt: now,
  });

  // 2. Reward categories
  INITIAL_REWARD_CATEGORIES.forEach((cat, idx) => {
    batch.set(doc(db, 'reward_categories', `rc_${String(idx + 1).padStart(2, '0')}`), cat);
  });

  // 3. Violation categories
  INITIAL_VIOLATION_CATEGORIES.forEach((cat, idx) => {
    batch.set(doc(db, 'violation_categories', `vc_${String(idx + 1).padStart(2, '0')}`), cat);
  });

  // 4. Master data (Kelas, Asrama, Tahun Ajaran, Semester, Pegawai)
  const masterItems: (MasterDataItem)[] = [
    { id: 'md_kls_1', type: 'KELAS', name: 'X RPL A', code: 'X-RPLA', meta: 'Rekayasa Perangkat Lunak', active: true },
    { id: 'md_kls_2', type: 'KELAS', name: 'X TKJ A', code: 'X-TKJA', meta: 'Teknik Komputer & Jaringan', active: true },
    { id: 'md_kls_3', type: 'KELAS', name: 'XI RPL A', code: 'XI-RPLA', meta: 'Rekayasa Perangkat Lunak', active: true },
    { id: 'md_kls_4', type: 'KELAS', name: 'XI TKJ A', code: 'XI-TKJA', meta: 'Teknik Komputer & Jaringan', active: true },
    { id: 'md_kls_5', type: 'KELAS', name: 'XII RPL A', code: 'XII-RPLA', meta: 'Rekayasa Perangkat Lunak', active: true },
    { id: 'md_asr_1', type: 'ASRAMA', name: 'Asrama Al-Fatih', code: 'AF', meta: 'Putra · Blok A & B', active: true },
    { id: 'md_asr_2', type: 'ASRAMA', name: 'Asrama Khadijah', code: 'KH', meta: 'Putri · Blok C & D', active: true },
    { id: 'md_asr_3', type: 'ASRAMA', name: 'Asrama Ibnu Sina', code: 'IS', meta: 'Putra · Blok E', active: true },
    { id: 'md_ta_1', type: 'ACADEMIC_YEAR', name: '2026/2027', code: 'TA2627', meta: 'Tahun ajaran aktif', active: true },
    { id: 'md_sem_1', type: 'SEMESTER', name: 'Ganjil', code: 'SEM1', meta: 'Semester berjalan', active: true },
    { id: 'md_peg_1', type: 'PEGAWAI', name: 'Ust. H. Ahmad Fauzan, M.Pd.I', code: 'PEG01', meta: 'Pimpinan Pesantren', active: true },
    { id: 'md_peg_2', type: 'PEGAWAI', name: 'Ust. Muhammad Ridho, S.Kom', code: 'PEG02', meta: 'Admin Kesiswaan', active: true },
    { id: 'md_peg_3', type: 'PEGAWAI', name: 'Ust. Abdullah Hakim, Lc', code: 'PEG03', meta: 'Musyrif Asrama Al-Fatih', active: true },
    { id: 'md_peg_4', type: 'PEGAWAI', name: 'Ustadzah Aisyah Nur, S.Pd', code: 'PEG04', meta: 'Musyrifah Asrama Khadijah', active: true },
  ];
  masterItems.forEach((m) => {
    const { id, ...rest } = m;
    batch.set(doc(db, 'master_data', id), rest);
  });

  // 5. Representative Santri (10 initial records across tiers & dorms)
  const seedSantri: Array<{
    id: string;
    nis: string;
    nisn: string;
    fullName: string;
    gender: 'L' | 'P';
    kelasName: string;
    jurusan: string;
    asramaName: string;
    blok: string;
    kamarNumber: string;
    waliName: string;
    waliWhatsapp: string;
    musyrifName: string;
    halaqahGroup: string;
    tahfidzProgressJuz: number;
    totalReward: number;
    totalViolation: number;
  }> = [
    { id: 'snt_01', nis: '2024001', nisn: '0084210011', fullName: 'Muhammad Farhan Al-Ayyubi', gender: 'L', kelasName: 'XI RPL A', jurusan: 'Rekayasa Perangkat Lunak', asramaName: 'Asrama Al-Fatih', blok: 'A', kamarNumber: '101', waliName: 'Bpk. Hendra Wijaya', waliWhatsapp: '081270001001', musyrifName: 'Ust. Abdullah Hakim', halaqahGroup: 'Halaqah An-Naba', tahfidzProgressJuz: 12, totalReward: 135, totalViolation: 3 },
    { id: 'snt_02', nis: '2024002', nisn: '0084210012', fullName: 'Zahra Aulia Rahmadani', gender: 'P', kelasName: 'XI RPL A', jurusan: 'Rekayasa Perangkat Lunak', asramaName: 'Asrama Khadijah', blok: 'C', kamarNumber: '204', waliName: 'Ibu Siti Aminah', waliWhatsapp: '081270001002', musyrifName: 'Ustadzah Aisyah Nur', halaqahGroup: 'Halaqah Al-Mulk', tahfidzProgressJuz: 15, totalReward: 145, totalViolation: 0 },
    { id: 'snt_03', nis: '2024003', nisn: '0084210013', fullName: 'Rayhan Pratama Putra', gender: 'L', kelasName: 'X TKJ A', jurusan: 'Teknik Komputer & Jaringan', asramaName: 'Asrama Ibnu Sina', blok: 'E', kamarNumber: '105', waliName: 'Bpk. Dedi Kurniawan', waliWhatsapp: '081270001003', musyrifName: 'Ust. Abdullah Hakim', halaqahGroup: 'Halaqah Al-Mulk', tahfidzProgressJuz: 7, totalReward: 88, totalViolation: 5 },
    { id: 'snt_04', nis: '2024004', nisn: '0084210014', fullName: 'Nadia Safira Putri', gender: 'P', kelasName: 'XII RPL A', jurusan: 'Rekayasa Perangkat Lunak', asramaName: 'Asrama Khadijah', blok: 'D', kamarNumber: '301', waliName: 'Bpk. Irwan Setiawan', waliWhatsapp: '081270001004', musyrifName: 'Ustadzah Aisyah Nur', halaqahGroup: 'Halaqah Ar-Rahman', tahfidzProgressJuz: 18, totalReward: 118, totalViolation: 0 },
    { id: 'snt_05', nis: '2024005', nisn: '0084210015', fullName: 'Fikri Ramadhan Hakim', gender: 'L', kelasName: 'XI TKJ A', jurusan: 'Teknik Komputer & Jaringan', asramaName: 'Asrama Al-Fatih', blok: 'B', kamarNumber: '108', waliName: 'Bpk. Bambang Sutrisno', waliWhatsapp: '081270001005', musyrifName: 'Ust. Abdullah Hakim', halaqahGroup: 'Halaqah Yasin', tahfidzProgressJuz: 9, totalReward: 65, totalViolation: 10 },
    { id: 'snt_06', nis: '2024006', nisn: '0084210016', fullName: 'Salma Khairunnisa', gender: 'P', kelasName: 'X RPL A', jurusan: 'Rekayasa Perangkat Lunak', asramaName: 'Asrama Khadijah', blok: 'C', kamarNumber: '202', waliName: 'Ibu Dewi Lestari', waliWhatsapp: '081270001006', musyrifName: 'Ustadzah Aisyah Nur', halaqahGroup: 'Halaqah An-Naba', tahfidzProgressJuz: 6, totalReward: 82, totalViolation: 3 },
    { id: 'snt_07', nis: '2024007', nisn: '0084210017', fullName: 'Bagas Aditya Saputra', gender: 'L', kelasName: 'X TKJ A', jurusan: 'Teknik Komputer & Jaringan', asramaName: 'Asrama Ibnu Sina', blok: 'E', kamarNumber: '109', waliName: 'Bpk. Agus Salim', waliWhatsapp: '081270001007', musyrifName: 'Ust. Abdullah Hakim', halaqahGroup: 'Halaqah Yasin', tahfidzProgressJuz: 4, totalReward: 40, totalViolation: 13 },
    { id: 'snt_08', nis: '2024008', nisn: '0084210018', fullName: 'Hafidz Maulana Akbar', gender: 'L', kelasName: 'XII RPL A', jurusan: 'Rekayasa Perangkat Lunak', asramaName: 'Asrama Al-Fatih', blok: 'A', kamarNumber: '101', waliName: 'Bpk. Zainal Arifin', waliWhatsapp: '081270001008', musyrifName: 'Ust. Abdullah Hakim', halaqahGroup: 'Halaqah Ar-Rahman', tahfidzProgressJuz: 20, totalReward: 112, totalViolation: 5 },
  ];

  seedSantri.forEach((s) => {
    const finalPoints = s.totalReward - s.totalViolation;
    batch.set(doc(db, 'santri', s.id), {
      nis: s.nis,
      nisn: s.nisn,
      fullName: s.fullName,
      photoUrl: '',
      gender: s.gender,
      birthPlace: 'Bandar Lampung',
      birthDate: '2009-05-14',
      kelasName: s.kelasName,
      jurusan: s.jurusan,
      entryYear: 2024,
      asramaName: s.asramaName,
      blok: s.blok,
      kamarNumber: s.kamarNumber,
      waliName: s.waliName,
      waliWhatsapp: s.waliWhatsapp,
      waliUid: '',
      musyrifName: s.musyrifName,
      musyrifUid: '',
      santriUid: '',
      halaqahGroup: s.halaqahGroup,
      tahfidzProgressJuz: s.tahfidzProgressJuz,
      status: 'AKTIF',
      totalReward: s.totalReward,
      totalViolation: s.totalViolation,
      finalPoints,
      tier: calculateTier(finalPoints, DEFAULT_SETTINGS),
      createdAt: now,
      updatedAt: now,
    });
  });

  // 6. Sample Reward Records
  const today = new Date().toISOString().slice(0, 10);
  const sampleRewards = [
    { id: 'rwd_s1', santriId: 'snt_02', santriName: 'Zahra Aulia Rahmadani', santriKelas: 'XI RPL A', santriAsrama: 'Asrama Khadijah', categoryGroup: 'TAHFIDZ', categoryName: 'Menjadi santri tahfidz terbaik', points: 30, eventDate: today, description: 'Menuntaskan tasmi 3 juz dengan predikat mumtaz.', status: 'DISETUJUI' },
    { id: 'rwd_s2', santriId: 'snt_01', santriName: 'Muhammad Farhan Al-Ayyubi', santriKelas: 'XI RPL A', santriAsrama: 'Asrama Al-Fatih', categoryGroup: 'AKADEMIK', categoryName: 'Juara tingkat kabupaten', points: 40, eventDate: today, description: 'Juara 1 LKS Web Technologies tingkat kabupaten.', status: 'DISETUJUI' },
    { id: 'rwd_s3', santriId: 'snt_08', santriName: 'Hafidz Maulana Akbar', santriKelas: 'XII RPL A', santriAsrama: 'Asrama Al-Fatih', categoryGroup: 'IBADAH', categoryName: 'Disiplin selama satu bulan', points: 20, eventDate: today, description: 'Konsisten shalat berjamaah di shaf pertama selama 30 hari.', status: 'DISETUJUI' },
    { id: 'rwd_s4', santriId: 'snt_03', santriName: 'Rayhan Pratama Putra', santriKelas: 'X TKJ A', santriAsrama: 'Asrama Ibnu Sina', categoryGroup: 'KEBERSIHAN', categoryName: 'Kamar terbersih', points: 10, eventDate: today, description: 'Inspeksi pekanan kamar 105 meraih nilai tertinggi.', status: 'PENDING' },
  ];
  sampleRewards.forEach((r) => {
    batch.set(doc(db, 'reward_records', r.id), {
      ...r,
      santriUid: '',
      waliUid: '',
      categoryId: '',
      evidenceNote: 'Dokumentasi kegiatan tersimpan di arsip kesiswaan.',
      giverUid: actor.uid,
      giverName: actor.displayName,
      verifierUid: r.status === 'DISETUJUI' ? actor.uid : '',
      verifierName: r.status === 'DISETUJUI' ? actor.displayName : '',
      verificationNote: r.status === 'DISETUJUI' ? 'Terverifikasi sesuai bukti.' : '',
      createdAt: now,
      updatedAt: now,
    });
  });

  // 7. Sample Violation Records
  const sampleViolations = [
    { id: 'vlt_s1', santriId: 'snt_05', santriName: 'Fikri Ramadhan Hakim', santriKelas: 'XI TKJ A', santriAsrama: 'Asrama Al-Fatih', severity: 'SEDANG', categoryName: 'Tidak mengikuti halaqah tanpa izin', points: -10, eventDate: today, location: 'Masjid Al-Ikhlas', chronology: 'Tidak hadir sesi halaqah ba’da subuh tanpa konfirmasi kepada ustadz.', status: 'DALAM_PEMBINAAN', followUpStatus: 'Tahap 2: Nasihat dan arahan' },
    { id: 'vlt_s2', santriId: 'snt_07', santriName: 'Bagas Aditya Saputra', santriKelas: 'X TKJ A', santriAsrama: 'Asrama Ibnu Sina', severity: 'RINGAN', categoryName: 'Terlambat kegiatan', points: -3, eventDate: today, location: 'Halaman Apel', chronology: 'Datang terlambat 10 menit saat apel pagi.', status: 'PENDING', followUpStatus: 'Menunggu verifikasi admin' },
  ];
  sampleViolations.forEach((v) => {
    batch.set(doc(db, 'violation_records', v.id), {
      ...v,
      santriUid: '',
      waliUid: '',
      categoryId: '',
      evidenceNote: 'Catatan kehadiran musyrif.',
      reporterUid: actor.uid,
      reporterName: actor.displayName,
      requiresSpecialProcedure: false,
      decisionNote: v.status === 'DALAM_PEMBINAAN' ? 'Diarahkan ke pembinaan positif.' : '',
      verifierUid: v.status === 'DALAM_PEMBINAAN' ? actor.uid : '',
      verifierName: v.status === 'DALAM_PEMBINAAN' ? actor.displayName : '',
      createdAt: now,
      updatedAt: now,
    });
  });

  // 8. Sample Point Transactions
  batch.set(doc(db, 'point_transactions', 'ptx_s1'), {
    santriId: 'snt_02', santriName: 'Zahra Aulia Rahmadani', santriUid: '', waliUid: '',
    type: 'REWARD', points: 30, balanceBefore: 115, balanceAfter: 145,
    referenceType: 'REWARD', referenceId: 'rwd_s1',
    description: 'Reward: Menjadi santri tahfidz terbaik',
    createdByUid: actor.uid, createdByName: actor.displayName, createdAt: now,
  });
  batch.set(doc(db, 'point_transactions', 'ptx_s2'), {
    santriId: 'snt_01', santriName: 'Muhammad Farhan Al-Ayyubi', santriUid: '', waliUid: '',
    type: 'REWARD', points: 40, balanceBefore: 92, balanceAfter: 132,
    referenceType: 'REWARD', referenceId: 'rwd_s2',
    description: 'Reward: Juara tingkat kabupaten',
    createdByUid: actor.uid, createdByName: actor.displayName, createdAt: now,
  });
  batch.set(doc(db, 'point_transactions', 'ptx_s3'), {
    santriId: 'snt_05', santriName: 'Fikri Ramadhan Hakim', santriUid: '', waliUid: '',
    type: 'PELANGGARAN', points: -10, balanceBefore: 65, balanceAfter: 55,
    referenceType: 'VIOLATION', referenceId: 'vlt_s1',
    description: 'Pelanggaran (SEDANG): Tidak mengikuti halaqah tanpa izin',
    createdByUid: actor.uid, createdByName: actor.displayName, createdAt: now,
  });

  // 9. Sample Coaching Record
  batch.set(doc(db, 'coaching_records', 'cch_s1'), {
    santriId: 'snt_05', santriName: 'Fikri Ramadhan Hakim', santriUid: '', waliUid: '',
    violationRef: 'Tidak mengikuti halaqah tanpa izin',
    stage: 2, stageLabel: 'Nasihat dan arahan', coachingDate: today,
    coachUid: actor.uid, coachName: 'Ust. Abdullah Hakim',
    method: 'Dialog empat mata dengan pendekatan motivatif Islami',
    behaviorTarget: 'Hadir tepat waktu pada halaqah subuh selama 2 pekan berturut-turut',
    reflectionJournal: 'Saya menyadari pentingnya menjaga adab waktu dan hafalan Al-Qur’an.',
    evaluationDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    evaluationResult: 'Menunjukkan perubahan positif di hari ke-3',
    sharedWithParent: true, requiresPimpinanApproval: false, pimpinanApproved: false,
    status: 'AKTIF', createdAt: now, updatedAt: now,
  });

  // 10. Sample Award
  batch.set(doc(db, 'achievement_awards', 'awd_s1'), {
    program: 'Santri Tahfidz Terbaik', santriId: 'snt_02', santriName: 'Zahra Aulia Rahmadani',
    santriUid: '', waliUid: '', recipientLabel: 'Zahra Aulia Rahmadani (XI RPL A)',
    period: 'Bulan Berjalan', teamScore: 98,
    reason: 'Tasmi 3 juz lancar dengan tajwid dan akhlak sangat baik.',
    status: 'DITERBITKAN', certificateNumber: 'SCMS/LQBS/2026/001',
    nominatedByName: 'Ustadzah Aisyah Nur', approvedByName: DEFAULT_SETTINGS.headmasterName,
    issuedDate: today, createdAt: now, updatedAt: now,
  });

  try {
    await batch.commit();
    await logActivity(actor, 'Inisialisasi Data Awal SCMS', 'Database Sekolah', '8 santri, kategori reward/pelanggaran, master data, dan contoh laporan.');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialSchoolData');
  }
}

export async function exportFullBackupJson(): Promise<Record<string, unknown>> {
  const cols = [
    'settings',
    'master_data',
    'santri',
    'reward_categories',
    'violation_categories',
    'reward_records',
    'violation_records',
    'point_transactions',
    'clarifications',
    'coaching_records',
    'achievement_awards',
    'activity_logs',
  ];
  const backup: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    app: "SCMS - SMK IT Lampung Qur'anic Bilingual School",
    collections: {} as Record<string, unknown[]>,
  };
  const colMap = backup.collections as Record<string, unknown[]>;
  for (const name of cols) {
    colMap[name] = await fetchCollection<Record<string, unknown>>(name, 500);
  }
  return backup;
}
