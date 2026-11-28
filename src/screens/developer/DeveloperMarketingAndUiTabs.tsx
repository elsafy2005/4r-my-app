import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Image as ImageIcon,
  Link2,
  Lock,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingUp,
  Type
} from 'lucide-react';
import { formatEgp, StoreConfig } from '../../config/storeConfig';
import type { AdminAccessoryItem, AdminGameItem } from '../../context/StoreContext';
import { STORE_ASSET_IMAGES } from '../../data/storeCatalog';
import {
  allStoreFilterEntries,
  ANNOUNCEMENT_KIND_LABELS,
  announcementKindFromKey,
  DELETED_PROMO_MARKER,
  GameTopUpTitle,
  LiveStoreSettings,
  OrderStatus,
  RemoteCatalogItem,
  StoreAnnouncement,
  StoreCategory,
  StoreOrder,
  StorePromoCode,
  StoreUiSlots,
  STORE_CATEGORY_LABELS
} from '../../types/store';
import { StoreCatalogImage } from '../../components/StoreUiComponents';
import { encodePickedImageFileToDataUri } from '../../utils/imageUtils';
import {
  AnnouncementEditorModal,
  ChangeDeveloperAuthModal,
  FlashOfferEditorModal,
  PromoCodeEditorModal
} from './DeveloperDialogs';

export const DeveloperMarketingTab: React.FC<{
  orders: StoreOrder[];
  remoteCatalogItems: RemoteCatalogItem[];
  promos: StorePromoCode[];
  announcements: StoreAnnouncement[];
  games: GameTopUpTitle[];
  storeSettings: LiveStoreSettings;
  onSaveFlashOffer: (id: string, item: RemoteCatalogItem) => Promise<void>;
  onDeleteCatalogItem: (id: string) => Promise<void>;
  onSavePromo: (id: string, promo: StorePromoCode) => Promise<void>;
  onDeletePromo: (id: string) => Promise<void>;
  onSaveAnnouncement: (id: string, ann: StoreAnnouncement, isEdit: boolean) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
}> = ({
  orders,
  remoteCatalogItems,
  promos,
  announcements,
  games,
  storeSettings,
  onSaveFlashOffer,
  onDeleteCatalogItem,
  onSavePromo,
  onDeletePromo,
  onSaveAnnouncement,
  onDeleteAnnouncement
}) => {
  const [editingOffer, setEditingOffer] = useState<RemoteCatalogItem | null>(null);
  const [offerModalOpen, setOfferModalOpen] = useState(false);

  const [editingPromo, setEditingPromo] = useState<StorePromoCode | null>(null);
  const [promoModalOpen, setPromoModalOpen] = useState(false);

  const [editingAnn, setEditingAnn] = useState<StoreAnnouncement | null>(null);
  const [annModalOpen, setAnnModalOpen] = useState(false);

  const [busyPromoId, setBusyPromoId] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const flashOfferItems = useMemo(
    () => remoteCatalogItems.filter((i) => i.itemKind === 'flash_offer'),
    [remoteCatalogItems]
  );

  const builtInPromoCodesSet = useMemo(
    () => new Set(StoreConfig.PROMO_RULES.map((r) => r.code.toUpperCase())),
    []
  );

  const { mergedPromos, deletedBuiltInPromoIds } = useMemo(() => {
    const map = new Map<
      string,
      StorePromoCode & { isBuiltInRule: boolean; remoteDocId: string | null }
    >();
    StoreConfig.PROMO_RULES.forEach((rule) => {
      const codeKey = rule.code.toUpperCase();
      map.set(codeKey, {
        id: codeKey,
        code: codeKey,
        discountType: rule.fixedDiscountEgp > 0 ? 'fixed' : 'percent',
        discountValue:
          rule.fixedDiscountEgp > 0
            ? rule.fixedDiscountEgp
            : Math.round(rule.percentDiscount * 100),
        minOrderEgp: rule.minOrderEgp,
        maxDiscountEgp: rule.maxDiscountEgp,
        descriptionAr: rule.descriptionAr,
        active: true,
        isBuiltInRule: true,
        remoteDocId: null
      });
    });

    const deletedIds: string[] = [];
    promos.forEach((p) => {
      const codeKey = p.code.trim().toUpperCase();
      const isDeletedTombstone = !p.active && p.descriptionAr === DELETED_PROMO_MARKER;
      if (isDeletedTombstone) {
        map.delete(codeKey);
        deletedIds.push(p.id);
      } else {
        map.set(codeKey, {
          ...p,
          isBuiltInRule: builtInPromoCodesSet.has(codeKey),
          remoteDocId: p.id
        });
      }
    });

    return {
      mergedPromos: Array.from(map.values()),
      deletedBuiltInPromoIds: deletedIds
    };
  }, [promos, builtInPromoCodesSet]);

  const confirmedOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === OrderStatus.COMPLETED ||
          o.status === OrderStatus.PROCESSING ||
          o.paymentVerified
      ),
    [orders]
  );

  const confirmedRevenue = useMemo(
    () => confirmedOrders.reduce((acc, o) => acc + o.totalAmount, 0),
    [confirmedOrders]
  );

  const categoryEntries = useMemo(() => allStoreFilterEntries(storeSettings), [storeSettings]);

  return (
    <div className="space-y-6">
      {/* Revenue KPI */}
      <div className="rounded-2xl bg-gradient-to-l from-emerald-500/20 to-cyan-500/15 border border-emerald-500/30 p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-[var(--text-muted)]">إجمالي المبيعات المؤكدة</p>
          <p className="text-2xl font-black text-emerald-400 mt-0.5 tabular-nums">
            {formatEgp(confirmedRevenue)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
            من {confirmedOrders.length} طلب مؤكد / قيد التنفيذ
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
          <TrendingUp className="w-6 h-6" />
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
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            عرض جديد
          </button>
        </div>

        {flashOfferItems.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 text-center text-xs text-[var(--text-muted)]">
            لا توجد عروض مخصصة حالياً — يتم عرض المنتجات المميزة تلقائياً أو يمكنك إضافة عرض خاص جديد.
          </div>
        ) : (
          <div className="space-y-2">
            {flashOfferItems.map((offer) => (
              <div
                key={offer.id}
                className={`rounded-2xl bg-[var(--bg-card)] border p-3.5 flex items-center justify-between gap-3 ${
                  offer.active ? 'border-[var(--border-color)]' : 'border-rose-500/30 opacity-75'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <StoreCatalogImage
                    imageData={offer.imageData}
                    categoryKey={offer.categoryKey ?? StoreCategory.CHARGERS}
                    accentColor="#F59E0B"
                    alt={offer.titleAr}
                    className="w-12 h-12 rounded-xl shrink-0"
                    iconSizeClass="w-5 h-5"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-extrabold truncate">{offer.titleAr}</p>
                      {!offer.active && (
                        <span className="text-[10px] font-bold text-rose-400">موقوف</span>
                      )}
                    </div>
                    <p className="text-[11px] text-amber-400 font-bold tabular-nums">
                      {formatEgp(offer.priceEgp)}{' '}
                      {offer.originalPriceEgp ? `(بدلاً من ${formatEgp(offer.originalPriceEgp)})` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void onSaveFlashOffer(offer.id, { ...offer, active: !offer.active })
                    }
                    title={offer.active ? 'إيقاف العرض' : 'تفعيل العرض'}
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                  >
                    {offer.active ? <Eye className="w-4 h-4 text-emerald-400" /> : <EyeOff className="w-4 h-4 text-rose-400" />}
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
                  <button
                    type="button"
                    onClick={() => void onDeleteCatalogItem(offer.id)}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
            <h3 className="text-sm font-extrabold">أكواد الخصم ({mergedPromos.length})</h3>
          </div>
          <div className="flex items-center gap-2">
            {deletedBuiltInPromoIds.length > 0 && (
              <button
                type="button"
                disabled={busyPromoId === '__restore__'}
                onClick={async () => {
                  setBusyPromoId('__restore__');
                  setPromoError(null);
                  try {
                    await Promise.all(deletedBuiltInPromoIds.map((id) => onDeletePromo(id)));
                  } catch {
                    setPromoError('تعذر استعادة الأكواد الأساسية — تحقق من الصلاحيات.');
                  } finally {
                    setBusyPromoId(null);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] font-bold hover:border-[var(--primary)] cursor-pointer disabled:opacity-50"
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
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              إضافة كود
            </button>
          </div>
        </div>

        {promoError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-xs font-bold text-rose-400">
            {promoError}
          </div>
        )}

        {mergedPromos.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 text-center text-xs text-[var(--text-muted)]">
            لا توجد أكواد خصم حالياً — اضغط «إضافة كود» لإنشاء كود جديد.
          </div>
        ) : (
          <div className="space-y-2">
            {mergedPromos.map((p) => {
              const isBusy = busyPromoId === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl bg-[var(--bg-card)] border p-3.5 flex items-center justify-between gap-3 ${
                    p.active ? 'border-[var(--border-color)]' : 'border-rose-500/30 opacity-75'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-amber-400">{p.code}</span>
                      <span className="text-[11px] font-bold text-[var(--text-muted)]">
                        · {p.active ? 'مفعّل' : 'متوقف'}
                        {p.isBuiltInRule ? ' · أساسي' : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{p.descriptionAr}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        setBusyPromoId(p.id);
                        setPromoError(null);
                        try {
                          await onSavePromo(p.id, { ...p, active: !p.active });
                        } catch {
                          setPromoError('تعذر تحديث حالة كود الخصم — تحقق من الصلاحيات.');
                        } finally {
                          setBusyPromoId(null);
                        }
                      }}
                      title={p.active ? 'إيقاف الكود' : 'تفعيل الكود'}
                      className="p-2 rounded-xl bg-[var(--bg-surface)] cursor-pointer disabled:opacity-50"
                    >
                      {p.active ? (
                        <Eye className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-rose-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setEditingPromo(p);
                        setPromoModalOpen(true);
                      }}
                      className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer disabled:opacity-50"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      title="حذف كود الخصم"
                      onClick={async () => {
                        setBusyPromoId(p.id);
                        setPromoError(null);
                        try {
                          if (p.isBuiltInRule) {
                            const codeKey = p.code.trim().toUpperCase();
                            const safeVal =
                              p.discountType === 'percent'
                                ? Math.min(95, Math.max(1, p.discountValue || 10))
                                : Math.max(1, p.discountValue || 10);
                            await onSavePromo(codeKey, {
                              id: codeKey,
                              code: codeKey,
                              discountType: p.discountType,
                              discountValue: safeVal,
                              minOrderEgp: Math.max(0, p.minOrderEgp),
                              maxDiscountEgp: Math.max(0, p.maxDiscountEgp),
                              descriptionAr: DELETED_PROMO_MARKER,
                              active: false
                            });
                            if (p.remoteDocId && p.remoteDocId !== codeKey) {
                              await onDeletePromo(p.remoteDocId);
                            }
                          } else {
                            await onDeletePromo(p.id);
                          }
                        } catch {
                          setPromoError(
                            'تعذر حذف كود الخصم — تأكد من تسجيل الدخول بحساب المالك وصلاحيات Firestore.'
                          );
                        } finally {
                          setBusyPromoId(null);
                        }
                      }}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
            <h3 className="text-sm font-extrabold">الرسائل والإشعارات ({announcements.length})</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingAnn(null);
              setAnnModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-cyan-500/20 text-cyan-400 text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            إرسال إشعار
          </button>
        </div>

        {announcements.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-5 text-center text-xs text-[var(--text-muted)]">
            لم يتم إرسال إشعارات أو رسائل ترويجية للعملاء بعد.
          </div>
        ) : (
          <div className="space-y-2">
            {announcements.map((a) => {
              const kind = announcementKindFromKey(a.kind);
              return (
                <div
                  key={a.id}
                  className={`rounded-2xl bg-[var(--bg-card)] border p-3.5 flex items-center justify-between gap-3 ${
                    a.active ? 'border-[var(--border-color)]' : 'border-rose-500/30 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {a.imageData && (
                      <img
                        src={a.imageData}
                        alt={a.titleAr}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-extrabold truncate">{a.titleAr}</p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">{a.bodyAr}</p>
                      <p className="text-[10px] text-[var(--primary)] font-bold">
                        {ANNOUNCEMENT_KIND_LABELS[kind]}
                        {a.pinned ? ' · مثبّت' : ''}
                        {a.promoCode ? ` · كود ${a.promoCode}` : ''}
                        {!a.active ? ' · مخفي' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void onSaveAnnouncement(a.id, { ...a, pinned: !a.pinned }, true)}
                      title={a.pinned ? 'إلغاء التثبيت' : 'تثبيت أعلى المتجر'}
                      className={`p-2 rounded-xl bg-[var(--bg-surface)] cursor-pointer ${
                        a.pinned ? 'text-amber-400' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onSaveAnnouncement(a.id, { ...a, active: !a.active }, true)}
                      title={a.active ? 'إخفاء' : 'إظهار'}
                      className="p-2 rounded-xl bg-[var(--bg-surface)] cursor-pointer"
                    >
                      {a.active ? <Eye className="w-4 h-4 text-emerald-400" /> : <EyeOff className="w-4 h-4 text-rose-400" />}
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
                    <button
                      type="button"
                      onClick={() => void onDeleteAnnouncement(a.id)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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

      <AnnouncementEditorModal
        key={editingAnn?.id ?? (annModalOpen ? 'new-ann' : 'closed-ann')}
        open={annModalOpen}
        existing={editingAnn}
        games={games}
        categoryEntries={categoryEntries}
        onClose={() => setAnnModalOpen(false)}
        onSave={onSaveAnnouncement}
      />
    </div>
  );
};

interface UiSlotTextConfig {
  id: string;
  label: string;
  defaultImg?: string;
  defaultTitle: string;
  titleLabel: string;
  defaultSubtitle: string;
  subtitleLabel: string;
  defaultBadge?: string;
  badgeLabel?: string;
}

const BANNER_SLOT_CONFIGS: UiSlotTextConfig[] = [
  {
    id: StoreUiSlots.HERO_BANNER,
    label: 'بانر الواجهة الرئيسية (Hero)',
    defaultImg: STORE_ASSET_IMAGES.heroBanner,
    titleLabel: 'العنوان الرئيسي للبانر',
    defaultTitle: 'أقوى إكسسوارات الموبايل وشحن الألعاب في مصر',
    subtitleLabel: 'النص الفرعي للبانر',
    defaultSubtitle: 'شحن فوري للألعاب • توصيل سريع • كود خصم 4R10',
    badgeLabel: 'الشارة العلوية للبانر',
    defaultBadge: 'تشكيلة 4R الأصلية'
  },
  {
    id: StoreUiSlots.ACCESSORIES_BANNER,
    label: 'بطاقة قسم الإكسسوارات',
    defaultImg: STORE_ASSET_IMAGES.accessoriesBanner,
    titleLabel: 'عنوان البطاقة',
    defaultTitle: 'إكسسوارات الموبايل',
    subtitleLabel: 'الوصف المختصر',
    defaultSubtitle: 'شواحن • سماعات • حماية'
  },
  {
    id: StoreUiSlots.GAMING_BANNER,
    label: 'بطاقة قسم شحن الألعاب',
    defaultImg: STORE_ASSET_IMAGES.gamingBanner,
    titleLabel: 'عنوان البطاقة',
    defaultTitle: 'شحن الألعاب الفوري',
    subtitleLabel: 'الوصف المختصر',
    defaultSubtitle: 'ببجي • فري فاير • فالورانت'
  },
  {
    id: StoreUiSlots.STORE_LOGO,
    label: 'شعار واسم المتجر (4R Logo)',
    defaultImg: STORE_ASSET_IMAGES.appLogo,
    titleLabel: 'اسم المتجر الرئيسي',
    defaultTitle: '4R Store',
    subtitleLabel: 'الوصف أسفل الاسم',
    defaultSubtitle: 'إكسسوارات الموبايل وشحن الألعاب الفوري'
  }
];

const TEXT_SECTION_CONFIGS: UiSlotTextConfig[] = [
  {
    id: StoreUiSlots.FLASH_SECTION_TEXT,
    label: 'قسم العروض والخصومات',
    titleLabel: 'عنوان القسم',
    defaultTitle: 'أقوى العروض والخصومات',
    subtitleLabel: 'النص الجانبي',
    defaultSubtitle: 'لفترة محدودة'
  },
  {
    id: StoreUiSlots.GAMES_SECTION_TEXT,
    label: 'قسم وشاشة شحن الألعاب',
    titleLabel: 'عنوان القسم بالرئيسية',
    defaultTitle: 'اشحن لعبتك في ثوانٍ',
    badgeLabel: 'عنوان صفحة شحن الألعاب',
    defaultBadge: 'مركز شحن الألعاب',
    subtitleLabel: 'الوصف في صفحة شحن الألعاب',
    defaultSubtitle: 'شحن مباشر وفوري بمعرّف اللاعب'
  },
  {
    id: StoreUiSlots.ACCESSORIES_SECTION_TEXT,
    label: 'قسم الإكسسوارات ومربع البحث',
    titleLabel: 'عنوان قائمة المنتجات',
    defaultTitle: 'إكسسوارات الموبايل المختارة',
    subtitleLabel: 'نص مربع البحث (Placeholder)',
    defaultSubtitle: 'ابحث عن شاحن سريع، سماعة، مبرد، أو جراب...'
  },
  {
    id: StoreUiSlots.WARRANTY_SECTION_TEXT,
    label: 'بانر قسم الضمان والاستبدال',
    titleLabel: 'عنوان بانر الضمان',
    defaultTitle: 'قسم الاستبدال والضمان — سنة كاملة',
    subtitleLabel: 'وصف شروط الضمان للعميل',
    defaultSubtitle:
      'منتجات هذا القسم مشمولة بضمان استبدال لمدة 12 شهراً بشرط عدم القطع أو الكسر وتوفر العلبة الأصلية.'
  }
];

export const DeveloperUiImagesTab: React.FC<{
  uiSlots: Record<string, RemoteCatalogItem>;
  allGames: AdminGameItem[];
  allAccessories: AdminAccessoryItem[];
  onSaveSlot: (slotId: string, item: RemoteCatalogItem) => Promise<void>;
  onResetSlot: (slotId: string) => Promise<void>;
}> = ({ uiSlots, allGames, allAccessories, onSaveSlot, onResetSlot }) => {
  const [urlTargetId, setUrlTargetId] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [textDrafts, setTextDrafts] = useState<
    Record<string, { titleAr?: string; subtitleAr?: string; badgeAr?: string }>
  >({});

  const filteredAccessories = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return allAccessories;
    return allAccessories.filter(
      (p) =>
        p.titleAr.toLowerCase().includes(q) || p.subtitleAr.toLowerCase().includes(q)
    );
  }, [allAccessories, productSearch]);

  const getDraftValues = (cfg: UiSlotTextConfig) => {
    const remote = uiSlots[cfg.id];
    const local = textDrafts[cfg.id];
    return {
      titleAr: local?.titleAr ?? remote?.titleAr ?? cfg.defaultTitle,
      subtitleAr: local?.subtitleAr ?? remote?.subtitleAr ?? cfg.defaultSubtitle,
      badgeAr: local?.badgeAr ?? remote?.badgeAr ?? cfg.defaultBadge ?? ''
    };
  };

  const setDraftField = (
    cfg: UiSlotTextConfig,
    field: 'titleAr' | 'subtitleAr' | 'badgeAr',
    value: string
  ) => {
    const current = getDraftValues(cfg);
    setTextDrafts((prev) => ({
      ...prev,
      [cfg.id]: { ...current, [field]: value }
    }));
  };

  const clearDraftForSlot = (slotId: string) => {
    setTextDrafts((prev) => {
      if (!(slotId in prev)) return prev;
      const copy = { ...prev };
      delete copy[slotId];
      return copy;
    });
  };

  const saveBannerImageOnly = async (cfg: UiSlotTextConfig, imageValue: string | null) => {
    setBusyId(cfg.id);
    setErrorMsg(null);
    const current = getDraftValues(cfg);
    try {
      await onSaveSlot(cfg.id, {
        id: cfg.id,
        itemKind: 'ui_banner',
        titleAr: current.titleAr.trim() || cfg.defaultTitle,
        subtitleAr: current.subtitleAr.trim() || null,
        badgeAr: cfg.badgeLabel ? current.badgeAr.trim() || null : null,
        imageData: imageValue,
        priceEgp: 0,
        featuredDeal: false,
        warrantyMonths: 0,
        requiresServerZone: false,
        active: true
      });
    } catch {
      setErrorMsg('تعذر حفظ الصورة — تحقق من صلاحيات Firestore أو حجم الصورة.');
    } finally {
      setBusyId(null);
    }
  };

  const saveSlotTextsOnly = async (cfg: UiSlotTextConfig) => {
    setBusyId(`text_${cfg.id}`);
    setErrorMsg(null);
    const current = getDraftValues(cfg);
    const existing = uiSlots[cfg.id];
    try {
      await onSaveSlot(cfg.id, {
        id: cfg.id,
        itemKind: 'ui_banner',
        titleAr: current.titleAr.trim() || cfg.defaultTitle,
        subtitleAr: current.subtitleAr.trim() || cfg.defaultSubtitle,
        badgeAr: cfg.badgeLabel ? current.badgeAr.trim() || cfg.defaultBadge || null : null,
        imageData: existing?.imageData ?? null,
        priceEgp: 0,
        featuredDeal: false,
        warrantyMonths: 0,
        requiresServerZone: false,
        active: true
      });
      clearDraftForSlot(cfg.id);
    } catch {
      setErrorMsg('تعذر حفظ النصوص — تحقق من صلاحيات Firestore.');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetUiSlot = async (slotId: string) => {
    setBusyId(`reset_${slotId}`);
    setErrorMsg(null);
    try {
      await onResetSlot(slotId);
      clearDraftForSlot(slotId);
    } catch {
      setErrorMsg('تعذر استعادة الإعداد الافتراضي.');
    } finally {
      setBusyId(null);
    }
  };

  const saveGameImage = async (game: AdminGameItem, imageValue: string | null) => {
    setBusyId(game.id);
    setErrorMsg(null);
    try {
      await onSaveSlot(game.id, {
        id: game.id,
        itemKind: 'game_title',
        titleAr: game.nameAr,
        nameEn: game.nameEn,
        currencyNameAr: game.currencyNameAr,
        deliveryTimeAr: game.deliveryTimeAr,
        idPlaceholderAr: game.idPlaceholderAr,
        zonePlaceholderAr: game.zonePlaceholderAr,
        requiresServerZone: game.requiresServerZone,
        imageData: imageValue,
        priceEgp: 0,
        featuredDeal: false,
        warrantyMonths: 0,
        active: game.isActive
      });
    } catch {
      setErrorMsg('تعذر تحديث صورة اللعبة — تحقق من الصلاحيات.');
    } finally {
      setBusyId(null);
    }
  };

  const saveAccessoryImage = async (product: AdminAccessoryItem, imageValue: string | null) => {
    setBusyId(product.id);
    setErrorMsg(null);
    try {
      await onSaveSlot(product.id, {
        id: product.id,
        itemKind: 'accessory',
        titleAr: product.titleAr,
        subtitleAr: product.subtitleAr,
        descriptionAr: product.descriptionAr,
        categoryKey: product.categoryKey,
        priceEgp: product.priceEgp,
        originalPriceEgp: product.originalPriceEgp ?? null,
        badgeAr: product.badgeAr ?? null,
        imageData: imageValue,
        featuredDeal: product.featuredDeal,
        warrantyMonths: product.warrantyMonths,
        requiresServerZone: false,
        active: product.isActive
      });
    } catch {
      setErrorMsg('تعذر تحديث صورة المنتج — تحقق من الصلاحيات.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      {errorMsg && (
        <div className="rounded-2xl bg-rose-500/15 border border-rose-500/35 px-4 py-3 text-xs font-bold text-rose-400">
          {errorMsg}
        </div>
      )}

      {/* 1. Storefront Banners, Logo & Banner Texts */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-[var(--primary)]" />
          <h3 className="text-sm font-extrabold">صور ونصوص واجهة المتجر والشعار (4)</h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {BANNER_SLOT_CONFIGS.map((slot) => {
            const custom = uiSlots[slot.id];
            const preview = custom?.imageData || slot.defaultImg || STORE_ASSET_IMAGES.heroBanner;
            const editingUrl = urlTargetId === slot.id;
            const vals = getDraftValues(slot);
            const hasLocalEdits = Boolean(textDrafts[slot.id]);

            return (
              <div
                key={slot.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold">{slot.label}</span>
                  <div className="flex items-center gap-2">
                    {custom && (
                      <span className="text-[10px] font-bold text-cyan-400">معدّل</span>
                    )}
                    {custom && (
                      <button
                        type="button"
                        disabled={busyId === `reset_${slot.id}`}
                        onClick={() => void handleResetUiSlot(slot.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[11px] font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        استعادة الافتراضي
                      </button>
                    )}
                  </div>
                </div>

                <img src={preview} alt={slot.label} className="w-full h-32 object-cover rounded-xl" />

                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] text-slate-950 py-2.5 px-3 text-xs font-extrabold cursor-pointer">
                    {busyId === slot.id ? 'جاري الحفظ...' : 'تغيير الصورة من الجهاز'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const encoded = await encodePickedImageFileToDataUri(f);
                        if (encoded) {
                          await saveBannerImageOnly(slot, encoded);
                        } else {
                          setErrorMsg('تعذر ضغط الصورة المختارة.');
                        }
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setUrlTargetId(editingUrl ? null : slot.id);
                      setUrlDraft(custom?.imageData?.startsWith('http') ? custom.imageData : '');
                    }}
                    className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                    title="رابط صورة"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                </div>

                {editingUrl && (
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      placeholder="https://example.com/banner.jpg"
                      className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={!urlDraft.trim()}
                      onClick={async () => {
                        await saveBannerImageOnly(slot, urlDraft.trim());
                        setUrlTargetId(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      حفظ
                    </button>
                  </div>
                )}

                {/* Inline Editable Texts for Banner/Logo */}
                <div className="pt-2 border-t border-[var(--border-color)] space-y-2">
                  {slot.badgeLabel && (
                    <div>
                      <label className="text-[11px] font-bold text-[var(--text-muted)]">
                        {slot.badgeLabel}
                      </label>
                      <input
                        type="text"
                        value={vals.badgeAr}
                        onChange={(e) => setDraftField(slot, 'badgeAr', e.target.value)}
                        className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-muted)]">
                      {slot.titleLabel}
                    </label>
                    <input
                      type="text"
                      value={vals.titleAr}
                      onChange={(e) => setDraftField(slot, 'titleAr', e.target.value)}
                      className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-muted)]">
                      {slot.subtitleLabel}
                    </label>
                    <input
                      type="text"
                      value={vals.subtitleAr}
                      onChange={(e) => setDraftField(slot, 'subtitleAr', e.target.value)}
                      className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busyId === `text_${slot.id}`}
                    onClick={() => void saveSlotTextsOnly(slot)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold cursor-pointer transition ${
                      hasLocalEdits
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-main)] hover:border-[var(--primary)]'
                    }`}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {busyId === `text_${slot.id}` ? 'جاري حفظ النصوص...' : 'حفظ نصوص البانر'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Storefront Section Titles & UI Texts */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Type className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-extrabold">تعديل نصوص وعناوين أقسام المتجر ({TEXT_SECTION_CONFIGS.length})</h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {TEXT_SECTION_CONFIGS.map((cfg) => {
            const custom = uiSlots[cfg.id];
            const vals = getDraftValues(cfg);
            const hasLocalEdits = Boolean(textDrafts[cfg.id]);

            return (
              <div
                key={cfg.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold">{cfg.label}</span>
                  {custom && (
                    <button
                      type="button"
                      disabled={busyId === `reset_${cfg.id}`}
                      onClick={() => void handleResetUiSlot(cfg.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[11px] font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      افتراضي
                    </button>
                  )}
                </div>

                {cfg.badgeLabel && (
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-muted)]">
                      {cfg.badgeLabel}
                    </label>
                    <input
                      type="text"
                      value={vals.badgeAr}
                      onChange={(e) => setDraftField(cfg, 'badgeAr', e.target.value)}
                      className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold text-[var(--text-muted)]">
                    {cfg.titleLabel}
                  </label>
                  <input
                    type="text"
                    value={vals.titleAr}
                    onChange={(e) => setDraftField(cfg, 'titleAr', e.target.value)}
                    className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[var(--text-muted)]">
                    {cfg.subtitleLabel}
                  </label>
                  <textarea
                    rows={cfg.id === StoreUiSlots.WARRANTY_SECTION_TEXT ? 2 : 1}
                    value={vals.subtitleAr}
                    onChange={(e) => setDraftField(cfg, 'subtitleAr', e.target.value)}
                    className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={busyId === `text_${cfg.id}`}
                  onClick={() => void saveSlotTextsOnly(cfg)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold cursor-pointer transition ${
                    hasLocalEdits
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-main)] hover:border-[var(--primary)]'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  {busyId === `text_${cfg.id}` ? 'جاري الحفظ...' : 'حفظ النصوص'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Game Cover Images */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-extrabold">صور الألعاب ({allGames.length})</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allGames.map((game) => {
            const hasCustomImg = Boolean(game.imageData && game.imageData.trim());
            const editingUrl = urlTargetId === game.id;
            return (
              <div
                key={game.id}
                className={`rounded-2xl bg-[var(--bg-card)] border p-4 space-y-3 ${
                  game.isActive ? 'border-[var(--border-color)]' : 'border-rose-500/35 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{game.nameAr}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {game.nameEn}
                      {hasCustomImg ? ' · صورة مخصّصة' : ' · افتراضي'}
                      {!game.isActive ? ' · مخفية' : ''}
                    </p>
                  </div>
                </div>

                <StoreCatalogImage
                  imageData={game.imageData}
                  imageUrl={game.imageUrl}
                  categoryKey={StoreCategory.GAME_TOPUP}
                  accentColor={game.accentColor}
                  alt={game.nameAr}
                  className="w-full h-28 rounded-xl"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 text-slate-950 py-2.5 px-3 text-xs font-extrabold cursor-pointer">
                    {busyId === game.id ? 'جاري الحفظ...' : 'تغيير صورة اللعبة'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const encoded = await encodePickedImageFileToDataUri(f);
                        if (encoded) {
                          await saveGameImage(game, encoded);
                        } else {
                          setErrorMsg('تعذر ضغط صورة اللعبة المختارة.');
                        }
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setUrlTargetId(editingUrl ? null : game.id);
                      setUrlDraft(game.imageData?.startsWith('http') ? game.imageData : '');
                    }}
                    className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-amber-400 cursor-pointer"
                    title="رابط صورة"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>

                  {hasCustomImg && (
                    <button
                      type="button"
                      onClick={() => void saveGameImage(game, null)}
                      className="inline-flex items-center gap-1 px-2.5 py-2.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold cursor-pointer"
                      title="استعادة الصورة الافتراضية"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {editingUrl && (
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      placeholder="https://example.com/game.jpg"
                      className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={!urlDraft.trim()}
                      onClick={async () => {
                        await saveGameImage(game, urlDraft.trim());
                        setUrlTargetId(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      حفظ
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Product Quick Images */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-extrabold">
              صور المنتجات والإكسسوارات ({filteredAccessories.length})
            </h3>
          </div>
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="بحث في المنتجات..."
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-8 pl-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredAccessories.map((product) => {
            const hasImg = Boolean(product.imageData && product.imageData.trim());
            const editingUrl = urlTargetId === product.id;
            return (
              <div
                key={product.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <StoreCatalogImage
                    imageData={product.imageData}
                    imageUrl={product.imageUrl}
                    categoryKey={product.categoryKey}
                    accentColor={product.accentColor}
                    alt={product.titleAr}
                    className="w-16 h-16 rounded-xl shrink-0"
                    iconSizeClass="w-6 h-6"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-xs font-extrabold truncate">{product.titleAr}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--primary)] text-slate-950 text-[11px] font-extrabold cursor-pointer">
                        {busyId === product.id ? 'حفظ...' : 'تغيير الصورة'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const encoded = await encodePickedImageFileToDataUri(f);
                            if (encoded) {
                              await saveAccessoryImage(product, encoded);
                            } else {
                              setErrorMsg('تعذر ضغط صورة المنتج المختارة.');
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setUrlTargetId(editingUrl ? null : product.id);
                          setUrlDraft(
                            product.imageData?.startsWith('http') ? product.imageData : ''
                          );
                        }}
                        className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                        title="رابط صورة"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                      </button>
                      {hasImg && (
                        <button
                          type="button"
                          onClick={() => void saveAccessoryImage(product, null)}
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 cursor-pointer"
                          title="إزالة الصورة"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {editingUrl && (
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      placeholder="https://example.com/product.jpg"
                      className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={!urlDraft.trim()}
                      onClick={async () => {
                        await saveAccessoryImage(product, urlDraft.trim());
                        setUrlTargetId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      حفظ
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export const DeveloperSettingsTab: React.FC<{
  settings: LiveStoreSettings;
  currentUsername: string;
  onSaveSettings: (next: LiveStoreSettings) => Promise<void>;
  onChangeAuth: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onLockStudio: () => void;
}> = ({ settings, currentUsername, onSaveSettings, onChangeAuth, onLockStudio }) => {
  const [shippingFee, setShippingFee] = useState(String(settings.shippingFeeEgp));
  const [freeThreshold, setFreeThreshold] = useState(String(settings.freeShippingThresholdEgp));
  const [vodafone, setVodafone] = useState(settings.vodafoneCashNumber);
  const [instapay, setInstapay] = useState(settings.instapayNumber);
  const [notice, setNotice] = useState(settings.storeNoticeBanner ?? '');
  const [customCategories, setCustomCategories] = useState<Record<string, string>>(
    settings.customCategories
  );
  const [categoryLabels, setCategoryLabels] = useState<Record<string, string>>(
    settings.categoryLabels
  );
  const [newCatName, setNewCatName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Sync form state whenever live settings update from Firestore
  useEffect(() => {
    setShippingFee(String(settings.shippingFeeEgp));
    setFreeThreshold(String(settings.freeShippingThresholdEgp));
    setVodafone(settings.vodafoneCashNumber);
    setInstapay(settings.instapayNumber);
    setNotice(settings.storeNoticeBanner ?? '');
    setCustomCategories(settings.customCategories);
    setCategoryLabels(settings.categoryLabels);
  }, [settings]);

  const filterEntries = allStoreFilterEntries({
    ...settings,
    customCategories,
    categoryLabels
  });

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const cleanedLabels: Record<string, string> = {};
      Object.entries(categoryLabels).forEach(([k, v]) => {
        const clean = v.trim();
        if (clean) cleanedLabels[k] = clean;
      });
      await onSaveSettings({
        shippingFeeEgp: Math.max(0, Number(StoreConfig.normalizeDigits(shippingFee)) || 0),
        freeShippingThresholdEgp: Math.max(
          0,
          Number(StoreConfig.normalizeDigits(freeThreshold)) || 0
        ),
        vodafoneCashNumber: vodafone.trim() || StoreConfig.VODAFONE_CASH_NUMBER,
        instapayNumber: instapay.trim() || StoreConfig.INSTAPAY_NUMBER,
        storeNoticeBanner: notice.trim() || null,
        customCategories,
        categoryLabels: cleanedLabels
      });
    } catch {
      setSaveError('تعذر حفظ الإعدادات — تحقق من صلاحيات Firestore أو الاتصال.');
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
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">حد الشحن المجاني (ج.م)</label>
            <input
              type="number"
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-sm tabular-nums"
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
          <label className="text-[11px] font-bold text-[var(--text-muted)]">شريط تنبيه أعلى المتجر (اختياري)</label>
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
            const isCustom = key in customCategories;
            const hasOverrideLabel = Boolean(categoryLabels[key]?.trim()) && key in STORE_CATEGORY_LABELS;
            return (
              <div key={key} className="flex items-center gap-2">
                <input
                  type="text"
                  value={categoryLabels[key] ?? label}
                  onChange={(e) =>
                    setCategoryLabels((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                />
                {hasOverrideLabel && (
                  <button
                    type="button"
                    onClick={() =>
                      setCategoryLabels((prev) => {
                        const copy = { ...prev };
                        delete copy[key];
                        return copy;
                      })
                    }
                    title="استعادة الاسم الافتراضي"
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                {isCustom && (
                  <button
                    type="button"
                    onClick={() =>
                      setCustomCategories((prev) => {
                        const copy = { ...prev };
                        delete copy[key];
                        return copy;
                      })
                    }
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

      {saveError && (
        <p className="text-xs font-bold text-rose-400 bg-rose-500/10 rounded-xl px-3 py-2">
          {saveError}
        </p>
      )}

      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSave()}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3.5 text-sm cursor-pointer disabled:opacity-60"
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
