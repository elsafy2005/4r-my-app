import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Copy, Gamepad2, MessageCircle, Pin, Sparkles, Tag, Tags, X } from 'lucide-react';
import {
  ANNOUNCEMENT_KIND_LABELS,
  AnnouncementKind,
  announcementKindFromKey,
  labelForCategoryKey,
  LiveStoreSettings,
  StoreAnnouncement,
  UserDirectNotification
} from '../types/store';

interface Props {
  open: boolean;
  announcements: StoreAnnouncement[];
  userNotifications: UserDirectNotification[];
  storeSettings: LiveStoreSettings;
  onClose: () => void;
  onMarkAllSeen: () => void;
  onMarkUserNotificationRead: (notificationId: string) => Promise<void>;
  onApplyPromo: (code: string) => void;
  onNavigateGame: (gameId: string) => void;
  onNavigateCategory: (categoryKey: string) => void;
}

export const StoreAnnouncementsModal: React.FC<Props> = ({
  open,
  announcements,
  userNotifications,
  storeSettings,
  onClose,
  onMarkAllSeen,
  onMarkUserNotificationRead,
  onApplyPromo,
  onNavigateGame,
  onNavigateCategory
}) => {
  const [highlightedIds, setHighlightedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!open) return;
    onMarkAllSeen();
    const unread = userNotifications.filter((n) => !n.isRead);
    if (unread.length > 0) {
      setHighlightedIds((prev) => {
        const next = new Set(prev);
        unread.forEach((n) => next.add(n.id));
        return next;
      });
      unread.forEach((n) => {
        void onMarkUserNotificationRead(n.id);
      });
    }
  }, [open, userNotifications, onMarkAllSeen, onMarkUserNotificationRead]);

  if (!open) return null;

  const hasAnyContent = userNotifications.length > 0 || announcements.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">إشعارات وعروض 4R</h2>
              <p className="text-xs text-[var(--text-muted)]">أحدث التنبيهات والرسائل الخاصة من الإدارة</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!hasAnyContent ? (
          <div className="rounded-2xl bg-[var(--bg-card)] p-8 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <p className="text-sm font-bold">لا توجد إشعارات حالياً</p>
            <p className="text-xs text-[var(--text-muted)]">تابعنا لاحقاً لأحدث العروض والخصومات.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {userNotifications.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold text-cyan-400 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5" />
                  رسائل وتحديثات خاصة لحسابك
                </p>
                {userNotifications.map((notif) => {
                  const isNew = !notif.isRead || highlightedIds.has(notif.id);
                  return (
                    <div
                      key={notif.id}
                      className={`rounded-2xl bg-[var(--bg-card)] border p-4 space-y-2.5 ${
                        isNew ? 'border-cyan-400/50' : 'border-[var(--border-color)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-500/15 text-indigo-300">
                          {notif.senderName || 'إدارة 4R ONLINE'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                            isNew ? 'text-cyan-400' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          <CheckCheck className="w-3 h-3" />
                          {isNew ? 'جديد' : 'تمت القراءة'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-extrabold text-sm">{notif.title}</h3>
                        <p className="text-xs text-[var(--text-muted)] leading-relaxed whitespace-pre-line">
                          {notif.message}
                        </p>
                      </div>

                      {notif.promoCode && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyPromo(notif.promoCode!);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold hover:bg-amber-500/25 cursor-pointer"
                        >
                          <Tag className="w-3.5 h-3.5" />
                          تفعيل كود {notif.promoCode}
                          <Copy className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {announcements.length > 0 && (
              <div className="space-y-3">
                {userNotifications.length > 0 && (
                  <p className="text-xs font-extrabold text-[var(--text-muted)]">
                    الإشعارات والعروض العامة
                  </p>
                )}
                {announcements.map((ann) => {
                  const kind = announcementKindFromKey(ann.kind);
                  const badgeColor =
                    kind === AnnouncementKind.ALERT
                      ? 'bg-rose-500/15 text-rose-400'
                      : kind === AnnouncementKind.PRODUCT
                        ? 'bg-cyan-500/15 text-cyan-400'
                        : 'bg-amber-500/15 text-amber-400';

                  return (
                    <div
                      key={ann.id}
                      className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${badgeColor}`}>
                          {ANNOUNCEMENT_KIND_LABELS[kind]}
                        </span>
                        {ann.pinned && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--primary)]">
                            <Pin className="w-3 h-3" /> مثبّت
                          </span>
                        )}
                      </div>

                      {ann.imageData && (
                        <img
                          src={ann.imageData}
                          alt={ann.titleAr}
                          className="w-full h-36 object-cover rounded-xl"
                        />
                      )}

                      <div className="space-y-1">
                        <h3 className="font-extrabold text-sm">{ann.titleAr}</h3>
                        <p className="text-xs text-[var(--text-muted)] leading-relaxed whitespace-pre-line">
                          {ann.bodyAr}
                        </p>
                      </div>

                      {(ann.promoCode || ann.targetGameId || ann.targetCategoryKey) && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {ann.promoCode && (
                            <button
                              type="button"
                              onClick={() => {
                                onApplyPromo(ann.promoCode!);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold hover:bg-amber-500/25 cursor-pointer"
                            >
                              <Tag className="w-3.5 h-3.5" />
                              تفعيل كود {ann.promoCode}
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                          {ann.targetGameId && (
                            <button
                              type="button"
                              onClick={() => {
                                onNavigateGame(ann.targetGameId!);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 text-cyan-400 text-xs font-bold hover:bg-cyan-500/25 cursor-pointer"
                            >
                              <Gamepad2 className="w-3.5 h-3.5" />
                              انتقال لشحن اللعبة
                            </button>
                          )}
                          {ann.targetCategoryKey && (
                            <button
                              type="button"
                              onClick={() => {
                                onNavigateCategory(ann.targetCategoryKey!);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 cursor-pointer"
                            >
                              <Tags className="w-3.5 h-3.5" />
                              تصفح قسم: {labelForCategoryKey(storeSettings, ann.targetCategoryKey)}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
