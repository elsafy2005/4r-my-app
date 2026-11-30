import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  Gift,
  History,
  LogIn,
  MessageCircle,
  Percent,
  Share2,
  Sparkles,
  Tag,
  Users
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  buildInviteShareMessage,
  RedemptionStatus,
  RewardItem
} from '../types/store';
import { RedemptionStatusChip } from '../components/StoreUiComponents';

export const RewardsScreen: React.FC = () => {
  const {
    authReady,
    isSignedIn,
    isSigningIn,
    handleGoogleSignIn,
    userProfile,
    availablePoints,
    pendingRedemptionPoints,
    rewards,
    redemptionRequests,
    appDownloadUrl,
    redeemReward,
    applyPromoCode,
    setActiveTab,
    showMessage
  } = useStore();

  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeRewards = useMemo(
    () => rewards.filter((r) => r.isActive),
    [rewards]
  );

  const referralCode = userProfile?.referralCode || '4R-VIP';
  const inviteMessage = useMemo(
    () => buildInviteShareMessage(referralCode, appDownloadUrl),
    [referralCode, appDownloadUrl]
  );

  const whatsappHref = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(inviteMessage)}`,
    [inviteMessage]
  );

  const copyText = async (key: string, text: string, successMsg: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      showMessage(successMsg);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      showMessage('تعذر النسخ التلقائي');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: '4R ONLINE — مكافآت ونقاط',
          text: inviteMessage,
          url: appDownloadUrl
        });
        return;
      } catch {
        // user cancelled or unavailable -> fallback copy
      }
    }
    await copyText('invite_msg', inviteMessage, 'تم نسخ رسالة الدعوة للمشاركة!');
  };

  const handleRedeem = async (reward: RewardItem) => {
    setRedeemingId(reward.id);
    await redeemReward(reward);
    setRedeemingId(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] p-8 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center animate-pulse">
            <Gift className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-[var(--text-muted)]">جاري تحميل محفظة النقاط...</p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 sm:p-8 text-center space-y-5 shadow-xl">
          <div className="mx-auto w-20 h-20 rounded-3xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <Gift className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black">4R ONLINE — نقاط ومكافآت الولاء</h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              سجّل دخولك الآن واحصل على <strong className="text-amber-400">25 نقطة ترحيبية</strong> فوراً، وادعُ أصدقاءك لاستبدال النقاط بمنتجات مجانية وأكواد خصم تصل إلى 50%!
            </p>
          </div>
          <button
            type="button"
            disabled={isSigningIn}
            onClick={() => void handleGoogleSignIn()}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3.5 text-sm hover:opacity-90 transition disabled:opacity-60 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {isSigningIn ? 'جاري فتح Google...' : 'تسجيل الدخول بحساب Google'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black">نقاطي والمكافآت</h1>
            <p className="text-xs text-[var(--text-muted)]">
              استبدل نقاطك بهدايا مجانية وأكواد خصم تصل إلى 50%
            </p>
          </div>
        </div>
      </header>

      {/* Points Wallet Card */}
      <section className="rounded-3xl bg-gradient-to-l from-amber-500/20 via-[var(--bg-card)] to-cyan-500/15 border border-amber-400/35 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-400">
              <Coins className="w-4 h-4" />
              رصيد النقاط المتاح للاستبدال
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-black text-[var(--text-main)]">
                {availablePoints}
              </span>
              <span className="text-sm font-bold text-amber-400">نقطة</span>
            </div>
            {pendingRedemptionPoints > 0 && (
              <p className="text-[11px] font-bold text-cyan-400">
                إجمالي الرصيد: {userProfile?.points ?? 0} نقطة (منها {pendingRedemptionPoints} نقطة محجوزة لطلبات استرداد قيد المراجعة)
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-[var(--bg-surface)]/80 border border-[var(--border-color)] px-4 py-3 text-right space-y-1">
            <p className="text-[11px] text-[var(--text-muted)]">كود الدعوة الخاص بك</p>
            <div className="flex items-center gap-2">
              <span className="text-base font-black text-[var(--primary)] tracking-wider" dir="ltr">
                {referralCode}
              </span>
              <button
                type="button"
                onClick={() => void copyText('ref_code', referralCode, 'تم نسخ كود الدعوة')}
                className="p-1.5 rounded-lg bg-cyan-500/15 text-[var(--primary)] hover:bg-cyan-500/25 cursor-pointer"
                title="نسخ كود الدعوة"
              >
                {copiedKey === 'ref_code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)]/70 border border-[var(--border-color)] px-3.5 py-2.5 text-xs text-[var(--text-muted)] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            تبدأ كل حسابات 4R ONLINE برصيد ترحيبي <strong>25 نقطة</strong>، وتكسب نقاطاً إضافية عند دعوة أصدقائك وتفعيل الدعوة من الإدارة.
          </span>
        </div>
      </section>

      {/* One-Tap Invite Share Card */}
      <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black">ادعُ أصدقاءك واكسب نقاط مجانية</h2>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              شارك رسالة الدعوة الجاهزة مع رابط تحميل تطبيق 4R ONLINE وكود الدعوة الخاص بك بضغطة واحدة.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-3.5 text-xs text-[var(--text-main)] leading-relaxed">
          {inviteMessage}
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void copyText('invite_msg', inviteMessage, 'تم نسخ رسالة الدعوة كاملة!')}
            className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] py-3 px-4 text-xs sm:text-sm font-extrabold hover:border-[var(--primary)] transition cursor-pointer"
          >
            {copiedKey === 'invite_msg' ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4 text-[var(--primary)]" />
            )}
            <span>نسخ رسالة الدعوة</span>
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-slate-950 py-3 px-4 text-xs sm:text-sm font-extrabold hover:bg-emerald-400 transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>مشاركة عبر واتساب</span>
          </a>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 py-3 px-4 text-xs sm:text-sm font-extrabold hover:opacity-90 transition cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة عبر التطبيقات</span>
          </button>
        </div>
      </section>

      {/* Redeemable Rewards Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-extrabold">مكافآت وهدايا الاسترداد ({activeRewards.length})</h2>
          </div>
          {!userProfile?.phone?.trim() && (
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="text-xs font-bold text-[var(--primary)] hover:underline cursor-pointer"
            >
              أضف رقم هاتفك في الحساب
            </button>
          )}
        </div>

        {activeRewards.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-8 text-center text-xs text-[var(--text-muted)]">
            لم تُضَف مكافآت متاحة للاسترداد بعد — تابعنا قريباً!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {activeRewards.map((reward) => {
              const isPromo = reward.type === 'promo_code';
              const canAfford = availablePoints >= reward.requiredPoints;
              const isBusy = redeemingId === reward.id;

              return (
                <div
                  key={reward.id}
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                          isPromo
                            ? 'bg-cyan-500/15 text-cyan-400'
                            : 'bg-emerald-500/15 text-emerald-400'
                        }`}
                      >
                        {isPromo ? <Percent className="w-3.5 h-3.5" /> : <Gift className="w-3.5 h-3.5" />}
                        {isPromo
                          ? `برومو كود خصم ${reward.discountPercent}%`
                          : 'منتج / خدمة مجانية'}
                      </span>

                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-black">
                        <Coins className="w-3.5 h-3.5" />
                        {reward.requiredPoints} نقطة
                      </span>
                    </div>

                    <h3 className="text-sm font-black leading-snug">{reward.title}</h3>
                    {reward.description && (
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                        {reward.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford || isBusy}
                    onClick={() => void handleRedeem(reward)}
                    className={`w-full rounded-xl py-2.5 text-xs font-extrabold transition cursor-pointer disabled:cursor-not-allowed ${
                      canAfford
                        ? 'bg-[var(--primary)] text-slate-950 hover:opacity-90'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border-color)] opacity-60'
                    }`}
                  >
                    {isBusy
                      ? 'جاري إرسال الطلب...'
                      : canAfford
                        ? 'استرداد الآن'
                        : `ينقصك ${reward.requiredPoints - availablePoints} نقطة`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Redemption History */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-[var(--primary)]" />
          <h2 className="text-base font-extrabold">
            سجل عمليات استرداد النقاط ({redemptionRequests.length})
          </h2>
        </div>

        {redemptionRequests.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 text-center text-xs text-[var(--text-muted)]">
            لم تقم بأي عمليات استرداد للنقاط بعد.
          </div>
        ) : (
          <div className="space-y-2.5">
            {redemptionRequests.map((req) => {
              const isCompleted = req.status === RedemptionStatus.COMPLETED;
              return (
                <div
                  key={req.id}
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black">{req.rewardTitle}</span>
                      <span className="text-xs font-bold text-amber-400">
                        (-{req.pointsDeducted} نقطة)
                      </span>
                    </div>

                    {req.generatedPromoCode && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-black">
                          <Tag className="w-3.5 h-3.5" />
                          {req.generatedPromoCode}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              req.id,
                              req.generatedPromoCode ?? '',
                              'تم نسخ كود الخصم'
                            )
                          }
                          className="text-[11px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
                        >
                          نسخ الكود
                        </button>
                        {isCompleted && (
                          <button
                            type="button"
                            onClick={() => {
                              applyPromoCode(req.generatedPromoCode ?? '');
                              setActiveTab('cart');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-extrabold hover:bg-emerald-400 cursor-pointer"
                          >
                            استخدام في السلة
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <RedemptionStatusChip statusKey={req.status} />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
