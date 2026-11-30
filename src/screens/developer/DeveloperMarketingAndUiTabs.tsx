import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Coins,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Gift,
  Image as ImageIcon,
  Lock,
  Percent,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp
} from 'lucide-react';
import { formatEgp, StoreConfig } from '../../config/storeConfig';
import { STORE_ASSET_IMAGES } from '../../data/storeCatalog';
import {
  AdminSyncStatus,
  allStoreFilterEntries,
  ANNOUNCEMENT_KIND_LABELS,
  announcementKindFromKey,
  GameTopUpTitle,
  labelForCategoryKey,
  LiveStoreSettings,
  normalizeAndroidAppUrl,
  OrderStatus,
  PromoCodeV2,
  RemoteCatalogItem,
  ReplacementStatus,
  RewardItem,
  StoreAnnouncement,
  StoreCategory,
  StoreOrder,
  StorePromoCode,
  StoreUiSlots,
  SupportTicket,
  TicketStatus,
  WarrantyReplacementRequest
} from '../../types/store';
import { encodePickedImageFileToDataUri } from '../../utils/imageUtils';
import {
  AnnouncementEditorModal,
  ChangeDeveloperAuthModal,
  FlashOfferEditorModal,
  formatDevErrorAr,
  PromoCodeEditorModal,
  PromoCodeV2EditorModal,
  RewardEditorModal
} from './DeveloperDialogs';

export const DeveloperMarketingTab: React.FC<{
  orders: StoreOrder[];
  tickets: SupportTicket[];
  warrantyRequests: WarrantyReplacementRequest[];
  remoteCatalogItems: RemoteCatalogItem[];
  promos: StorePromoCode[];
  promoCodesV2: PromoCodeV2[];
  rewards: RewardItem[];
  announcements: StoreAnnouncement[];
  games: GameTopUpTitle[];
  storeSettings: LiveStoreSettings;
  onSaveFlashOffer: (id: string, item: RemoteCatalogItem) => Promise<void>;
  onDeleteCatalogItem: (id: string) => Promise<void>;
  onSavePromo: (id: string, promo: StorePromoCode) => Promise<void>;
  onDeletePromo: (id: string, code?: string) => Promise<void>;
  onSavePromoV2: (promo: PromoCodeV2) => Promise<void>;
  onDeletePromoV2: (docId: string, code: string) => Promise<void>;
  onRestoreDefaultPromos?: () => Promise<void>;
  onSaveReward: (id: string, reward: RewardItem) => Promise<void>;
  onDeleteReward: (id: string) => Promise<void>;
  onSeedDefaultRewards: () => Promise<void>;
  onSaveAnnouncement: (id: string, ann: StoreAnnouncement, isEdit: boolean) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onNotifyError?: (msg: string) => void;
  adminSyncStatus?: AdminSyncStatus;
  onCopyText?: (text: string, label: string) => Promise<void>;
}> = ({
  orders,
  tickets,
  warrantyRequests,
  remoteCatalogItems,
  promos,
  promoCodesV2,
  rewards,
  announcements,
  games,
  storeSettings,
  onSaveFlashOffer,
  onDeleteCatalogItem,
  onSavePromo,
  onDeletePromo,
  onSavePromoV2,
  onDeletePromoV2,
  onRestoreDefaultPromos,
  onSaveReward,
  onDeleteReward,
  onSeedDefaultRewards,
  onSaveAnnouncement,
  onDeleteAnnouncement,
  onNotifyError,
  adminSyncStatus,
  onCopyText
}) => {
  const [editingOffer, setEditingOffer] = useState<RemoteCatalogItem | null>(null);
  const [offerModalOpen, setOfferModalOpen] = useState(false);

  const [editingPromo, setEditingPromo] = useState<StorePromoCode | null>(null);
  const [promoModalOpen, setPromoModalOpen] = useState(false);

  const [editingPromoV2, setEditingPromoV2] = useState<PromoCodeV2 | null>(null);
  const [promoV2ModalOpen, setPromoV2ModalOpen] = useState(false);

  const [editingReward, setEditingReward] = useState<RewardItem | null>(null);
  const [rewardModalOpen, setRewardModalOpen] = useState(false);

  const [editingAnn, setEditingAnn] = useState<StoreAnnouncement | null>(null);
  const [annModalOpen, setAnnModalOpen] = useState(false);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const runInline = async (key: string, fn: () => Promise<void>) => {
    if (busyKey) return;
    setBusyKey(key);
    try {
      await fn();
    } catch (err) {
      onNotifyError?.(formatDevErrorAr(err));
    } finally {
      setBusyKey(null);
    }
  };

  const flashOfferItems = useMemo(
    () => remoteCatalogItems.filter((i) => i.itemKind === 'flash_offer'),
    [remoteCatalogItems]
  );

  const disabledDefaultCodesSet = useMemo(
    () =>
      new Set(
        (storeSettings.disabledDefaultPromos ?? []).map((c) => c.trim().toUpperCase())
      ),
    [storeSettings.disabledDefaultPromos]
  );

  const builtInFallbackPromos = useMemo(() => {
    const existingV1Codes = new Set(promos.map((p) => p.code.trim().toUpperCase()));
    const existingV2Codes = new Set(promoCodesV2.map((p) => p.code.trim().toUpperCase()));
    return StoreConfig.PROMO_RULES.filter((r) => {
      const code = r.code.trim().toUpperCase();
      return (
        !existingV1Codes.has(code) &&
        !existingV2Codes.has(code) &&
        !disabledDefaultCodesSet.has(code)
      );
    });
  }, [promos, promoCodesV2, disabledDefaultCodesSet]);

  const stats = useMemo(() => {
    const confirmedRevenue = orders
      .filter(
        (o) =>
          o.status === OrderStatus.COMPLETED ||
          o.status === OrderStatus.PROCESSING ||
          o.paymentVerified
      )
      .reduce((acc, o) => acc + o.totalAmount, 0);
    const awaitingCount = orders.filter(
      (o) =>
        o.status === OrderStatus.AWAITING_PAYMENT_REVIEW || o.status === OrderStatus.PENDING
    ).length;
    const processingCount = orders.filter((o) => o.status === OrderStatus.PROCESSING).length;
    const completedCount = orders.filter((o) => o.status === OrderStatus.COMPLETED).length;
    const openTicketsCount = tickets.filter((t) => t.status !== TicketStatus.CLOSED).length;
    const pendingWarrantyCount = warrantyRequests.filter(
      (w) => w.status === ReplacementStatus.PENDING
    ).length;
    return {
      confirmedRevenue,
      totalOrders: orders.length,
      awaitingCount,
      processingCount,
      completedCount,
      openTicketsCount,
      pendingWarrantyCount
    };
  }, [orders, tickets, warrantyRequests]);

  return (
    <div className="space-y-6">
      {/* Revenue & Store Overview KPIs */}
      <div className="space-y-3">
        <div className="rounded-2xl bg-gradient-to-l from-emerald-500/20 to-cyan-500/15 border border-emerald-500/30 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[var(--text-muted)]">إجمالي المبيعات المؤكدة</p>
            <p className="text-2xl font-black text-emerald-400 mt-0.5">
              {formatEgp(stats.confirmedRevenue)}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: 'إجمالي الطلبات', value: stats.totalOrders, color: 'text-[var(--text-main)]' },
            { label: 'بانتظار المراجعة', value: stats.awaitingCount, color: 'text-amber-400' },
            { label: 'قيد التنفيذ', value: stats.processingCount, color: 'text-cyan-400' },
            { label: 'طلبات مكتملة', value: stats.completedCount, color: 'text-emerald-400' },
            { label: 'تذاكر نشطة', value: stats.openTicketsCount, color: 'text-indigo-400' },
            { label: 'ضمان معلق', value: stats.pendingWarrantyCount, color: 'text-rose-400' }
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 text-center"
            >
              <p className={`text-lg font-black ${kpi.color}`}>{kpi.value}</p>
              <p className="text-[11px] font-bold text-[var(--text-muted)]">{kpi.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Flash Offers */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-extrabold">العروض والخصومات ({flashOfferItems.length})</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingOffer(null);
              setOfferModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            عرض جديد
          </button>
        </div>

        {flashOfferItems.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 text-xs text-[var(--text-muted)]">
            لا توجد عروض مخصصة حالياً — يعرض المتجر المنتجات المميزة تلقائياً أو يمكنك إضافة عرض جديد.
          </div>
        ) : (
          <div className="space-y-2">
            {flashOfferItems.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {offer.imageData && (
                    <img
                      src={offer.imageData}
                      alt={offer.titleAr}
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-extrabold truncate">{offer.titleAr}</p>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          offer.active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {offer.active ? 'مفعّل' : 'مخفي'}
                      </span>
                      {offer.badgeAr && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                          {offer.badgeAr}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-amber-400 font-bold">
                      {formatEgp(offer.priceEgp)}{' '}
                      {offer.originalPriceEgp ? `(بدلاً من ${formatEgp(offer.originalPriceEgp)})` : ''}
                    </p>
                    {offer.subtitleAr && (
                      <p className="text-[11px] text-[var(--text-muted)] truncate">{offer.subtitleAr}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    title={offer.active ? 'إخفاء العرض' : 'تفعيل العرض'}
                    onClick={() =>
                      void runInline(`offer-toggle:${offer.id}`, () =>
                        onSaveFlashOffer(offer.id, { ...offer, active: !offer.active })
                      )
                    }
                    className={`p-2 rounded-xl disabled:opacity-50 cursor-pointer ${
                      offer.active
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-500/20 text-slate-400'
                    }`}
                  >
                    {offer.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingOffer(offer);
                      setOfferModalOpen(true);
                    }}
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {confirmDeleteKey === `offer:${offer.id}` ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => {
                          setConfirmDeleteKey(null);
                          void runInline(`offer-del:${offer.id}`, () =>
                            onDeleteCatalogItem(offer.id)
                          );
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(`offer:${offer.id}`)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Promo Codes */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-[var(--primary)]" />
            <h3 className="text-sm font-extrabold">أكواد الخصم ({promos.length})</h3>
          </div>
          <div className="flex items-center gap-2">
            {disabledDefaultCodesSet.size > 0 && onRestoreDefaultPromos && (
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void runInline('restore-defaults', onRestoreDefaultPromos)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--primary)] disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                استعادة الافتراضي
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingPromo(null);
                setPromoModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              إضافة كود
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {promos.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black text-amber-400">{p.code}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      p.active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {p.active ? 'مفعّل' : 'متوقف'}
                  </span>
                  <span className="text-[11px] font-bold text-cyan-400">
                    {p.discountType === 'fixed'
                      ? `خصم ${formatEgp(p.discountValue)}`
                      : `خصم ${Math.round(p.discountValue)}% (حد أقصى ${formatEgp(p.maxDiscountEgp)})`}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {p.descriptionAr}
                  {p.minOrderEgp > 0 ? ` • أقل طلب ${formatEgp(p.minOrderEgp)}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={busyKey !== null}
                  title={p.active ? 'إيقاف الكود' : 'تفعيل الكود'}
                  onClick={() =>
                    void runInline(`promo-toggle:${p.id}`, () =>
                      onSavePromo(p.id, { ...p, active: !p.active })
                    )
                  }
                  className={`p-2 rounded-xl disabled:opacity-50 cursor-pointer ${
                    p.active
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-slate-500/20 text-slate-400'
                  }`}
                >
                  {p.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPromo(p);
                    setPromoModalOpen(true);
                  }}
                  className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {confirmDeleteKey === `promo:${p.id}` ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => {
                        setConfirmDeleteKey(null);
                        void runInline(`promo-del:${p.id}`, () => onDeletePromo(p.id, p.code));
                      }}
                      className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                    >
                      تأكيد
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(null)}
                      className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteKey(`promo:${p.id}`)}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {builtInFallbackPromos.length > 0 && (
            <div className="pt-2 space-y-2">
              <p className="text-[11px] font-bold text-[var(--text-muted)]">
                أكواد افتراضية نشطة في التطبيق (يمكنك تعديلها أو إيقافها أو حذفها نهائياً):
              </p>
              {builtInFallbackPromos.map((rule) => (
                <div
                  key={rule.code}
                  className="rounded-2xl bg-[var(--bg-card)]/70 border border-dashed border-[var(--border-color)] p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-amber-400">{rule.code}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-500/20 text-[var(--text-muted)] text-[10px] font-bold">
                        افتراضي
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">{rule.descriptionAr}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPromo({
                          id: rule.code,
                          code: rule.code,
                          discountType: rule.fixedDiscountEgp > 0 ? 'fixed' : 'percent',
                          discountValue:
                            rule.fixedDiscountEgp > 0
                              ? rule.fixedDiscountEgp
                              : Math.round(rule.percentDiscount * 100),
                          minOrderEgp: rule.minOrderEgp,
                          maxDiscountEgp: rule.maxDiscountEgp,
                          descriptionAr: rule.descriptionAr,
                          active: true
                        });
                        setPromoModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] text-[11px] font-bold cursor-pointer"
                    >
                      تخصيص
                    </button>
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void runInline(`promo-disable:${rule.code}`, () =>
                          onSavePromo(rule.code, {
                            id: rule.code,
                            code: rule.code,
                            discountType: rule.fixedDiscountEgp > 0 ? 'fixed' : 'percent',
                            discountValue:
                              rule.fixedDiscountEgp > 0
                                ? rule.fixedDiscountEgp
                                : Math.round(rule.percentDiscount * 100),
                            minOrderEgp: rule.minOrderEgp,
                            maxDiscountEgp: rule.maxDiscountEgp,
                            descriptionAr: rule.descriptionAr,
                            active: false
                          })
                        )
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 text-[11px] font-bold disabled:opacity-50 cursor-pointer"
                    >
                      إيقاف
                    </button>
                    {confirmDeleteKey === `defpromo:${rule.code}` ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            setConfirmDeleteKey(null);
                            void runInline(`promo-deldef:${rule.code}`, () =>
                              onDeletePromo(rule.code, rule.code)
                            );
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        title="حذف الكود الافتراضي نهائياً"
                        onClick={() => setConfirmDeleteKey(`defpromo:${rule.code}`)}
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Loyalty Rewards (`rewards`) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-extrabold">مكافآت استرداد النقاط ({rewards.length})</h3>
          </div>
          <div className="flex items-center gap-2">
            {rewards.length === 0 && (
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void runInline('seed-rewards', onSeedDefaultRewards)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-400 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {busyKey === 'seed-rewards' ? 'جاري الإضافة...' : 'إضافة الباقة المقترحة'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingReward(null);
                setRewardModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              مكافأة جديدة
            </button>
          </div>
        </div>

        {rewards.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 text-xs text-[var(--text-muted)]">
            لا توجد مكافآت نقاط مضافة بعد — أضف مكافأة أو استخدم «إضافة الباقة المقترحة».
          </div>
        ) : (
          <div className="space-y-2">
            {rewards.map((rw) => (
              <div
                key={rw.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black">{rw.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        rw.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {rw.isActive ? 'مفعّلة' : 'موقفة'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-black">
                      <Coins className="w-3 h-3" />
                      {rw.requiredPoints} نقطة
                    </span>
                    <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-400 text-[10px] font-bold">
                      {rw.type === 'promo_code' ? `برومو ${rw.discountPercent}%` : 'هدية / خدمة مجانية'}
                    </span>
                  </div>
                  {rw.description && (
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{rw.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    title={rw.isActive ? 'إيقاف المكافأة' : 'تفعيل المكافأة'}
                    onClick={() =>
                      void runInline(`rw-toggle:${rw.id}`, () =>
                        onSaveReward(rw.id, { ...rw, isActive: !rw.isActive })
                      )
                    }
                    className={`p-2 rounded-xl disabled:opacity-50 cursor-pointer ${
                      rw.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-500/20 text-slate-400'
                    }`}
                  >
                    {rw.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReward(rw);
                      setRewardModalOpen(true);
                    }}
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {confirmDeleteKey === `rw:${rw.id}` ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => {
                          setConfirmDeleteKey(null);
                          void runInline(`rw-del:${rw.id}`, () => onDeleteReward(rw.id));
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(`rw:${rw.id}`)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Promo Codes V2 (`promo_codes`) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Percent className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-extrabold">أكواد الخصم 4R ONLINE (5% - 50%) ({promoCodesV2.length})</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingPromoV2(null);
              setPromoV2ModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            إضافة كود (حتى 50%)
          </button>
        </div>

        {promoCodesV2.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 text-xs text-[var(--text-muted)]">
            لا توجد أكواد في promo_codes حالياً — أي كود يتم إنشاؤه من استبدال النقاط أو من هنا سيظهر تلقائياً.
          </div>
        ) : (
          <div className="space-y-2">
            {promoCodesV2.map((p) => {
              const rowKey = p.id ?? p.code;
              return (
                <div
                  key={rowKey}
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-cyan-400">{p.code}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {p.isActive ? 'مفعّل' : 'متوقف'}
                      </span>
                      <span className="text-[11px] font-bold text-amber-400">
                        خصم {p.discountPercent}%
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        الاستخدام: {p.usedCount} / {p.maxUses === 0 ? 'مفتوح' : p.maxUses}
                      </span>
                      {p.assignedToUserId && (
                        <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                          خاص بمستخدم
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      title={p.isActive ? 'إيقاف الكود' : 'تفعيل الكود'}
                      onClick={() =>
                        void runInline(`pv2-toggle:${rowKey}`, () =>
                          onSavePromoV2({ ...p, isActive: !p.isActive })
                        )
                      }
                      className={`p-2 rounded-xl disabled:opacity-50 cursor-pointer ${
                        p.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-500/20 text-slate-400'
                      }`}
                    >
                      {p.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPromoV2(p);
                        setPromoV2ModalOpen(true);
                      }}
                      className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {confirmDeleteKey === `pv2:${rowKey}` ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            setConfirmDeleteKey(null);
                            void runInline(`pv2-del:${rowKey}`, () =>
                              onDeletePromoV2(p.id ?? p.code, p.code)
                            );
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`pv2:${rowKey}`)}
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Announcements */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-extrabold">الرسائل والإشعارات العامة للويب والتطبيق ({announcements.length})</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingAnn(null);
              setAnnModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-400 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            إرسال إشعار
          </button>
        </div>

        <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/25 p-3 space-y-2 text-[11px]">
          <p className="font-bold text-cyan-300">
            مزامنة الإشعارات مع تطبيق الأندرويد: يتم النشر في المجموعتين{' '}
            <code className="px-1 py-0.5 rounded bg-black/30">store_announcements</code> و{' '}
            <code className="px-1 py-0.5 rounded bg-black/30">notifications</code>
            {adminSyncStatus?.bridgeActive && adminSyncStatus?.defaultDbReachable
              ? ' (وعلى القاعدة الأساسية + الافتراضية default تلقائياً)'
              : ''}
            .
          </p>
          {adminSyncStatus && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-muted)]">
              <span>
                معرّف قاعدة البيانات الحالية:{' '}
                <code className="text-[var(--text-main)] font-bold">
                  {adminSyncStatus.primaryDbId}
                </code>
              </span>
              {onCopyText && (
                <button
                  type="button"
                  onClick={() =>
                    void onCopyText(adminSyncStatus.primaryDbId, 'معرّف قاعدة البيانات')
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[var(--primary)] font-bold cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  نسخ Database ID
                </button>
              )}
            </div>
          )}
          {adminSyncStatus?.defaultDbError && (
            <p className="text-amber-300 font-bold">
              تنبيه الربط: {adminSyncStatus.defaultDbError}. تأكد أن تطبيق الأندرويد يقرأ من نفس معرّف القاعدة أعلاه (وإشعارات النظام والتطبيق مغلق تتطلب تفعيل FCM داخل التطبيق).
            </p>
          )}
        </div>

        <div className="space-y-2">
          {announcements.map((a) => {
            const kind = announcementKindFromKey(a.kind);
            return (
              <div
                key={a.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {a.imageData && (
                    <img
                      src={a.imageData}
                      alt={a.titleAr}
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-400 text-[10px] font-bold">
                        {ANNOUNCEMENT_KIND_LABELS[kind]}
                      </span>
                      {a.pinned && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                          مثبّت
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          a.active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {a.active ? 'مفعّل' : 'مخفي'}
                      </span>
                      {a.promoCode && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 text-[10px] font-bold">
                          كود: {a.promoCode}
                        </span>
                      )}
                      {a.targetGameId && (
                        <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                          لعبة: {games.find((g) => g.id === a.targetGameId)?.nameAr ?? a.targetGameId}
                        </span>
                      )}
                      {a.targetCategoryKey && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-bold">
                          قسم: {labelForCategoryKey(storeSettings, a.targetCategoryKey)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-extrabold truncate">{a.titleAr}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{a.bodyAr}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    title={a.pinned ? 'إلغاء التثبيت' : 'تثبيت'}
                    onClick={() =>
                      void runInline(`ann-pin:${a.id}`, () =>
                        onSaveAnnouncement(a.id, { ...a, pinned: !a.pinned }, true)
                      )
                    }
                    className={`p-2 rounded-xl disabled:opacity-50 cursor-pointer ${
                      a.pinned
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    title={a.active ? 'إخفاء الإشعار' : 'تفعيل الإشعار'}
                    onClick={() =>
                      void runInline(`ann-toggle:${a.id}`, () =>
                        onSaveAnnouncement(a.id, { ...a, active: !a.active }, true)
                      )
                    }
                    className={`p-2 rounded-xl disabled:opacity-50 cursor-pointer ${
                      a.active
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-500/20 text-slate-400'
                    }`}
                  >
                    {a.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnn(a);
                      setAnnModalOpen(true);
                    }}
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {confirmDeleteKey === `ann:${a.id}` ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => {
                          setConfirmDeleteKey(null);
                          void runInline(`ann-del:${a.id}`, () => onDeleteAnnouncement(a.id));
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(`ann:${a.id}`)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <FlashOfferEditorModal
        key={editingOffer?.id ?? (offerModalOpen ? 'new-offer' : 'closed-offer')}
        open={offerModalOpen}
        existing={editingOffer}
        onClose={() => setOfferModalOpen(false)}
        onSave={onSaveFlashOffer}
      />

      <PromoCodeEditorModal
        key={editingPromo?.id ?? (promoModalOpen ? 'new-promo' : 'closed-promo')}
        open={promoModalOpen}
        existing={editingPromo}
        onClose={() => setPromoModalOpen(false)}
        onSave={onSavePromo}
      />

      <PromoCodeV2EditorModal
        key={
          editingPromoV2?.id ??
          editingPromoV2?.code ??
          (promoV2ModalOpen ? 'new-promo-v2' : 'closed-promo-v2')
        }
        open={promoV2ModalOpen}
        existing={editingPromoV2}
        onClose={() => setPromoV2ModalOpen(false)}
        onSave={onSavePromoV2}
      />

      <RewardEditorModal
        key={editingReward?.id ?? (rewardModalOpen ? 'new-reward' : 'closed-reward')}
        open={rewardModalOpen}
        existing={editingReward}
        onClose={() => setRewardModalOpen(false)}
        onSave={onSaveReward}
      />

      <AnnouncementEditorModal
        key={editingAnn?.id ?? (annModalOpen ? 'new-ann' : 'closed-ann')}
        open={annModalOpen}
        existing={editingAnn}
        games={games}
        storeSettings={storeSettings}
        onClose={() => setAnnModalOpen(false)}
        onSave={onSaveAnnouncement}
      />
    </div>
  );
};

export const DeveloperUiImagesTab: React.FC<{
  uiSlots: Record<string, RemoteCatalogItem>;
  onSaveSlot: (slotId: string, item: RemoteCatalogItem) => Promise<void>;
  onResetSlot: (slotId: string) => Promise<void>;
  onNotifyError?: (msg: string) => void;
}> = ({ uiSlots, onSaveSlot, onResetSlot, onNotifyError }) => {
  const [urlDrafts, setUrlDrafts] = useState<Record<string, string>>({});
  const [slotErrors, setSlotErrors] = useState<Record<string, string>>({});
  const [busySlotId, setBusySlotId] = useState<string | null>(null);

  const slotsMeta = [
    {
      id: StoreUiSlots.HERO_BANNER,
      label: 'بانر الواجهة الرئيسية (Hero)',
      defaultImg: STORE_ASSET_IMAGES.heroBanner
    },
    {
      id: StoreUiSlots.ACCESSORIES_BANNER,
      label: 'صورة قسم الإكسسوارات',
      defaultImg: STORE_ASSET_IMAGES.accessoriesBanner
    },
    {
      id: StoreUiSlots.GAMING_BANNER,
      label: 'صورة قسم شحن الألعاب',
      defaultImg: STORE_ASSET_IMAGES.gamingBanner
    },
    {
      id: StoreUiSlots.STORE_LOGO,
      label: 'شعار المتجر الرسمي 4R',
      defaultImg: STORE_ASSET_IMAGES.appLogo
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {slotsMeta.map((slot) => {
        const custom = uiSlots[slot.id];
        const preview = custom?.imageData || slot.defaultImg;
        const urlVal = urlDrafts[slot.id] ?? '';
        const errMsg = slotErrors[slot.id];
        const isBusy = busySlotId === slot.id;
        return (
          <div
            key={slot.id}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[var(--primary)]" />
                <span className="text-xs font-extrabold">{slot.label}</span>
              </div>
              {custom && (
                <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-400 text-[10px] font-bold">
                  مخصّصة
                </span>
              )}
            </div>

            <img src={preview} alt={slot.label} className="w-full h-32 object-cover rounded-xl" />

            <div className="flex items-center gap-2">
              <label
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] text-slate-950 py-2 text-xs font-extrabold ${
                  isBusy ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                }`}
              >
                {isBusy ? 'جاري الرفع والحفظ...' : 'اختيار من الجهاز'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isBusy}
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    setSlotErrors((prev) => ({ ...prev, [slot.id]: '' }));
                    setBusySlotId(slot.id);
                    try {
                      const encoded = await encodePickedImageFileToDataUri(f);
                      if (!encoded) {
                        setSlotErrors((prev) => ({
                          ...prev,
                          [slot.id]: 'تعذر ضغط الصورة أو حجمها كبير جداً'
                        }));
                        return;
                      }
                      await onSaveSlot(slot.id, {
                        id: slot.id,
                        itemKind: 'ui_banner',
                        titleAr: slot.label,
                        imageData: encoded,
                        priceEgp: 0,
                        featuredDeal: false,
                        warrantyMonths: 0,
                        requiresServerZone: false,
                        active: true
                      });
                    } catch (err) {
                      const msg = formatDevErrorAr(err);
                      setSlotErrors((prev) => ({ ...prev, [slot.id]: msg }));
                      onNotifyError?.(msg);
                    } finally {
                      setBusySlotId(null);
                    }
                  }}
                />
              </label>

              {custom && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    setSlotErrors((prev) => ({ ...prev, [slot.id]: '' }));
                    setBusySlotId(slot.id);
                    try {
                      await onResetSlot(slot.id);
                    } catch (err) {
                      const msg = formatDevErrorAr(err);
                      setSlotErrors((prev) => ({ ...prev, [slot.id]: msg }));
                      onNotifyError?.(msg);
                    } finally {
                      setBusySlotId(null);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  افتراضي
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="url"
                dir="ltr"
                value={urlVal}
                onChange={(e) => {
                  setUrlDrafts((prev) => ({ ...prev, [slot.id]: e.target.value }));
                  if (errMsg) setSlotErrors((prev) => ({ ...prev, [slot.id]: '' }));
                }}
                placeholder="أو رابط صورة مباشر (https://...)"
                className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-2.5 py-1.5 text-[11px] text-left"
              />
              <button
                type="button"
                disabled={!urlVal.trim() || isBusy}
                onClick={async () => {
                  const clean = urlVal.trim();
                  if (!clean) return;
                  if (!/^(https?:\/\/|\/|data:image\/)/i.test(clean)) {
                    setSlotErrors((prev) => ({
                      ...prev,
                      [slot.id]: 'أدخل رابط صورة يبدأ بـ https:// أو http://'
                    }));
                    return;
                  }
                  setSlotErrors((prev) => ({ ...prev, [slot.id]: '' }));
                  setBusySlotId(slot.id);
                  try {
                    await onSaveSlot(slot.id, {
                      id: slot.id,
                      itemKind: 'ui_banner',
                      titleAr: slot.label,
                      imageData: clean,
                      priceEgp: 0,
                      featuredDeal: false,
                      warrantyMonths: 0,
                      requiresServerZone: false,
                      active: true
                    });
                    setUrlDrafts((prev) => ({ ...prev, [slot.id]: '' }));
                  } catch (err) {
                    const msg = formatDevErrorAr(err);
                    setSlotErrors((prev) => ({ ...prev, [slot.id]: msg }));
                    onNotifyError?.(msg);
                  } finally {
                    setBusySlotId(null);
                  }
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--primary)] disabled:opacity-40 cursor-pointer"
              >
                تطبيق
              </button>
            </div>
            {errMsg && <p className="text-[11px] font-bold text-rose-400">{errMsg}</p>}
          </div>
        );
      })}
    </div>
  );
};

export const DeveloperSettingsTab: React.FC<{
  settings: LiveStoreSettings;
  currentUsername: string;
  onSaveSettings: (next: LiveStoreSettings) => Promise<void>;
  onChangeAuth: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onLockStudio: () => void;
  onNotifyError?: (msg: string) => void;
}> = ({
  settings,
  currentUsername,
  onSaveSettings,
  onChangeAuth,
  onLockStudio,
  onNotifyError
}) => {
  const [shippingFee, setShippingFee] = useState(String(settings.shippingFeeEgp));
  const [freeThreshold, setFreeThreshold] = useState(String(settings.freeShippingThresholdEgp));
  const [vodafone, setVodafone] = useState(settings.vodafoneCashNumber);
  const [instapay, setInstapay] = useState(settings.instapayNumber);
  const [notice, setNotice] = useState(settings.storeNoticeBanner ?? '');
  const [androidAppUrl, setAndroidAppUrl] = useState(settings.androidAppUrl ?? '');
  const [androidUrlError, setAndroidUrlError] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [customCategories, setCustomCategories] = useState<Record<string, string>>(
    settings.customCategories
  );
  const [categoryLabels, setCategoryLabels] = useState<Record<string, string>>(
    settings.categoryLabels
  );
  const [newCatName, setNewCatName] = useState('');
  const [saving, setSaving] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    if (saving) return;
    setShippingFee(String(settings.shippingFeeEgp));
    setFreeThreshold(String(settings.freeShippingThresholdEgp));
    setVodafone(settings.vodafoneCashNumber);
    setInstapay(settings.instapayNumber);
    setNotice(settings.storeNoticeBanner ?? '');
    setAndroidAppUrl(settings.androidAppUrl ?? '');
    setCustomCategories(settings.customCategories);
    setCategoryLabels(settings.categoryLabels);
  }, [settings, saving]);

  const filterEntries = allStoreFilterEntries({
    ...settings,
    customCategories,
    categoryLabels
  });

  const normalizedPreview = normalizeAndroidAppUrl(androidAppUrl);
  const isMediaFirePage = /mediafire\.com/i.test(androidAppUrl);
  const defaultCategoryKeys = new Set<string>(Object.values(StoreCategory));

  const handleSave = async () => {
    const rawAndroid = androidAppUrl.trim();
    const normalizedAndroid = normalizeAndroidAppUrl(rawAndroid);
    if (rawAndroid.length > 0 && !normalizedAndroid) {
      setAndroidUrlError('أدخل رابط تحميل صحيح يبدأ بـ https:// أو http://');
      return;
    }

    const parsedShipping = Number(StoreConfig.normalizeDigits(shippingFee));
    const parsedThreshold = Number(StoreConfig.normalizeDigits(freeThreshold));
    if (!Number.isFinite(parsedShipping) || parsedShipping < 0 || parsedShipping > 5000) {
      setSettingsError('رسوم الشحن يجب أن تكون بين 0 و 5000 ج.م');
      return;
    }
    if (!Number.isFinite(parsedThreshold) || parsedThreshold < 0 || parsedThreshold > 500000) {
      setSettingsError('حد الشحن المجاني يجب أن يكون بين 0 و 500000 ج.م');
      return;
    }
    const cleanVodafone = vodafone.trim() || StoreConfig.VODAFONE_CASH_NUMBER;
    if (cleanVodafone.length < 8 || cleanVodafone.length > 30) {
      setSettingsError('رقم فودافون كاش يجب أن يكون بين 8 و 30 حرفاً/رقماً');
      return;
    }
    const cleanInstapay = instapay.trim() || StoreConfig.INSTAPAY_NUMBER;
    if (cleanInstapay.length < 4 || cleanInstapay.length > 50) {
      setSettingsError('رقم أو عنوان إنستاباي يجب أن يكون بين 4 و 50 حرفاً');
      return;
    }

    setAndroidUrlError(null);
    setSettingsError(null);
    setSaving(true);
    try {
      await onSaveSettings({
        shippingFeeEgp: Math.round(parsedShipping),
        freeShippingThresholdEgp: Math.round(parsedThreshold),
        vodafoneCashNumber: cleanVodafone,
        instapayNumber: cleanInstapay,
        storeNoticeBanner: notice.trim() || null,
        androidAppUrl: normalizedAndroid,
        customCategories,
        categoryLabels,
        disabledDefaultPromos: settings.disabledDefaultPromos ?? []
      });
    } catch (err) {
      const msg = formatDevErrorAr(err);
      setSettingsError(msg);
      onNotifyError?.(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <Settings className="w-4 h-4 text-[var(--primary)]" />
          <span>إعدادات الشحن وأرقام التحويل</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">رسوم الشحن (ج.م)</label>
            <input
              type="number"
              value={shippingFee}
              onChange={(e) => setShippingFee(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">حد الشحن المجاني (ج.م)</label>
            <input
              type="number"
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">رقم فودافون كاش</label>
            <input
              type="text"
              value={vodafone}
              onChange={(e) => setVodafone(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">رقم / حساب إنستاباي</label>
            <input
              type="text"
              value={instapay}
              onChange={(e) => setInstapay(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-[var(--text-muted)]">
              شريط تنبيه أعلى المتجر (اختياري)
            </label>
            {notice.trim() && (
              <button
                type="button"
                onClick={() => setNotice('')}
                className="text-[11px] font-bold text-rose-400 cursor-pointer"
              >
                مسح الشريط
              </button>
            )}
          </div>
          <input
            type="text"
            value={notice}
            onChange={(e) => setNotice(e.target.value)}
            placeholder="مثال: خصم 10% بكود 4R10 لفترة محدودة"
            maxLength={180}
            className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Android APK Download Link */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>رابط تحميل برنامج الأندرويد (APK)</span>
          </div>
          {androidAppUrl !== StoreConfig.ANDROID_APK_URL && (
            <button
              type="button"
              onClick={() => setAndroidAppUrl(StoreConfig.ANDROID_APK_URL)}
              className="text-[11px] font-bold text-cyan-400 cursor-pointer"
            >
              استعادة الرابط الرسمي
            </button>
          )}
        </div>

        <div>
          <label className="text-[11px] font-bold text-[var(--text-muted)]">
            رابط ملف APK المباشر (عند ضغط العميل يبدأ تنزيل الملف فوراً)
          </label>
          <input
            type="url"
            dir="ltr"
            value={androidAppUrl}
            onChange={(e) => {
              setAndroidAppUrl(e.target.value);
              if (androidUrlError) setAndroidUrlError(null);
            }}
            placeholder="https://drive.google.com/file/d/... أو Dropbox / GitHub Releases"
            maxLength={500}
            className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-sm text-left"
          />
          {androidUrlError && (
            <p className="mt-1 text-xs font-bold text-rose-400">{androidUrlError}</p>
          )}
        </div>

        {isMediaFirePage && (
          <p className="rounded-xl bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-[11px] font-bold text-amber-300 leading-relaxed">
            تنبيه: روابط MediaFire تفتح صفحة موقع MediaFire قبل التنزيل. لكي يبدأ تنزيل الـ APK تلقائياً فور الضغط، ارفعه على Google Drive أو Dropbox أو GitHub Releases.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'جاري الحفظ...' : 'حفظ رابط APK'}
          </button>

          {normalizedPreview && (
            <a
              href={normalizedPreview}
              target={normalizedPreview.startsWith('/') ? undefined : '_blank'}
              rel="noopener noreferrer"
              download="4R.ONLINE.apk"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-xs font-bold hover:bg-cyan-500/25 transition"
            >
              <Download className="w-3.5 h-3.5" />
              تجربة تنزيل APK الآن
            </a>
          )}
        </div>

        <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
          طريقة الرفع للتحميل الفوري: ارفع ملف <strong>.apk</strong> على <strong>Google Drive</strong> (بصلاحية «أي شخص لديه الرابط») أو <strong>Dropbox</strong> أو <strong>GitHub Releases</strong> ثم الصق الرابط واضغط «حفظ رابط APK». يتم تحويل روابط Google Drive وDropbox تلقائياً لبدء التحميل المباشر بدون صفحات وسطية.
        </p>
      </div>

      {/* Categories Manager */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3">
        <h3 className="text-sm font-extrabold">إدارة الأصناف والأقسام</h3>

        <div className="flex gap-2">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="إضافة قسم جديد (مثال: ساعات ذكية)"
            className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              const clean = newCatName.trim();
              if (clean.length < 2) return;
              const key = `cat_${Date.now()}`;
              setCustomCategories((prev) => ({ ...prev, [key]: clean }));
              setNewCatName('');
            }}
            className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            إضافة قسم
          </button>
        </div>

        <div className="space-y-2">
          {filterEntries.map(([key, label]) => {
            const isDefault = defaultCategoryKeys.has(key);
            const hasCustomLabel = Boolean(categoryLabels[key]?.trim());
            return (
              <div key={key} className="flex items-center gap-2">
                <span
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                    isDefault
                      ? 'bg-slate-500/20 text-[var(--text-muted)]'
                      : 'bg-cyan-500/15 text-cyan-400'
                  }`}
                >
                  {isDefault ? 'افتراضي' : 'مخصص'}
                </span>
                <input
                  type="text"
                  value={categoryLabels[key] ?? label}
                  onChange={(e) =>
                    setCategoryLabels((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-1.5 text-xs"
                />
                {isDefault && hasCustomLabel && (
                  <button
                    type="button"
                    title="استعادة الاسم الافتراضي"
                    onClick={() =>
                      setCategoryLabels((prev) => {
                        const copy = { ...prev };
                        delete copy[key];
                        return copy;
                      })
                    }
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                {key in customCategories && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomCategories((prev) => {
                        const copy = { ...prev };
                        delete copy[key];
                        return copy;
                      });
                      setCategoryLabels((prev) => {
                        const copy = { ...prev };
                        delete copy[key];
                        return copy;
                      });
                    }}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {settingsError && (
        <p className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs font-bold text-rose-400">
          {settingsError}
        </p>
      )}

      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSave()}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
      >
        <Save className="w-4 h-4" />
        {saving ? 'جاري الحفظ...' : 'حفظ جميع الإعدادات'}
      </button>

      <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-color)]">
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] py-2.5 text-xs font-bold cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          تغيير يوزر وباسورد المطور
        </button>
        <button
          type="button"
          onClick={onLockStudio}
          className="px-4 py-2.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold cursor-pointer"
        >
          قفل الاستوديو
        </button>
      </div>

      <ChangeDeveloperAuthModal
        open={authModalOpen}
        currentUsername={currentUsername}
        onClose={() => setAuthModalOpen(false)}
        onSave={onChangeAuth}
      />
    </div>
  );
};

