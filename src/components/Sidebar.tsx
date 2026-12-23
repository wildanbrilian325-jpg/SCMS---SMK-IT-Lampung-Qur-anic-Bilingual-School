import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  FileText,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  Lock,
  LogOut,
  ScrollText,
  Settings,
  ShieldAlert,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { SCHOOL_LOGO_URL } from '../firebase';
import { canAccessCounseling, isStaffRole, NavPage, ROLE_LABELS, UserRole } from '../types';

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  effectiveRole: UserRole;
  displayName: string;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.FC<{ className?: string }>;
  visible: (role: UserRole) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, visible: (r) => isStaffRole(r) },
  { id: 'santri', label: 'Master Santri', icon: Users, visible: (r) => isStaffRole(r) },
  { id: 'rewards', label: 'Reward & Prestasi', icon: Award, visible: (r) => isStaffRole(r) },
  { id: 'violations', label: 'Pelanggaran', icon: ShieldAlert, visible: (r) => isStaffRole(r) },
  { id: 'ledger', label: 'Buku Poin', icon: ScrollText, visible: (r) => isStaffRole(r) },
  { id: 'coaching', label: 'Pembinaan Santri', icon: HeartHandshake, visible: (r) => isStaffRole(r) },
  { id: 'counseling', label: 'Konseling BK', icon: Lock, visible: (r) => canAccessCounseling(r) },
  { id: 'leaderboard', label: 'Leaderboard & Piagam', icon: Trophy, visible: () => true },
  { id: 'portal-wali', label: 'Portal Wali Santri', icon: UserCheck, visible: (r) => r === 'WALI_SANTRI' || r === 'SUPERADMIN' || r === 'PIMPINAN' },
  { id: 'portal-santri', label: 'Portal Santri', icon: GraduationCap, visible: (r) => r === 'SANTRI' || r === 'SUPERADMIN' || r === 'PIMPINAN' },
  { id: 'reports', label: 'Laporan & Ekspor', icon: FileText, visible: (r) => ['SUPERADMIN', 'PIMPINAN', 'ADMIN_KESISWAAN', 'WALI_KELAS', 'USTADZ', 'MUSYRIF', 'BK'].includes(r) },
  { id: 'settings', label: 'Pengaturan & Audit', icon: Settings, visible: (r) => ['SUPERADMIN', 'ADMIN_KESISWAAN', 'PIMPINAN'].includes(r) },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  effectiveRole,
  displayName,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const [logoError, setLogoError] = useState(false);
  const visibleItems = NAV_ITEMS.filter((item) => item.visible(effectiveRole));

  const content = (
    <div className="flex flex-col h-full bg-[#063A2C] text-emerald-50 w-[264px]">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {!logoError ? (
            <div className="w-10 h-10 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
              <img
                src={SCHOOL_LOGO_URL}
                alt="Logo SMK IT LQBS"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-lg bg-emerald-800 flex items-center justify-center text-amber-300 font-bold text-xs shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate whitespace-nowrap">SCMS LQBS</p>
            <p className="text-[11px] text-amber-300/90 truncate whitespace-nowrap">SMK IT Lampung</p>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-emerald-200 hover:bg-white/10 cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectPage(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#047857] text-white'
                  : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-emerald-300/80'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-white/10">
        <div className="mb-3 min-w-0">
          <p className="text-sm font-semibold text-white truncate">{displayName}</p>
          <p className="text-xs text-amber-300/90 truncate">{ROLE_LABELS[effectiveRole]}</p>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-emerald-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0 no-print">
        {content}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={onCloseMobile} />
          <aside className="relative z-10 h-full shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
};
