export type UserRole =
  | 'SUPERADMIN'
  | 'PIMPINAN'
  | 'ADMIN_KESISWAAN'
  | 'MUSYRIF'
  | 'USTADZ'
  | 'WALI_KELAS'
  | 'BK'
  | 'WALI_SANTRI'
  | 'SANTRI'
  | 'PENDING';

export type CharacterTier = 'GOLD' | 'SILVER' | 'GREEN' | 'BLUE' | 'REGULAR' | 'PEMBINAAN';

export type RewardGroup =
  | 'IBADAH'
  | 'TAHFIDZ'
  | 'AKHLAK'
  | 'AKADEMIK'
  | 'KEBERSIHAN'
  | 'KEPEMIMPINAN';

export type ViolationSeverity = 'RINGAN' | 'SEDANG' | 'BERAT';

export type RewardStatus = 'DRAFT' | 'PENDING' | 'DISETUJUI' | 'DITOLAK';

export type ViolationStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'MENUNGGU_KLARIFIKASI'
  | 'DALAM_VERIFIKASI'
  | 'DISETUJUI'
  | 'DITOLAK'
  | 'DALAM_PEMBINAAN'
  | 'SELESAI';

export interface UserProfile {
  uid: string;
  email: string;
  username?: string;
  displayName: string;
  role: UserRole;
  phone?: string;
  assignedClass?: string;
  assignedDorm?: string;
  linkedSantriIds?: string;
  photoUrl?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SantriRecord {
  id: string;
  nis: string;
  nisn: string;
  fullName: string;
  photoUrl?: string;
  gender: 'L' | 'P';
  birthPlace?: string;
  birthDate?: string;
  kelasName: string;
  jurusan: string;
  entryYear?: number;
  asramaName: string;
  blok?: string;
  kamarNumber?: string;
  waliName?: string;
  waliWhatsapp?: string;
  waliUid?: string;
  musyrifName?: string;
  musyrifUid?: string;
  santriUid?: string;
  halaqahGroup?: string;
  tahfidzProgressJuz?: number;
  status: 'AKTIF' | 'CUTI' | 'LULUS' | 'PINDAH';
  totalReward: number;
  totalViolation: number;
  finalPoints: number;
  tier: CharacterTier;
  createdAt: string;
  updatedAt: string;
}

export interface RewardCategory {
  id: string;
  group: RewardGroup;
  name: string;
  points: number;
  description?: string;
  active: boolean;
}

export interface ViolationCategory {
  id: string;
  severity: ViolationSeverity;
  name: string;
  points: number;
  requiresSpecialProcedure: boolean;
  description?: string;
  active: boolean;
}

export interface RewardEntry {
  id: string;
  santriId: string;
  santriName: string;
  santriKelas?: string;
  santriAsrama?: string;
  santriUid?: string;
  waliUid?: string;
  categoryId?: string;
  categoryGroup: RewardGroup | string;
  categoryName: string;
  points: number;
  eventDate: string;
  description?: string;
  evidenceNote?: string;
  giverUid: string;
  giverName: string;
  status: RewardStatus;
  verifierUid?: string;
  verifierName?: string;
  verificationNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ViolationEntry {
  id: string;
  santriId: string;
  santriName: string;
  santriKelas?: string;
  santriAsrama?: string;
  santriUid?: string;
  waliUid?: string;
  categoryId?: string;
  severity: ViolationSeverity;
  categoryName: string;
  points: number;
  eventDate: string;
  location: string;
  chronology: string;
  evidenceNote?: string;
  reporterUid: string;
  reporterName: string;
  requiresSpecialProcedure?: boolean;
  status: ViolationStatus;
  decisionNote?: string;
  verifierUid?: string;
  verifierName?: string;
  followUpStatus?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PointTransaction {
  id: string;
  santriId: string;
  santriName: string;
  santriUid?: string;
  waliUid?: string;
  type: 'REWARD' | 'PELANGGARAN' | 'PENYESUAIAN';
  points: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceType?: string;
  referenceId?: string;
  description: string;
  createdByUid: string;
  createdByName: string;
  createdAt: string;
}

export interface ClarificationEntry {
  id: string;
  violationId: string;
  santriId: string;
  santriName?: string;
  santriUid?: string;
  waliUid?: string;
  type: 'KLARIFIKASI' | 'BANDING';
  authorUid: string;
  authorName: string;
  authorRole?: string;
  message: string;
  response?: string;
  status: 'MENUNGGU' | 'DIPERIKSA' | 'DITERIMA' | 'DITOLAK';
  createdAt: string;
  updatedAt: string;
}

export interface CoachingEntry {
  id: string;
  santriId: string;
  santriName: string;
  santriUid?: string;
  waliUid?: string;
  violationRef?: string;
  stage: number;
  stageLabel: string;
  coachingDate: string;
  coachUid: string;
  coachName: string;
  method?: string;
  behaviorTarget: string;
  reflectionJournal?: string;
  evaluationDate?: string;
  evaluationResult?: string;
  sharedWithParent?: boolean;
  requiresPimpinanApproval?: boolean;
  pimpinanApproved?: boolean;
  status: 'AKTIF' | 'EVALUASI' | 'SELESAI';
  createdAt: string;
  updatedAt: string;
}

export interface CounselingEntry {
  id: string;
  santriId: string;
  santriName: string;
  sessionDate: string;
  counselorUid: string;
  counselorName: string;
  topic: string;
  confidentialNotes: string;
  followUpPlan?: string;
  behaviorChangeStatus: 'PROSES' | 'MEMBAIK' | 'STABIL' | 'PERLU_LANJUTAN';
  createdAt: string;
  updatedAt: string;
}

export interface CounselingAccessLog {
  id: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  action: string;
  createdAt: string;
}

export interface AwardEntry {
  id: string;
  program: string;
  santriId?: string;
  santriName?: string;
  santriUid?: string;
  waliUid?: string;
  recipientLabel: string;
  period: string;
  teamScore?: number;
  reason?: string;
  status: 'NOMINASI' | 'DISETUJUI' | 'DITERBITKAN';
  certificateNumber?: string;
  nominatedByName?: string;
  approvedByName?: string;
  issuedDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationEntry {
  id: string;
  targetUid?: string;
  targetRole?: string;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  target: string;
  detail?: string;
  createdAt: string;
}

export interface SystemSettings {
  schoolName: string;
  tagline: string;
  activeAcademicYear: string;
  activeSemester: string;
  whatsappEnabled: boolean;
  whatsappSenderNote: string;
  goldThreshold: number;
  silverThreshold: number;
  greenThreshold: number;
  blueThreshold: number;
  headmasterName: string;
  kesiswaanHeadName: string;
  seeded: boolean;
  updatedAt: string;
}

export interface MasterDataItem {
  id: string;
  type: 'KELAS' | 'ASRAMA' | 'KAMAR' | 'PEGAWAI' | 'ACADEMIC_YEAR' | 'SEMESTER';
  name: string;
  code?: string;
  meta?: string;
  active: boolean;
}

export type NavPage =
  | 'dashboard'
  | 'santri'
  | 'rewards'
  | 'violations'
  | 'ledger'
  | 'coaching'
  | 'counseling'
  | 'leaderboard'
  | 'portal-wali'
  | 'portal-santri'
  | 'reports'
  | 'settings';

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPERADMIN: 'Superadmin',
  PIMPINAN: 'Pimpinan Pesantren',
  ADMIN_KESISWAAN: 'Admin Kesiswaan',
  MUSYRIF: 'Musyrif / Musyrifah',
  USTADZ: 'Ustadz / Ustadzah',
  WALI_KELAS: 'Wali Kelas / Guru',
  BK: 'BK / Konselor',
  WALI_SANTRI: 'Wali Santri',
  SANTRI: 'Santri',
  PENDING: 'Menunggu Aktivasi',
};

export const REWARD_GROUP_LABELS: Record<RewardGroup, string> = {
  IBADAH: 'Ibadah & Kedisiplinan',
  TAHFIDZ: "Tahfidz Al-Qur'an",
  AKHLAK: 'Akhlak & Adab',
  AKADEMIK: 'Akademik',
  KEBERSIHAN: 'Kebersihan & Kemandirian',
  KEPEMIMPINAN: 'Kepemimpinan',
};

export const SEVERITY_LABELS: Record<ViolationSeverity, string> = {
  RINGAN: 'Ringan',
  SEDANG: 'Sedang',
  BERAT: 'Berat',
};

export const VIOLATION_STATUS_LABELS: Record<ViolationStatus, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending',
  MENUNGGU_KLARIFIKASI: 'Menunggu Klarifikasi',
  DALAM_VERIFIKASI: 'Dalam Verifikasi',
  DISETUJUI: 'Disetujui',
  DITOLAK: 'Ditolak',
  DALAM_PEMBINAAN: 'Dalam Pembinaan',
  SELESAI: 'Selesai',
};

export const REWARD_STATUS_LABELS: Record<RewardStatus, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending',
  DISETUJUI: 'Disetujui',
  DITOLAK: 'Ditolak',
};

export const COACHING_STAGES: { stage: number; label: string }[] = [
  { stage: 1, label: 'Teguran personal' },
  { stage: 2, label: 'Nasihat dan arahan' },
  { stage: 3, label: 'Refleksi diri' },
  { stage: 4, label: 'Pembinaan oleh musyrif/musyrifah' },
  { stage: 5, label: 'Konseling oleh BK' },
  { stage: 6, label: 'Pertemuan dengan wali santri' },
  { stage: 7, label: 'Evaluasi oleh tim kesiswaan' },
  { stage: 8, label: 'Tindak lanjut pimpinan jika diperlukan' },
];

export const AWARD_PROGRAMS = [
  'Santri Teladan Bulanan',
  'Santri Tahfidz Terbaik',
  'Santri Paling Disiplin',
  'Santri Berakhlak Terbaik',
  'Santri Berprestasi Akademik',
  'Santri Paling Mandiri',
  'Kamar Terbersih',
  'Kelompok Halaqah Terbaik',
];

export function calculateTier(
  points: number,
  thresholds?: Pick<SystemSettings, 'goldThreshold' | 'silverThreshold' | 'greenThreshold' | 'blueThreshold'>
): CharacterTier {
  const gold = thresholds?.goldThreshold ?? 100;
  const silver = thresholds?.silverThreshold ?? 75;
  const green = thresholds?.greenThreshold ?? 50;
  const blue = thresholds?.blueThreshold ?? 25;
  if (points >= gold) return 'GOLD';
  if (points >= silver) return 'SILVER';
  if (points >= green) return 'GREEN';
  if (points >= blue) return 'BLUE';
  if (points >= 0) return 'REGULAR';
  return 'PEMBINAAN';
}

export const TIER_META: Record<CharacterTier, { label: string; colorClass: string; chartColor: string }> = {
  GOLD: { label: 'Gold', colorClass: 'text-amber-700', chartColor: '#C5962C' },
  SILVER: { label: 'Silver', colorClass: 'text-slate-600', chartColor: '#64748B' },
  GREEN: { label: 'Green', colorClass: 'text-emerald-700', chartColor: '#059669' },
  BLUE: { label: 'Blue', colorClass: 'text-blue-700', chartColor: '#1D4ED8' },
  REGULAR: { label: 'Regular', colorClass: 'text-slate-500', chartColor: '#94A3B8' },
  PEMBINAAN: { label: 'Pembinaan', colorClass: 'text-rose-700', chartColor: '#BE123C' },
};

export function isStaffRole(role: UserRole): boolean {
  return ['SUPERADMIN', 'PIMPINAN', 'ADMIN_KESISWAAN', 'MUSYRIF', 'USTADZ', 'WALI_KELAS', 'BK'].includes(role);
}

export function canVerifyRole(role: UserRole): boolean {
  return ['SUPERADMIN', 'PIMPINAN', 'ADMIN_KESISWAAN'].includes(role);
}

export function canManageMasterRole(role: UserRole): boolean {
  return ['SUPERADMIN', 'ADMIN_KESISWAAN'].includes(role);
}

export function canAccessCounseling(role: UserRole): boolean {
  return ['SUPERADMIN', 'BK'].includes(role);
}

export function formatShortDate(iso: string | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function safeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}
