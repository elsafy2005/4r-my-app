import React, { useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  Eye,
  EyeOff,
  Gamepad2,
  Gift,
  Headphones,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  User,
  Wrench,
  X,
  XCircle
} from 'lucide-react';
import { formatEgp } from '../config/storeConfig';
import { useStore } from '../context/StoreContext';
import { isIOSStandalonePWA } from '../firebase';
import {
  isCredentialTopUpGame,
  isGeneralSupportTicket,
  normalizeAndroidAppUrl,
  OrderStatus,
  orderStatusFromKey,
  PaymentMethod,
  paymentMethodDisplayLabel,
  StoreOrder
} from '../types/store';
import { PWAInstallButton } from '../components/PWAInstallButton';
import {
  OrderStatusChip,
  StoreCatalogImage,
  TicketStatusChip,
  WarrantyStatusChip
} from '../components/StoreUiComponents';
import { CreateGeneralSupportTicketModal, CreateOrderTicketModal } from '../components/TicketModals';
import { CreateWarrantyReplacementModal } from '../components/WarrantyReplacementModal';

export const OrdersProfileScreen: React.FC = () => {
  const {
    currentUser,
    authReady,
    isSignedIn,
    isSigningIn,
    authError,
    isAdminUser,
    storeSettings,
    userProfile,
    availablePoints,
    setActiveTab,
    updateUserProfileSelf,
    handleGoogleSignIn,
    handleSignOut,
    openDeveloperStudio,
    orders,
    tickets,
    savedAccounts,
    favoriteProducts,
    accessories,
    games,
    warrantyRequests,
    addAccessoryToCart,
    toggleFavorite,
    saveGameAccount,
    deleteGameAccount,
    cancelCustomerOrder,
    createOrderTicket,
    createGeneralSupportTicket,
    openTicketChat,
    submitWarrantyRequest,
    showMessage
  } = useStore();

  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [ticketOrder, setTicketOrder] = useState<StoreOrder | null>(null);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [warrantyModalOpen, setWarrantyModalOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [copiedSafariUrl, setCopiedSafariUrl] = useState(false);

  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileReferredBy, setProfileReferredBy] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  React.useEffect(() => {
    if (userProfile) {
      setProfileName(userProfile.name || currentUser?.displayName || '');
      setProfilePhone(userProfile.phone || '');
      setProfileReferredBy(userProfile.referredBy || '');
    } else if (currentUser) {
      setProfileName(currentUser.displayName || '');
    }
  }, [userProfile, currentUser]);

  const androidDownloadUrl = normalizeAndroidAppUrl(storeSettings.androidAppUrl);

  const handleCopySafariUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedSafariUrl(true);
      window.setTimeout(() => setCopiedSafariUrl(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const avatarTapCountRef = useRef(0);
  const avatarLastTapRef = useRef(0);

  const handleAvatarSecretTap = () => {
    if (!isAdminUser) return;
    const now = Date.now();
    if (now - avatarLastTapRef.current > 1500) {
      avatarTapCountRef.current = 0;
    }
    avatarLastTapRef.current = now;
    avatarTapCountRef.current += 1;
    if (avatarTapCountRef.current >= 5) {
      avatarTapCountRef.current = 0;
      openDeveloperStudio();
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] p-8 text-center space-y-3 shadow-xl">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-cyan-500/15 text-[var(--primary)] flex items-center justify-center animate-pulse">
            <User className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-[var(--text-muted)]">جاري استعادة جلسة الحساب...</p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    const standaloneIOS = isIOSStandalonePWA();
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 sm:p-8 text-center space-y-5 shadow-xl">
          <div className="mx-auto w-20 h-20 rounded-3xl bg-cyan-500/15 text-[var(--primary)] flex items-center justify-center">
            <User className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black">حسابك وطلباتك في 4R ONLINE</h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              سجّل دخولك بحساب Google في 4R ONLINE لمتابعة طلباتك، استلام 25 نقطة ترحيبية، حفظ معرفات الألعاب، والتواصل مع خدمة العملاء.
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
          {authError && (
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300 leading-relaxed text-right">
              {authError}
            </div>
          )}
          {standaloneIOS && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-200 leading-relaxed text-right space-y-2.5">
              <p>
                هذه الأيقونة مضافة بوضع معزول قديم على الآيفون لا يدعم عودة تسجيل دخول Google. احذف الأيقونة القديمة من الشاشة الرئيسية ثم افتح المتجر في <strong>Safari</strong> وأعد إضافته للشاشة الرئيسية لتعمل الأيقونة الجديدة بحسابك المسجل تلقائياً.
              </p>
              <button
                type="button"
                onClick={() => void handleCopySafariUrl()}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 px-3 py-2 font-bold text-amber-100 hover:bg-amber-500/30 transition cursor-pointer"
              >
                {copiedSafariUrl ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>تم نسخ الرابط — الصقه في Safari</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>نسخ رابط المتجر لفتحه في Safari</span>
                  </>
                )}
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {androidDownloadUrl && (
              <a
                href={androidDownloadUrl}
                target={androidDownloadUrl.startsWith('/') ? undefined : '_blank'}
                rel="noopener noreferrer"
                download="4R.ONLINE.apk"
                onClick={() => showMessage('جاري بدء تنزيل ملف البرنامج (APK)...')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-700 dark:text-emerald-300 font-bold px-3.5 py-2 text-xs sm:text-sm hover:bg-emerald-500/25 transition"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>تحميل البرنامج (APK)</span>
              </a>
            )}
            <PWAInstallButton />
          </div>
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-3.5 text-right flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-[var(--primary)] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold">خدمة العملاء والدعم الفني</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  سجّل دخولك لفتح محادثة مباشرة مع إدارة 4R في أي وقت
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void handleGoogleSignIn()}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-cyan-500/15 text-[var(--primary)] text-xs font-extrabold hover:bg-cyan-500/25 cursor-pointer"
            >
              تواصل الآن
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Profile Card */}
      <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            onClick={handleAvatarSecretTap}
            className={`w-14 h-14 rounded-2xl overflow-hidden bg-cyan-500/20 text-[var(--primary)] flex items-center justify-center shrink-0 border border-cyan-400/30 ${
              isAdminUser ? 'cursor-pointer select-none' : ''
            }`}
          >
            {currentUser?.photoURL ? (
              <img
                src={currentUser.photoURL}
                alt={currentUser.displayName || '4R User'}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-7 h-7" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black truncate">
              {userProfile?.name || currentUser?.displayName || 'عميل 4R ONLINE'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] truncate">{currentUser?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <button
                type="button"
                onClick={() => setActiveTab('rewards')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-400 text-[11px] font-black hover:bg-amber-500/25 cursor-pointer"
              >
                <Coins className="w-3 h-3" />
                <span>{availablePoints} نقطة</span>
              </button>
              {userProfile?.referralCode && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(userProfile.referralCode);
                    showMessage(`تم نسخ كود الدعوة: ${userProfile.referralCode}`);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-cyan-500/15 text-[var(--primary)] text-[11px] font-bold hover:bg-cyan-500/25 cursor-pointer"
                >
                  <span>كودك: {userProfile.referralCode}</span>
                  <Copy className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {androidDownloadUrl ? (
            <a
              href={androidDownloadUrl}
              target={androidDownloadUrl.startsWith('/') ? undefined : '_blank'}
              rel="noopener noreferrer"
              download="4R.ONLINE.apk"
              onClick={() => showMessage('جاري بدء تنزيل ملف البرنامج (APK)...')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-700 dark:text-emerald-300 font-bold px-3 py-1.5 text-xs hover:bg-emerald-500/25 transition"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>تحميل البرنامج (APK)</span>
            </a>
          ) : isAdminUser ? (
            <button
              type="button"
              onClick={() => openDeveloperStudio('settings')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 border border-dashed border-emerald-400/50 text-emerald-400 font-bold px-2.5 py-1.5 text-xs hover:bg-emerald-500/20 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>ربط ملف APK</span>
            </button>
          ) : null}
          <PWAInstallButton compact />
          {isAdminUser && (
            <button
              type="button"
              onClick={() => openDeveloperStudio()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/15 border border-indigo-400/40 text-indigo-400 text-xs font-extrabold hover:bg-indigo-500/25 cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
              استوديو المطور
            </button>
          )}
          <button
            type="button"
            onClick={() => setSignOutConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-400 text-xs font-bold hover:bg-rose-500/20 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            خروج
          </button>
        </div>
      </section>

      {/* Account Completion & Referral Input */}
      <section className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[var(--primary)]" />
            <h3 className="text-sm font-extrabold">بيانات الحساب وكود الدعوة</h3>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('rewards')}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-400 hover:underline cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5" />
            صفحة المكافآت والدعوة
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">الاسم</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => {
                setProfileName(e.target.value);
                setProfileError(null);
              }}
              placeholder="اسمك الكامل"
              maxLength={80}
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">رقم الهاتف للتواصل</label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => {
                setProfilePhone(e.target.value);
                setProfileError(null);
              }}
              placeholder="01xxxxxxxxx"
              maxLength={25}
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">
              كود دعوة صديق (اختياري)
            </label>
            <input
              type="text"
              value={profileReferredBy}
              disabled={Boolean(userProfile?.referralRewarded)}
              onChange={(e) => {
                setProfileReferredBy(e.target.value.toUpperCase());
                setProfileError(null);
              }}
              placeholder="مثال: 4R-XXXX"
              maxLength={24}
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs sm:text-sm uppercase disabled:opacity-60"
            />
          </div>
        </div>

        {profileError && (
          <p className="text-xs font-bold text-rose-400">{profileError}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-[var(--text-muted)]">
            {userProfile?.referralRewarded
              ? 'تم تفعيل مكافأة كود الدعوة لحسابك بنجاح.'
              : 'يُربط رقم هاتفك واسمك تلقائياً مع طلبات المتجر واسترداد النقاط.'}
          </p>
          <button
            type="button"
            disabled={profileSaving}
            onClick={async () => {
              setProfileSaving(true);
              const res = await updateUserProfileSelf({
                name: profileName,
                phone: profilePhone,
                referredBy: userProfile?.referralRewarded ? undefined : profileReferredBy
              });
              setProfileSaving(false);
              if (!res.ok) setProfileError(res.error ?? 'تعذر الحفظ');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {profileSaving ? 'جاري الحفظ...' : 'حفظ بيانات الحساب'}
          </button>
        </div>
      </section>

      {/* Customer Service Section */}
      <section className="rounded-3xl bg-gradient-to-l from-cyan-500/12 via-sky-500/8 to-transparent border border-cyan-500/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)] flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm sm:text-base font-black">خدمة العملاء والدعم الفني</h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              عندك استفسار عن منتج أو شحن لعبة أو محتاج مساعدة في طلبك؟ افتح محادثة مباشرة مع فريق 4R.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSupportModalOpen(true)}
          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold px-4 py-2.5 text-xs sm:text-sm hover:opacity-90 transition cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          تواصل مع خدمة العملاء
        </button>
      </section>

      {/* Support Tickets Carousel */}
      {tickets.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[var(--primary)]" />
            <h3 className="text-base font-extrabold">تذاكر خدمة العملاء والمحادثات ({tickets.length})</h3>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {tickets.map((t) => {
              const general = isGeneralSupportTicket(t);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openTicketChat(t, false)}
                  className="shrink-0 w-72 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 text-right space-y-2 hover:border-[var(--primary)] transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[var(--primary)]">
                      {general ? 'خدمة العملاء' : t.orderNumber}
                    </span>
                    <TicketStatusChip statusKey={t.status} />
                  </div>
                  <p className="text-xs font-extrabold truncate">{t.subject}</p>
                  <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">{t.lastMessage}</p>
                  {t.unreadForCustomer && (
                    <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                      رد جديد من الإدارة
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Saved Game Accounts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-extrabold">معرفات الألعاب المحفوظة</h3>
          </div>
          <button
            type="button"
            onClick={() => setAddAccountOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold hover:bg-amber-500/25 cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4" />
            إضافة حساب
          </button>
        </div>

        {savedAccounts.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 text-xs text-[var(--text-muted)]">
            لم تحفظ أي معرّف لاعب بعد — احفظ حسابك لتعبئته تلقائياً عند الشحن.
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {savedAccounts.map((acc) => (
              <div
                key={acc.id}
                className="shrink-0 w-56 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 flex items-start justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <span className="text-[11px] font-bold text-amber-400">{acc.gameName}</span>
                  <p className="text-sm font-black truncate">{acc.playerId}</p>
                  {acc.serverZone && (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {isCredentialTopUpGame(acc.gameId)
                        ? 'كلمة المرور: ••••••'
                        : `Zone: ${acc.serverZone}`}
                    </p>
                  )}
                  {acc.nickname && (
                    <p className="text-[11px] text-[var(--primary)]">{acc.nickname}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void deleteGameAccount(acc.id)}
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Favorites */}
      {favoriteProducts.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
            <h3 className="text-base font-extrabold">المنتجات المفضلة</h3>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {favoriteProducts.map((p) => (
              <div
                key={p.id}
                className="shrink-0 w-48 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 space-y-2"
              >
                <StoreCatalogImage
                  imageData={p.imageData}
                  imageUrl={p.imageUrl}
                  categoryKey={p.categoryKey}
                  accentColor={p.accentColor}
                  alt={p.titleAr}
                  className="w-full h-24 rounded-xl"
                />
                <p className="text-xs font-extrabold line-clamp-1">{p.titleAr}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[var(--primary)]">
                    {formatEgp(p.priceEgp)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void toggleFavorite(p.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void addAccessoryToCart(p, 1)}
                      className="p-1.5 rounded-lg bg-[var(--primary)] text-slate-950 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 1-Year Warranty Replacement Section */}
      <section className="space-y-3">
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-emerald-400">قسم الاستبدال والضمان (سنة)</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                يمكنك طلب استبدال المنتجات المشمولة بالضمان خلال سنة من الشراء (بدون قطع أو كسر ومع العلبة).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWarrantyModalOpen(true)}
            className="shrink-0 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer"
          >
            طلب استبدال ضمان
          </button>
        </div>

        {warrantyRequests.map((w) => (
          <div
            key={w.id}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold">{w.productTitle}</span>
              <WarrantyStatusChip statusKey={w.status} />
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              طلب رقم: {w.orderNumber} • السبب: {w.issueDescription}
            </p>
            {w.adminNote && (
              <p className="text-xs font-bold text-emerald-400 bg-emerald-500/10 rounded-xl px-3 py-2">
                ملاحظة الإدارة: {w.adminNote}
              </p>
            )}
          </div>
        ))}
      </section>

      {/* Orders History */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-[var(--primary)]" />
          <h3 className="text-base font-extrabold">سجل الطلبات ({orders.length})</h3>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-8 text-center text-xs text-[var(--text-muted)]">
            لا توجد طلبات مسجلة حتى الآن.
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const status = orderStatusFromKey(order.status);
              const canCancel =
                status === OrderStatus.AWAITING_PAYMENT_REVIEW || status === OrderStatus.PENDING;
              const existingTicket = tickets.find((t) => t.orderId === order.id);

              return (
                <div
                  key={order.id}
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-black text-[var(--primary)]">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] mr-2">
                        • {formatEgp(order.totalAmount)}
                      </span>
                    </div>
                    <OrderStatusChip statusKey={order.status} />
                  </div>

                  <p className="text-xs font-bold leading-relaxed">{order.itemsSummary}</p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                    <span>الدفع: {paymentMethodDisplayLabel(order.paymentMethod)}</span>
                    {(order.pickupBranch ||
                      (order.paymentMethod === PaymentMethod.BRANCH_PICKUP &&
                        order.shippingAddress)) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">
                        <MapPin className="w-3 h-3" />
                        {order.pickupBranch ?? order.shippingAddress}
                      </span>
                    )}
                    {order.paymentVerified && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        تم تأكيد الدفع
                      </span>
                    )}
                    {order.topUpDetails && (
                      <span className="text-amber-400 font-bold">{order.topUpDetails}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (existingTicket) {
                          openTicketChat(existingTicket, false);
                        } else {
                          setTicketOrder(order);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 text-[var(--primary)] text-xs font-bold hover:bg-cyan-500/25 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {existingTicket ? 'متابعة تذكرة الدعم' : 'فتح تذكرة دعم للطلب'}
                    </button>

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => void cancelCustomerOrder(order.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-500/12 text-rose-400 text-xs font-bold hover:bg-rose-500/20 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        إلغاء الطلب
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <AddSavedAccountModal
        open={addAccountOpen}
        games={games}
        onClose={() => setAddAccountOpen(false)}
        onSave={async (payload) => {
          const ok = await saveGameAccount(payload);
          if (ok) setAddAccountOpen(false);
        }}
      />

      <CreateOrderTicketModal
        order={ticketOrder}
        onClose={() => setTicketOrder(null)}
        onSubmit={createOrderTicket}
      />

      <CreateGeneralSupportTicketModal
        open={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
        onSubmit={createGeneralSupportTicket}
      />

      <CreateWarrantyReplacementModal
        open={warrantyModalOpen}
        accessories={accessories}
        orders={orders}
        onClose={() => setWarrantyModalOpen(false)}
        onSubmit={submitWarrantyRequest}
      />

      {signOutConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => !signingOut && setSignOutConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-6 shadow-2xl space-y-5 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/15 text-rose-400 flex items-center justify-center">
              <LogOut className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black">تأكيد تسجيل الخروج</h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                هل أنت متأكد من تسجيل الخروج من حسابك؟
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => setSignOutConfirmOpen(false)}
                className="flex-1 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] py-3 text-sm font-bold hover:border-[var(--primary)] transition disabled:opacity-50 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  await handleSignOut();
                  setSigningOut(false);
                  setSignOutConfirmOpen(false);
                }}
                className="flex-1 rounded-2xl bg-rose-500 text-white py-3 text-sm font-extrabold hover:bg-rose-400 transition disabled:opacity-50 cursor-pointer"
              >
                {signingOut ? 'جاري الخروج...' : 'نعم، تسجيل الخروج'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const AddSavedAccountModal: React.FC<{
  open: boolean;
  games: ReturnType<typeof useStore>['games'];
  onClose: () => void;
  onSave: (payload: {
    gameId: string;
    gameName: string;
    playerId: string;
    serverZone?: string;
    nickname?: string;
  }) => Promise<void>;
}> = ({ open, games, onClose, onSave }) => {
  const [gameId, setGameId] = useState(games[0]?.id ?? 'pubg');
  const [playerId, setPlayerId] = useState('');
  const [serverZone, setServerZone] = useState('');
  const [nickname, setNickname] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open) return null;
  const selectedGame = games.find((g) => g.id === gameId) || games[0];
  const isCredGame = isCredentialTopUpGame(selectedGame?.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">حفظ حساب لعبة جديد</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <select
          value={gameId}
          onChange={(e) => {
            setGameId(e.target.value);
            setShowPassword(false);
          }}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        >
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nameAr}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={playerId}
          onChange={(e) => setPlayerId(e.target.value)}
          placeholder={selectedGame?.idPlaceholderAr || 'معرّف اللاعب (Player ID)'}
          maxLength={40}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        {selectedGame?.requiresServerZone &&
          (isCredGame ? (
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={serverZone}
                onChange={(e) => setServerZone(e.target.value)}
                placeholder={selectedGame.zonePlaceholderAr}
                maxLength={40}
                autoComplete="off"
                className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-3.5 pl-11 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                className="absolute inset-y-0 left-0 px-3 flex items-center text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          ) : (
            <input
              type="text"
              value={serverZone}
              onChange={(e) => setServerZone(e.target.value)}
              placeholder={selectedGame.zonePlaceholderAr}
              maxLength={40}
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />
          ))}

        <input
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="اسم مختصر (اختياري، مثل: حسابي الأساسي)"
          maxLength={50}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        <button
          type="button"
          disabled={
            busy ||
            playerId.trim().length < 2 ||
            (isCredGame && serverZone.trim().length < 2)
          }
          onClick={async () => {
            if (!selectedGame) return;
            setBusy(true);
            await onSave({
              gameId: selectedGame.id,
              gameName: selectedGame.nameAr,
              playerId,
              serverZone,
              nickname
            });
            setBusy(false);
            setPlayerId('');
            setServerZone('');
            setNickname('');
          }}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
        >
          {busy ? 'جاري الحفظ...' : 'حفظ الحساب'}
        </button>
      </div>
    </div>
  );
};
