import React, { useState } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { auth, SCHOOL_LOGO_URL } from '../firebase';

interface LoginViewProps {
  onSuccess?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = () => {
  const [mode, setMode] = useState<'google' | 'email'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [logoError, setLogoError] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Jendela masuk Google ditutup sebelum selesai.');
      } else {
        setError('Gagal masuk dengan akun Google. Silakan coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Metode Email/Password belum diaktifkan pada proyek autentikasi. Gunakan tombol "Masuk dengan Google", atau aktifkan provider Email/Password melalui Firebase Console → Authentication → Sign-in method.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
        setError('Email atau kata sandi tidak sesuai.');
      } else {
        setError('Tidak dapat masuk saat ini. Periksa kembali email dan kata sandi Anda.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] flex flex-col lg:flex-row">
      {/* Left Institutional Brand Panel */}
      <div className="lg:w-[52%] bg-[#063A2C] text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        {/* Subtle Islamic geometric hairline pattern via SVG */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern id="islamicGrid" width="80" height="80" patternUnits="userSpaceOnUse">
              <path d="M40 0 L80 40 L40 80 L0 40 Z" fill="none" stroke="#C5962C" strokeWidth="1" />
              <rect x="20" y="20" width="40" height="40" fill="none" stroke="#FFFFFF" strokeWidth="0.7" />
              <circle cx="40" cy="40" r="8" fill="none" stroke="#C5962C" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#islamicGrid)" />
        </svg>

        <div className="relative z-10 flex items-center gap-4">
          {!logoError ? (
            <div className="w-16 h-16 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
              <img
                src={SCHOOL_LOGO_URL}
                alt="Logo SMK IT Lampung Qur'anic Bilingual School"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-xl bg-white/10 border border-amber-400/40 flex items-center justify-center text-amber-300 font-bold text-lg shrink-0">
              LQBS
            </div>
          )}
          <div>
            <p className="text-xs font-medium tracking-wide text-amber-300">
              SMK IT Lampung Qur&apos;anic Bilingual School
            </p>
            <h1 className="text-xl lg:text-2xl font-bold text-white leading-tight">
              Student Character Management System
            </h1>
          </div>
        </div>

        <div className="relative z-10 my-12 lg:my-0 max-w-xl">
          <h2 className="text-3xl lg:text-4xl font-bold text-white leading-[1.2] text-balance mb-5">
            Building Noble Character, Discipline, Achievement, and Qur&apos;anic Generation.
          </h2>
          <p className="text-emerald-100/90 text-base leading-relaxed mb-8">
            Sistem informasi manajemen penghargaan dan pembinaan kedisiplinan santri yang positif,
            transparan, objektif, terukur, dan berorientasi pada pembentukan akhlakul karimah.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-white/15 pt-6">
            <div>
              <p className="text-2xl font-bold text-amber-300 tabular-nums">9 Role</p>
              <p className="text-xs text-emerald-100/80 mt-1">
                Akses terukur dari Superadmin hingga Santri &amp; Wali
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-300 tabular-nums">8 Tahap</p>
              <p className="text-xs text-emerald-100/80 mt-1">
                Alur pembinaan positif &amp; konseling rahasia BK
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-300 tabular-nums">100%</p>
              <p className="text-xs text-emerald-100/80 mt-1">
                Riwayat poin transparan &amp; tidak dapat dihapus
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-emerald-200/75 flex flex-wrap items-center gap-2">
          <span>Ibadah &amp; Kedisiplinan</span>
          <span aria-hidden="true">·</span>
          <span>Tahfidz Al-Qur&apos;an</span>
          <span aria-hidden="true">·</span>
          <span>Akhlak &amp; Adab</span>
          <span aria-hidden="true">·</span>
          <span>Akademik</span>
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Masuk ke SCMS</h2>
            <p className="text-sm text-slate-600 mt-1">
              Gunakan akun terdaftar sekolah untuk mengakses portal sesuai kewenangan Anda.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('google');
                setError('');
              }}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'google'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Akun Google
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('email');
                setError('');
              }}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'email'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Email &amp; Password
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
              {error}
            </div>
          )}

          {mode === 'google' ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-[#064E3B] hover:bg-[#063A2C] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#FBBF24"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#FFFFFF"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#A7F3D0"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#FCD34D"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {loading ? 'Memproses...' : 'Masuk dengan Google'}
              </button>

              <p className="text-xs text-slate-500 leading-relaxed text-center">
                Akses pertama kali oleh akun baru akan masuk dalam status menunggu aktivasi role oleh
                Superadmin sekolah.
              </p>
            </div>
          ) : (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5" htmlFor="login-email">
                  Email / Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@smkitlqbs.sch.id"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5" htmlFor="login-password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#064E3B] hover:bg-[#063A2C] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Memproses...' : 'Masuk'}
              </button>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Seluruh perubahan poin diverifikasi secara berjenjang dan catatan konseling BK dijaga
              kerahasiaannya dengan kontrol akses berbasis role.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
