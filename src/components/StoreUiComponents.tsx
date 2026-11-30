import React, { useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  Gamepad2,
  Headphones,
  Lock,
  LogIn,
  RefreshCw,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  X
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  OrderStatus,
  orderStatusFromKey,
  REDEMPTION_STATUS_LABELS,
  RedemptionStatus,
  redemptionStatusFromKey,
  REPLACEMENT_STATUS_LABELS,
  ReplacementStatus,
  replacementStatusFromKey,
  StoreCategory,
  TICKET_STATUS_LABELS,
  TicketStatus,
  ticketStatusFromKey
} from '../types/store';

export function categoryIconForKey(key: string) {
  switch (key) {
    case StoreCategory.CHARGERS:
      return BatteryCharging;
    case StoreCategory.AUDIO:
      return Headphones;
    case StoreCategory.PROTECTION:
      return Smartphone;
    case StoreCategory.GAMING_GEAR:
      return Gamepad2;
    case StoreCategory.WARRANTY:
      return ShieldCheck;
    case StoreCategory.GAME_TOPUP:
      return Sparkles;
    default:
      return Sparkles;
  }
}

export const StoreCatalogImage: React.FC<{
  imageData?: string | null;
  imageUrl?: string | null;
  categoryKey?: string;
  accentColor?: string;
  alt: string;
  className?: string;
  iconSizeClass?: string;
}> = ({
  imageData,
  imageUrl,
  categoryKey = StoreCategory.CHARGERS,
  accentColor = '#22D3EE',
  alt,
  className = '',
  iconSizeClass = 'w-10 h-10'
}) => {
  const src = imageData?.trim() || imageUrl?.trim() || null;
  const FallbackIcon = categoryIconForKey(categoryKey);

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{
        background: `linear-gradient(135deg, ${accentColor}38, ${accentColor}12)`
      }}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : (
        <FallbackIcon className={iconSizeClass} style={{ color: accentColor }} />
      )}
    </div>
  );
};

export const OrderStatusChip: React.FC<{ statusKey: string }> = ({ statusKey }) => {
  const status = orderStatusFromKey(statusKey);
  const label = ORDER_STATUS_LABELS[status];
  let styleClass = 'bg-amber-500/15 text-amber-500 border-amber-500/30';
  if (status === OrderStatus.PROCESSING) {
    styleClass = 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
  } else if (status === OrderStatus.COMPLETED) {
    styleClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  } else if (status === OrderStatus.CANCELLED) {
    styleClass = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${styleClass}`}>
      {label}
    </span>
  );
};

export const TicketStatusChip: React.FC<{ statusKey: string }> = ({ statusKey }) => {
  const status = ticketStatusFromKey(statusKey);
  const label = TICKET_STATUS_LABELS[status];
  let styleClass = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (status === TicketStatus.ANSWERED) {
    styleClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  } else if (status === TicketStatus.CLOSED) {
    styleClass = 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${styleClass}`}>
      {label}
    </span>
  );
};

export const WarrantyStatusChip: React.FC<{ statusKey: string }> = ({ statusKey }) => {
  const status = replacementStatusFromKey(statusKey);
  const label = REPLACEMENT_STATUS_LABELS[status];
  let styleClass = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (status === ReplacementStatus.APPROVED) {
    styleClass = 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
  } else if (status === ReplacementStatus.COMPLETED) {
    styleClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  } else if (status === ReplacementStatus.REJECTED) {
    styleClass = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${styleClass}`}>
      {label}
    </span>
  );
};

export const RedemptionStatusChip: React.FC<{ statusKey: string }> = ({ statusKey }) => {
  const status = redemptionStatusFromKey(statusKey);
  const label = REDEMPTION_STATUS_LABELS[status];
  let styleClass = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (status === RedemptionStatus.COMPLETED) {
    styleClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  } else if (status === RedemptionStatus.REJECTED) {
    styleClass = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${styleClass}`}>
      {label}
    </span>
  );
};

export const OfflineReconnectingBanner: React.FC<{
  isOnline: boolean;
  onRetry: () => void;
}> = ({ isOnline, onRetry }) => {
  if (isOnline) return null;
  return (
    <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--text-main)] truncate">
              لا يوجد اتصال بالإنترنت حالياً
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              يتم عرض البيانات المحفوظة، وسيتم المزامنة فور عودة الشبكة.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-400 text-xs font-bold hover:bg-amber-500/30 shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          إعادة المحاولة
        </button>
      </div>
    </div>
  );
};

export const GuestSignInPromptModal: React.FC<{
  reasonMessage: string | null;
  errorMessage?: string | null;
  onDismiss: () => void;
  onSignIn: () => Promise<void>;
}> = ({ reasonMessage, errorMessage, onDismiss, onSignIn }) => {
  const [busy, setBusy] = useState(false);

  if (!reasonMessage) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-6 shadow-2xl space-y-4 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-xl hover:bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mx-auto w-16 h-16 rounded-full bg-cyan-500/15 flex items-center justify-center text-cyan-400">
          <Lock className="w-8 h-8" />
        </div>

        <h3 className="text-xl font-extrabold">تسجيل الدخول في 4R ONLINE</h3>
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">{reasonMessage}</p>

        <div className="rounded-2xl bg-[var(--bg-card)] p-3 flex items-center gap-2.5 text-right">
          <Shield className="w-5 h-5 text-cyan-400 shrink-0" />
          <p className="text-xs text-[var(--text-muted)]">
            عناصر السلة المختارة محفوظة وستنتقل لحسابك تلقائياً بعد التسجيل.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onSignIn();
            setBusy(false);
          }}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3.5 text-sm hover:opacity-90 transition disabled:opacity-60 cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          {busy ? 'جاري فتح Google...' : 'تسجيل الدخول بحساب Google'}
        </button>

        {errorMessage && (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300 leading-relaxed text-right">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={onDismiss}
          className="w-full py-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
        >
          الاستمرار في التصفح
        </button>
      </div>
    </div>
  );
};

export const StoreToast: React.FC<{ message: string | null; onClose: () => void }> = ({
  message,
  onClose
}) => {
  if (!message) return null;
  return (
    <div className="fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)]">
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 border border-cyan-500/40 text-white px-4 py-3 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs sm:text-sm font-bold leading-snug">{message}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 text-slate-300 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
