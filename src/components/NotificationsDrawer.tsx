import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { formatShortDate, NotificationEntry } from '../types';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationEntry[];
  onMarkRead: (id: string) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  onClose,
  notifications,
  onMarkRead,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div className="fixed inset-0 bg-slate-900/35" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-emerald-800" />
            <h3 className="text-base font-bold text-slate-900">Notifikasi</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada notifikasi baru saat ini.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`px-6 py-4 ${n.isRead ? 'bg-white' : 'bg-emerald-50/40'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">
                      <span className="font-medium text-emerald-800">{n.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDate(n.createdAt)}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                  </div>
                  {!n.isRead && (
                    <button
                      onClick={() => onMarkRead(n.id)}
                      className="p-1.5 text-emerald-700 hover:bg-emerald-100 rounded-md shrink-0 cursor-pointer"
                      title="Tandai dibaca"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
