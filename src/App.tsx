/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Bell, LogOut, Menu } from 'lucide-react';
import { auth, BOOTSTRAP_SUPERADMIN_EMAIL, db, SCHOOL_LOGO_URL, testConnection } from './firebase';
import {
  ActivityLogEntry,
  AwardEntry,
  canAccessCounseling,
  ClarificationEntry,
  CoachingEntry,
  isStaffRole,
  MasterDataItem,
  NavPage,
  NotificationEntry,
  PointTransaction,
  RewardCategory,
  RewardEntry,
  ROLE_LABELS,
  SantriRecord,
  SystemSettings,
  UserProfile,
  UserRole,
  ViolationCategory,
  ViolationEntry,
} from './types';
import {
  DEFAULT_SETTINGS,
  fetchCollection,
  loadSettings,
  markNotificationRead,
  seedInitialSchoolData,
} from './services/dataService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { DashboardView } from './components/DashboardView';
import { SantriView } from './components/SantriView';
import { RewardsView } from './components/RewardsView';
import { ViolationsView } from './components/ViolationsView';
import { PointsLedgerView } from './components/PointsLedgerView';
import { CoachingView } from './components/CoachingView';
import { CounselingView } from './components/CounselingView';
import { LeaderboardAwardsView } from './components/LeaderboardAwardsView';
import { PortalsView } from './components/PortalsView';
import { ReportsView } from './components/ReportsView';
import { AdminSettingsView } from './components/AdminSettingsView';

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard Utama',
  santri: 'Master Data Santri',
  rewards: 'Reward & Poin Prestasi',
  violations: 'Pelanggaran & Klarifikasi',
  ledger: 'Buku Besar Poin',
  coaching: 'Pembinaan Karakter Santri',
  counseling: 'Konseling BK (Rahasia)',
  leaderboard: 'Leaderboard & Piagam',
  'portal-wali': 'Portal Wali Santri',
  'portal-santri': 'Portal Santri',
  reports: 'Laporan & Analisis',
  settings: 'Pengaturan & Audit',
};

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Shared Firestore state
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [santri, setSantri] = useState<SantriRecord[]>([]);
  const [rewardCategories, setRewardCategories] = useState<RewardCategory[]>([]);
  const [violationCategories, setViolationCategories] = useState<ViolationCategory[]>([]);
  const [rewards, setRewards] = useState<RewardEntry[]>([]);
  const [violations, setViolations] = useState<ViolationEntry[]>([]);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [clarifications, setClarifications] = useState<ClarificationEntry[]>([]);
  const [coaching, setCoaching] = useState<CoachingEntry[]>([]);
  const [awards, setAwards] = useState<AwardEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationEntry[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [masterData, setMasterData] = useState<MasterDataItem[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFbUser(u);
      if (u) {
        try {
          const ref = doc(db, 'users', u.uid);
          const snap = await getDoc(ref);
          const now = new Date().toISOString();
          if (snap.exists()) {
            const p = snap.data() as UserProfile;
            setProfile(p);
            if (p.role === 'WALI_SANTRI') setActivePage('portal-wali');
            else if (p.role === 'SANTRI') setActivePage('portal-santri');
            else setActivePage('dashboard');
          } else {
            const isBootstrap = u.email === BOOTSTRAP_SUPERADMIN_EMAIL && u.emailVerified;
            const newProfile: UserProfile = {
              uid: u.uid,
              email: u.email || '',
              displayName: u.displayName || u.email?.split('@')[0] || 'Pengguna SCMS',
              role: isBootstrap ? 'SUPERADMIN' : 'PENDING',
              photoUrl: u.photoURL || '',
              active: true,
              createdAt: now,
              updatedAt: now,
            };
            await setDoc(ref, newProfile);
            setProfile(newProfile);
            setActivePage(isBootstrap ? 'dashboard' : 'leaderboard');
          }
        } catch {
          setLoadError('Tidak dapat memuat profil akun. Pastikan email Anda terverifikasi.');
        }
      } else {
        setProfile(null);
        setPreviewRole(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const effectiveRole: UserRole = (profile?.role === 'SUPERADMIN' && previewRole) ? previewRole : (profile?.role || 'PENDING');

  const refreshAllData = useCallback(async () => {
    if (!profile || profile.role === 'PENDING' || !profile.active) return;
    setLoadingData(true);
    setLoadError('');
    try {
      const staff = isStaffRole(profile.role);
      const adminOrPimpinan = ['SUPERADMIN', 'PIMPINAN', 'ADMIN_KESISWAAN'].includes(profile.role);

      const sCfg = await loadSettings();
      setSettings(sCfg);

      const [rCats, vCats, md] = await Promise.all([
        fetchCollection<RewardCategory>('reward_categories', 100),
        fetchCollection<ViolationCategory>('violation_categories', 100),
        fetchCollection<MasterDataItem>('master_data', 100),
      ]);
      setRewardCategories(rCats);
      setViolationCategories(vCats);
      setMasterData(md);

      if (staff) {
        const [sList, rList, vList, txList, clList, chList, awList, nList] = await Promise.all([
          fetchCollection<SantriRecord>('santri', 250),
          fetchCollection<RewardEntry>('reward_records', 200),
          fetchCollection<ViolationEntry>('violation_records', 200),
          fetchCollection<PointTransaction>('point_transactions', 250),
          fetchCollection<ClarificationEntry>('clarifications', 150),
          fetchCollection<CoachingEntry>('coaching_records', 150),
          fetchCollection<AwardEntry>('achievement_awards', 100),
          fetchCollection<NotificationEntry>('notifications', 50, [{ field: 'targetRole', op: '==', value: profile.role }]),
        ]);
        setSantri(sList.sort((a, b) => a.fullName.localeCompare(b.fullName)));
        setRewards(rList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setViolations(vList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setTransactions(txList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setClarifications(clList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setCoaching(chList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setAwards(awList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setNotifications(nList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      } else {
        const uidField = profile.role === 'WALI_SANTRI' ? 'waliUid' : 'santriUid';
        const [sList, rList, vList, txList, chList, awList, nList] = await Promise.all([
          fetchCollection<SantriRecord>('santri', 20, [{ field: uidField, op: '==', value: profile.uid }]),
          fetchCollection<RewardEntry>('reward_records', 50, [{ field: uidField, op: '==', value: profile.uid }]),
          fetchCollection<ViolationEntry>('violation_records', 50, [{ field: uidField, op: '==', value: profile.uid }]),
          fetchCollection<PointTransaction>('point_transactions', 80, [{ field: uidField, op: '==', value: profile.uid }]),
          fetchCollection<CoachingEntry>(
            'coaching_records',
            30,
            profile.role === 'WALI_SANTRI'
              ? [{ field: uidField, op: '==', value: profile.uid }, { field: 'sharedWithParent', op: '==', value: true }]
              : [{ field: uidField, op: '==', value: profile.uid }]
          ),
          fetchCollection<AwardEntry>('achievement_awards', 30, [{ field: 'status', op: '==', value: 'DITERBITKAN' }]),
          fetchCollection<NotificationEntry>('notifications', 30, [{ field: 'targetUid', op: '==', value: profile.uid }]),
        ]);
        setSantri(sList);
        setRewards(rList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setViolations(vList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setTransactions(txList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setCoaching(chList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setAwards(awList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setNotifications(nList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      }

      if (adminOrPimpinan) {
        const [uList, logs] = await Promise.all([
          fetchCollection<UserProfile>('users', 100),
          fetchCollection<ActivityLogEntry>('activity_logs', 100),
        ]);
        setUsers(uList);
        setActivityLogs(logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      }
    } catch {
      setLoadError('Sebagian data tidak dapat dimuat. Pastikan aturan akses akun Anda sudah aktif.');
    } finally {
      setLoadingData(false);
    }
  }, [profile]);

  useEffect(() => {
    if (profile && profile.role !== 'PENDING' && profile.active) {
      refreshAllData();
    }
  }, [profile, refreshAllData]);

  const handleSeed = async () => {
    if (!profile) return;
    setSeeding(true);
    try {
      await seedInitialSchoolData(profile);
      await refreshAllData();
    } finally {
      setSeeding(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7F6]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600">Memuat SCMS...</p>
        </div>
      </div>
    );
  }

  if (!fbUser || !profile) {
    return <LoginView />;
  }

  if (profile.role === 'PENDING' || !profile.active) {
    return (
      <div className="min-h-screen bg-[#F5F7F6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <img
            src={SCHOOL_LOGO_URL}
            alt="Logo SMK IT LQBS"
            referrerPolicy="no-referrer"
            className="w-16 h-16 object-contain mx-auto"
          />
          <h2 className="text-xl font-bold text-slate-900">
            {profile.active ? 'Menunggu Aktivasi Role' : 'Akun Nonaktif'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Akun <strong>{profile.email}</strong> telah terdaftar. Silakan hubungi Superadmin atau
            Admin Kesiswaan sekolah untuk menetapkan role akses Anda.
          </p>
          <p className="text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 break-all">
            UID: {profile.uid}
          </p>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#064E3B] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="min-h-screen bg-[#F5F7F6] flex">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        effectiveRole={effectiveRole}
        displayName={profile.displayName}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate whitespace-nowrap">
                {PAGE_TITLES[activePage]}
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-500 truncate whitespace-nowrap">
                {settings.schoolName} · TA {settings.activeAcademicYear} {settings.activeSemester}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {profile.role === 'SUPERADMIN' && (
              <select
                value={previewRole || 'SUPERADMIN'}
                onChange={(e) => {
                  const r = e.target.value as UserRole;
                  setPreviewRole(r === 'SUPERADMIN' ? null : r);
                  if (r === 'WALI_SANTRI') setActivePage('portal-wali');
                  else if (r === 'SANTRI') setActivePage('portal-santri');
                  else if (r === 'BK') setActivePage('counseling');
                  else setActivePage('dashboard');
                }}
                aria-label="Pratinjau Role"
                className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 text-slate-800 max-w-[170px]"
              >
                {(['SUPERADMIN', 'PIMPINAN', 'ADMIN_KESISWAAN', 'MUSYRIF', 'USTADZ', 'WALI_KELAS', 'BK', 'WALI_SANTRI', 'SANTRI'] as UserRole[]).map((r) => (
                  <option key={r} value={r}>Mode: {ROLE_LABELS[r]}</option>
                ))}
              </select>
            )}
            <button
              onClick={() => setNotifOpen(true)}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Buka notifikasi"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loadError && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {loadError}
            </div>
          )}

          {loadingData && santri.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
              Memuat data SCMS...
            </div>
          ) : (
            <>
              {activePage === 'dashboard' && isStaffRole(effectiveRole) && (
                <DashboardView
                  santri={santri}
                  rewards={rewards}
                  violations={violations}
                  coaching={coaching}
                  awards={awards}
                  effectiveRole={effectiveRole}
                  seeded={settings.seeded}
                  seeding={seeding}
                  onSeedData={handleSeed}
                  onNavigate={setActivePage}
                />
              )}

              {activePage === 'santri' && isStaffRole(effectiveRole) && (
                <SantriView
                  santri={santri}
                  transactions={transactions}
                  actor={profile}
                  effectiveRole={effectiveRole}
                  settings={settings}
                  onRefresh={refreshAllData}
                />
              )}

              {activePage === 'rewards' && isStaffRole(effectiveRole) && (
                <RewardsView
                  santri={santri}
                  categories={rewardCategories}
                  rewards={rewards}
                  actor={profile}
                  effectiveRole={effectiveRole}
                  settings={settings}
                  onRefresh={refreshAllData}
                />
              )}

              {activePage === 'violations' && isStaffRole(effectiveRole) && (
                <ViolationsView
                  santri={santri}
                  categories={violationCategories}
                  violations={violations}
                  clarifications={clarifications}
                  actor={profile}
                  effectiveRole={effectiveRole}
                  settings={settings}
                  onRefresh={refreshAllData}
                />
              )}

              {activePage === 'ledger' && isStaffRole(effectiveRole) && (
                <PointsLedgerView
                  santri={santri}
                  transactions={transactions}
                  actor={profile}
                  effectiveRole={effectiveRole}
                  settings={settings}
                  onRefresh={refreshAllData}
                />
              )}

              {activePage === 'coaching' && isStaffRole(effectiveRole) && (
                <CoachingView
                  santri={santri}
                  records={coaching}
                  actor={profile}
                  effectiveRole={effectiveRole}
                  onRefresh={refreshAllData}
                />
              )}

              {activePage === 'counseling' && canAccessCounseling(effectiveRole) && (
                <CounselingView santri={santri} actor={profile} />
              )}

              {activePage === 'leaderboard' && (
                <LeaderboardAwardsView
                  santri={santri}
                  rewards={rewards}
                  awards={awards}
                  actor={profile}
                  effectiveRole={effectiveRole}
                  settings={settings}
                  onRefresh={refreshAllData}
                />
              )}

              {activePage === 'portal-wali' && (
                <PortalsView
                  mode="wali"
                  santri={santri}
                  rewards={rewards}
                  violations={violations}
                  transactions={transactions}
                  coaching={coaching}
                  awards={awards}
                  actor={profile}
                  settings={settings}
                  isPreviewMode={profile.role === 'SUPERADMIN' || profile.role === 'PIMPINAN'}
                  onRefresh={refreshAllData}
                />
              )}

              {activePage === 'portal-santri' && (
                <PortalsView
                  mode="santri"
                  santri={santri}
                  rewards={rewards}
                  violations={violations}
                  transactions={transactions}
                  coaching={coaching}
                  awards={awards}
                  actor={profile}
                  settings={settings}
                  isPreviewMode={profile.role === 'SUPERADMIN' || profile.role === 'PIMPINAN'}
                  onRefresh={refreshAllData}
                />
              )}

              {activePage === 'reports' && isStaffRole(effectiveRole) && (
                <ReportsView
                  santri={santri}
                  rewards={rewards}
                  violations={violations}
                  coaching={coaching}
                  settings={settings}
                />
              )}

              {activePage === 'settings' && ['SUPERADMIN', 'ADMIN_KESISWAAN', 'PIMPINAN'].includes(effectiveRole) && (
                <AdminSettingsView
                  users={users}
                  rewardCategories={rewardCategories}
                  violationCategories={violationCategories}
                  masterData={masterData}
                  activityLogs={activityLogs}
                  settings={settings}
                  actor={profile}
                  effectiveRole={effectiveRole}
                  onRefresh={refreshAllData}
                />
              )}
            </>
          )}
        </main>
      </div>

      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        onMarkRead={async (id) => {
          await markNotificationRead(id);
          setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
