import React, { useEffect, useState } from 'react';
import { ImagePlus, Lock, Send, Trash2, X } from 'lucide-react';
import { StoreConfig } from '../../config/storeConfig';
import {
  AnnouncementKind,
  ANNOUNCEMENT_KIND_LABELS,
  GameTopUpTitle,
  isCredentialTopUpGame,
  LiveStoreSettings,
  PromoCodeV2,
  RemoteCatalogItem,
  RewardItem,
  RewardType,
  StoreAnnouncement,
  StoreCategory,
  StorePromoCode,
  UserProfile,
  allAccessoryCategoryEntries,
  allStoreFilterEntries,
  parseProductSpecsText
} from '../../types/store';
import { encodePickedImageFileToDataUri } from '../../utils/imageUtils';

export function formatDevErrorAr(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (/permission[-_ ]denied|missing or insufficient permissions/i.test(msg)) {
    return 'تم رفض العملية من قواعد الأمان — تأكد من تسجيل الدخول بحساب الإدارة وصحة البيانات.';
  }
  if (/network|unavailable|offline/i.test(msg)) {
    return 'تعذر الاتصال بالسيرفر، تحقق من الإنترنت وحاول مرة أخرى.';
  }
  if (msg.trim() && msg.length < 140 && !msg.startsWith('{')) {
    return msg;
  }
  return 'حدث خطأ أثناء تنفيذ العملية، تأكد من البيانات وحاول مرة أخرى.';
}

function isValidImageInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return /^(https?:\/\/|\/|data:image\/)/i.test(trimmed);
}

function cleanPromoInput(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
}

export interface CatalogEditDraft {
  id: string | null;
  itemKind: 'accessory' | 'topup_package';
  titleAr: string;
  subtitleAr: string;
  descriptionAr: string;
  specsText: string;
  categoryKey: string;
  gameId: string;
  amountText: string;
  priceText: string;
  originalPriceText: string;
  badgeAr: string;
  imageData: string;
  featuredDeal: boolean;
  warrantyMonths: number;
  active: boolean;
}

export interface GameEditDraft {
  id: string | null;
  nameAr: string;
  nameEn: string;
  currencyNameAr: string;
  deliveryTimeAr: string;
  idPlaceholderAr: string;
  zonePlaceholderAr: string;
  requiresServerZone: boolean;
  imageData: string;
  active: boolean;
}

export const CatalogItemEditorModal: React.FC<{
  draft: CatalogEditDraft | null;
  games: GameTopUpTitle[];
  storeSettings: LiveStoreSettings;
  onClose: () => void;
  onSave: (itemId: string, item: RemoteCatalogItem) => Promise<void>;
}> = ({ draft, games, storeSettings, onClose, onSave }) => {
  const isAccessory = draft?.itemKind === 'accessory';
  const [titleAr, setTitleAr] = useState(draft?.titleAr ?? '');
  const [subtitleAr, setSubtitleAr] = useState(draft?.subtitleAr ?? '');
  const [descriptionAr, setDescriptionAr] = useState(draft?.descriptionAr ?? '');
  const [specsText, setSpecsText] = useState(draft?.specsText ?? '');
  const [categoryKey, setCategoryKey] = useState(draft?.categoryKey ?? StoreCategory.CHARGERS);
  const [gameId, setGameId] = useState(draft?.gameId ?? 'pubg');
  const [amountText, setAmountText] = useState(draft?.amountText ?? '');
  const [priceText, setPriceText] = useState(draft?.priceText ?? '');
  const [originalPriceText, setOriginalPriceText] = useState(draft?.originalPriceText ?? '');
  const [badgeAr, setBadgeAr] = useState(draft?.badgeAr ?? '');
  const [imageData, setImageData] = useState(draft?.imageData ?? '');
  const [featuredDeal, setFeaturedDeal] = useState(draft?.featuredDeal ?? false);
  const [hasWarranty, setHasWarranty] = useState(
    (draft?.warrantyMonths ?? 0) > 0 || draft?.categoryKey === StoreCategory.WARRANTY
  );
  const [active, setActive] = useState(draft?.active ?? true);
  const [processingImg, setProcessingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!draft) return;
    setTitleAr(draft.titleAr ?? '');
    setSubtitleAr(draft.subtitleAr ?? '');
    setDescriptionAr(draft.descriptionAr ?? '');
    setSpecsText(draft.specsText ?? '');
    setCategoryKey(draft.categoryKey ?? StoreCategory.CHARGERS);
    setGameId(draft.gameId ?? 'pubg');
    setAmountText(draft.amountText ?? '');
    setPriceText(draft.priceText ?? '');
    setOriginalPriceText(draft.originalPriceText ?? '');
    setBadgeAr(draft.badgeAr ?? '');
    setImageData(draft.imageData ?? '');
    setFeaturedDeal(draft.featuredDeal ?? false);
    setHasWarranty((draft.warrantyMonths ?? 0) > 0 || draft.categoryKey === StoreCategory.WARRANTY);
    setActive(draft.active ?? true);
    setErrorMsg(null);
  }, [draft]);

  if (!draft) return null;
  const editableCats = allAccessoryCategoryEntries(storeSettings);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessingImg(true);
    const encoded = await encodePickedImageFileToDataUri(file);
    setProcessingImg(false);
    if (encoded) {
      setImageData(encoded);
      setErrorMsg(null);
    } else {
      setErrorMsg('تعذر ضغط الصورة أو حجمها كبير جداً');
    }
  };

  const handleSave = async () => {
    const cleanTitle = titleAr.trim();
    const parsedPrice = Number(StoreConfig.normalizeDigits(priceText));
    const parsedOrig = Number(StoreConfig.normalizeDigits(originalPriceText));
    if (cleanTitle.length < 2) {
      setErrorMsg('أدخل اسماً صحيحاً (حرفان على الأقل)');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 500000) {
      setErrorMsg('أدخل سعراً صحيحاً بين 1 و 500000 ج.م');
      return;
    }
    if (!isValidImageInput(imageData)) {
      setErrorMsg('رابط الصورة غير صالح (يجب أن يبدأ بـ https:// أو يكون صورة مرفوعة)');
      return;
    }
    const normalizedSpecs = isAccessory
      ? parseProductSpecsText(specsText).join('\n').slice(0, 600)
      : '';
    const targetId = draft.id ?? `custom_${Date.now()}`;
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSave(targetId, {
        id: targetId,
        itemKind: draft.itemKind,
        titleAr: cleanTitle,
        subtitleAr: subtitleAr.trim() || null,
        descriptionAr: descriptionAr.trim() || null,
        ...(isAccessory ? { specsText: normalizedSpecs || null } : {}),
        categoryKey: isAccessory ? categoryKey : null,
        gameId: !isAccessory ? gameId : null,
        amountText: !isAccessory ? amountText.trim() || cleanTitle : null,
        priceEgp: Math.round(parsedPrice),
        originalPriceEgp:
          Number.isFinite(parsedOrig) && parsedOrig > parsedPrice ? Math.round(parsedOrig) : null,
        badgeAr: badgeAr.trim() || null,
        imageData: imageData.trim() || null,
        featuredDeal,
        warrantyMonths: isAccessory && (hasWarranty || categoryKey === StoreCategory.WARRANTY) ? 12 : 0,
        requiresServerZone: false,
        active
      });
      onClose();
    } catch (err) {
      setErrorMsg(formatDevErrorAr(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6 space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">
            {draft.id ? 'تعديل' : 'إضافة'} {isAccessory ? 'منتج إكسسوار' : 'باقة شحن لعبة'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {imageData && (
          <img src={imageData} alt={titleAr} className="w-full h-32 object-cover rounded-2xl" />
        )}
        <div className="flex items-center gap-2">
          <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] py-2.5 text-xs font-bold cursor-pointer hover:border-[var(--primary)]">
            <ImagePlus className="w-4 h-4" />
            {processingImg ? 'جاري التحميل...' : 'اختيار صورة من الجهاز'}
            <input type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
          </label>
          {imageData && (
            <button
              type="button"
              onClick={() => setImageData('')}
              className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
        {!imageData.startsWith('data:image') && (
          <input
            type="url"
            dir="ltr"
            value={imageData}
            onChange={(e) => setImageData(e.target.value)}
            placeholder="أو رابط الصورة (https://...)"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-xs text-left"
          />
        )}

        {isAccessory ? (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--text-muted)]">الصنف:</label>
            <div className="flex flex-wrap gap-1.5">
              {editableCats.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setCategoryKey(key);
                    if (key === StoreCategory.WARRANTY) setHasWarranty(true);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    categoryKey === key
                      ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--text-muted)]">اللعبة:</label>
            <div className="flex flex-wrap gap-1.5">
              {games.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGameId(g.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    gameId === g.id
                      ? 'bg-amber-500 text-slate-950 border-transparent'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
                  }`}
                >
                  {g.nameAr}
                </button>
              ))}
            </div>
          </div>
        )}

        <input
          type="text"
          value={titleAr}
          onChange={(e) => setTitleAr(e.target.value)}
          placeholder={isAccessory ? 'اسم المنتج' : 'عنوان الباقة (مثال: 660 UC)'}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        {isAccessory ? (
          <>
            <input
              type="text"
              value={subtitleAr}
              onChange={(e) => setSubtitleAr(e.target.value)}
              placeholder="وصف مختصر"
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />
            <textarea
              value={descriptionAr}
              onChange={(e) => setDescriptionAr(e.target.value)}
              placeholder="تفاصيل المنتج"
              rows={2}
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-muted)]">
                <span>أبرز المواصفات (كل سطر ميزة)</span>
                <span>{parseProductSpecsText(specsText).length} ميزة</span>
              </div>
              <textarea
                value={specsText}
                onChange={(e) => setSpecsText(e.target.value)}
                maxLength={600}
                placeholder={'مثال:\nقدرة شحن سريع 65W\nمنفذين Type-C + USB-A\nحماية من زيادة التيار'}
                rows={3}
                className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </>
        ) : (
          <input
            type="text"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            placeholder="تفاصيل الشدات / الجواهر"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
          />
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            placeholder="السعر (ج.م)"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
          />
          {isAccessory && (
            <input
              type="number"
              value={originalPriceText}
              onChange={(e) => setOriginalPriceText(e.target.value)}
              placeholder="قبل الخصم (اختياري)"
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />
          )}
        </div>

        <input
          type="text"
          value={badgeAr}
          onChange={(e) => setBadgeAr(e.target.value)}
          placeholder={isAccessory ? 'شارة العرض (مثال: الأكثر مبيعاً)' : 'بونص أو شارة (مثال: +60 بونص)'}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        <div className="space-y-2 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={featuredDeal}
              onChange={(e) => setFeaturedDeal(e.target.checked)}
              className="w-4 h-4 accent-cyan-400"
            />
            <span>{isAccessory ? 'عرض مميز' : 'الأكثر طلباً'}</span>
          </label>
          {isAccessory && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasWarranty}
                onChange={(e) => setHasWarranty(e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
              <span>يشمل ضمان استبدال سنة</span>
            </label>
          )}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 accent-cyan-400"
            />
            <span>متاح للعرض في المتجر</span>
          </label>
        </div>

        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}

        <button
          type="button"
          disabled={saving || processingImg}
          onClick={() => void handleSave()}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ'}
        </button>
      </div>
    </div>
  );
};

export const GameTitleEditorModal: React.FC<{
  draft: GameEditDraft | null;
  onClose: () => void;
  onSave: (gameId: string, item: RemoteCatalogItem) => Promise<void>;
}> = ({ draft, onClose, onSave }) => {
  const [nameAr, setNameAr] = useState(draft?.nameAr ?? '');
  const [nameEn, setNameEn] = useState(draft?.nameEn ?? '');
  const [currencyNameAr, setCurrencyNameAr] = useState(draft?.currencyNameAr ?? '');
  const [deliveryTimeAr, setDeliveryTimeAr] = useState(draft?.deliveryTimeAr ?? 'شحن فوري عبر ID');
  const [idPlaceholderAr, setIdPlaceholderAr] = useState(
    draft?.idPlaceholderAr ?? 'أدخل معرّف اللاعب (Player ID)'
  );
  const [zonePlaceholderAr, setZonePlaceholderAr] = useState(
    draft?.zonePlaceholderAr ?? 'معرف السيرفر (Zone ID)'
  );
  const [requiresServerZone, setRequiresServerZone] = useState(draft?.requiresServerZone ?? false);
  const [imageData, setImageData] = useState(draft?.imageData ?? '');
  const [active, setActive] = useState(draft?.active ?? true);
  const [processingImg, setProcessingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!draft) return null;
  const isCredGame = isCredentialTopUpGame(draft.id);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessingImg(true);
    const encoded = await encodePickedImageFileToDataUri(file);
    setProcessingImg(false);
    if (encoded) {
      setImageData(encoded);
      setErrorMsg(null);
    } else {
      setErrorMsg('تعذر ضغط الصورة أو حجمها كبير جداً');
    }
  };

  const handleSave = async () => {
    if (nameAr.trim().length < 2) {
      setErrorMsg('أدخل اسم اللعبة بالعربي');
      return;
    }
    if (!isValidImageInput(imageData)) {
      setErrorMsg('رابط الصورة غير صالح');
      return;
    }
    const targetId = draft.id ?? `game_${Date.now()}`;
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSave(targetId, {
        id: targetId,
        itemKind: 'game_title',
        titleAr: nameAr.trim(),
        nameEn: nameEn.trim() || nameAr.trim(),
        currencyNameAr: currencyNameAr.trim() || 'شحن مباشر',
        deliveryTimeAr: deliveryTimeAr.trim() || 'شحن فوري عبر ID',
        idPlaceholderAr: idPlaceholderAr.trim() || 'أدخل معرّف اللاعب (Player ID)',
        zonePlaceholderAr: zonePlaceholderAr.trim() || 'معرف السيرفر (Zone ID)',
        requiresServerZone: isCredGame ? true : requiresServerZone,
        imageData: imageData.trim() || null,
        priceEgp: 0,
        featuredDeal: false,
        warrantyMonths: 0,
        active
      });
      onClose();
    } catch (err) {
      setErrorMsg(formatDevErrorAr(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">
            {draft.id ? 'تعديل بيانات اللعبة وصورتها' : 'إضافة لعبة شحن جديدة'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {imageData && (
          <img src={imageData} alt={nameAr} className="w-full h-32 object-cover rounded-2xl" />
        )}

        <div className="flex items-center gap-2">
          <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] py-2.5 text-xs font-bold cursor-pointer">
            <ImagePlus className="w-4 h-4" />
            {processingImg ? 'جاري التحميل...' : 'اختيار صورة'}
            <input type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
          </label>
          {imageData && (
            <button
              type="button"
              onClick={() => setImageData('')}
              className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
        {!imageData.startsWith('data:image') && (
          <input
            type="url"
            dir="ltr"
            value={imageData}
            onChange={(e) => setImageData(e.target.value)}
            placeholder="أو رابط صورة اللعبة (https://...)"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-xs text-left"
          />
        )}

        <input
          type="text"
          value={nameAr}
          onChange={(e) => setNameAr(e.target.value)}
          placeholder="اسم اللعبة بالعربي"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <input
          type="text"
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          placeholder="الاسم بالإنجليزية (اختياري)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <input
          type="text"
          value={currencyNameAr}
          onChange={(e) => setCurrencyNameAr(e.target.value)}
          placeholder="عملة الشحن (مثال: شدات UC)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <input
          type="text"
          value={deliveryTimeAr}
          onChange={(e) => setDeliveryTimeAr(e.target.value)}
          placeholder="سرعة التسليم"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <input
          type="text"
          value={idPlaceholderAr}
          onChange={(e) => setIdPlaceholderAr(e.target.value)}
          placeholder="وصف خانة Player ID"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={isCredGame ? true : requiresServerZone}
            disabled={isCredGame}
            onChange={(e) => setRequiresServerZone(e.target.checked)}
            className="w-4 h-4 accent-cyan-400"
          />
          <span>
            {isCredGame
              ? 'مطلوب اليوزر وكلمة المرور دائماً لحساب Roblox'
              : 'اللعبة تتطلب رقم السيرفر (Zone ID)'}
          </span>
        </label>
        {(isCredGame || requiresServerZone) && (
          <input
            type="text"
            value={zonePlaceholderAr}
            onChange={(e) => setZonePlaceholderAr(e.target.value)}
            placeholder={isCredGame ? 'وصف خانة كلمة المرور' : 'وصف خانة السيرفر'}
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
          />
        )}
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 accent-cyan-400"
          />
          <span>متاحة للعرض في المتجر</span>
        </label>
        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}
        <button
          type="button"
          disabled={saving || processingImg}
          onClick={() => void handleSave()}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm cursor-pointer"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ اللعبة'}
        </button>
      </div>
    </div>
  );
};

export const FlashOfferEditorModal: React.FC<{
  open: boolean;
  existing: RemoteCatalogItem | null;
  onClose: () => void;
  onSave: (offerId: string, item: RemoteCatalogItem) => Promise<void>;
}> = ({ open, existing, onClose, onSave }) => {
  const [title, setTitle] = useState(existing?.titleAr ?? '');
  const [subtitle, setSubtitle] = useState(existing?.subtitleAr ?? '');
  const [description, setDescription] = useState(existing?.descriptionAr ?? '');
  const [priceText, setPriceText] = useState(
    existing?.priceEgp ? String(Math.round(existing.priceEgp)) : ''
  );
  const [origText, setOrigText] = useState(
    existing?.originalPriceEgp ? String(Math.round(existing.originalPriceEgp)) : ''
  );
  const [badge, setBadge] = useState(existing?.badgeAr ?? 'عرض خاص');
  const [imageData, setImageData] = useState(existing?.imageData ?? '');
  const [active, setActive] = useState(existing?.active ?? true);
  const [processingImg, setProcessingImg] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessingImg(true);
    const encoded = await encodePickedImageFileToDataUri(file);
    setProcessingImg(false);
    if (encoded) {
      setImageData(encoded);
      setErrorMsg(null);
    } else {
      setErrorMsg('تعذر ضغط الصورة أو حجمها كبير جداً');
    }
  };

  const handleSave = async () => {
    const parsedPrice = Number(StoreConfig.normalizeDigits(priceText));
    if (title.trim().length < 2) {
      setErrorMsg('أدخل عنوان العرض');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 500000) {
      setErrorMsg('أدخل سعر العرض بشكل صحيح');
      return;
    }
    if (!isValidImageInput(imageData)) {
      setErrorMsg('رابط الصورة غير صالح');
      return;
    }
    const parsedOrig = Number(StoreConfig.normalizeDigits(origText));
    const itemId = existing?.id ?? `offer_${Date.now()}`;
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSave(itemId, {
        id: itemId,
        itemKind: 'flash_offer',
        titleAr: title.trim(),
        subtitleAr: subtitle.trim() || null,
        descriptionAr: description.trim() || null,
        priceEgp: Math.round(parsedPrice),
        originalPriceEgp:
          Number.isFinite(parsedOrig) && parsedOrig > parsedPrice ? Math.round(parsedOrig) : null,
        badgeAr: badge.trim() || null,
        imageData: imageData.trim() || null,
        featuredDeal: true,
        warrantyMonths: 0,
        requiresServerZone: false,
        active
      });
      onClose();
    } catch (err) {
      setErrorMsg(formatDevErrorAr(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">{existing ? 'تعديل العرض' : 'إضافة عرض / خصم جديد'}</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-[var(--bg-card)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        {imageData && <img src={imageData} alt={title} className="w-full h-28 object-cover rounded-xl" />}
        <div className="flex items-center gap-2">
          <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] py-2 text-xs font-bold cursor-pointer">
            <ImagePlus className="w-4 h-4" />
            {processingImg ? 'جاري التحميل...' : 'صورة العرض'}
            <input type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
          </label>
          {imageData && (
            <button type="button" onClick={() => setImageData('')} className="text-xs text-rose-400 px-2 cursor-pointer">
              إزالة
            </button>
          )}
        </div>
        {!imageData.startsWith('data:image') && (
          <input
            type="url"
            dir="ltr"
            value={imageData}
            onChange={(e) => setImageData(e.target.value)}
            placeholder="أو رابط صورة العرض (https://...)"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-xs text-left"
          />
        )}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="عنوان العرض"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <input
          type="text"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="تفاصيل مختصرة (مثال: وفر 200 ج.م)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="الوصف الكامل للعرض"
          rows={2}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            placeholder="سعر العرض"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
          />
          <input
            type="number"
            value={origText}
            onChange={(e) => setOrigText(e.target.value)}
            placeholder="السعر قبل الخصم"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
          />
        </div>
        <input
          type="text"
          value={badge}
          onChange={(e) => setBadge(e.target.value)}
          placeholder="الشارة (مثال: خصم 25%)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 accent-cyan-400"
          />
          <span>تفعيل العرض في المتجر</span>
        </label>
        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}
        <button
          type="button"
          disabled={saving || processingImg}
          onClick={() => void handleSave()}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ العرض'}
        </button>
      </div>
    </div>
  );
};

export const PromoCodeEditorModal: React.FC<{
  open: boolean;
  existing: StorePromoCode | null;
  onClose: () => void;
  onSave: (promoId: string, promo: StorePromoCode) => Promise<void>;
}> = ({ open, existing, onClose, onSave }) => {
  const [code, setCode] = useState(existing?.code ?? '');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>(
    existing?.discountType ?? 'percent'
  );
  const [discountVal, setDiscountVal] = useState(
    existing?.discountValue ? String(Math.round(existing.discountValue)) : ''
  );
  const [minOrder, setMinOrder] = useState(
    existing ? String(Math.round(existing.minOrderEgp)) : '0'
  );
  const [maxDiscount, setMaxDiscount] = useState(
    existing ? String(Math.round(existing.maxDiscountEgp)) : '300'
  );
  const [description, setDescription] = useState(existing?.descriptionAr ?? '');
  const [active, setActive] = useState(existing?.active ?? true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSave = async () => {
    const cleanCode = cleanPromoInput(code);
    const parsedVal = Number(StoreConfig.normalizeDigits(discountVal));
    const parsedMin = Number(StoreConfig.normalizeDigits(minOrder));
    const parsedMax = Number(StoreConfig.normalizeDigits(maxDiscount));
    if (cleanCode.length < 2 || cleanCode.length > 24) {
      setErrorMsg('الكود يجب أن يتكون من ٢ إلى ٢٤ حرف/رقم إنجليزي فقط (مثل VIP20)');
      return;
    }
    if (!Number.isFinite(parsedVal) || parsedVal <= 0 || (discountType === 'percent' && parsedVal > 95)) {
      setErrorMsg('أدخل قيمة خصم صحيحة (النسبة حتى 95%)');
      return;
    }
    const promoId = existing?.id && /^[a-zA-Z0-9_-]{1,128}$/.test(existing.id) ? existing.id : cleanCode;
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSave(promoId, {
        id: promoId,
        code: cleanCode,
        discountType,
        discountValue: parsedVal,
        minOrderEgp: Number.isFinite(parsedMin) && parsedMin >= 0 ? Math.round(parsedMin) : 0,
        maxDiscountEgp: Number.isFinite(parsedMax) && parsedMax >= 0 ? Math.round(parsedMax) : 300,
        descriptionAr: description.trim(),
        active
      });
      onClose();
    } catch (err) {
      setErrorMsg(formatDevErrorAr(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">{existing ? 'تعديل البرومو كود' : 'إضافة برومو كود جديد'}</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-[var(--bg-card)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <input
          type="text"
          dir="ltr"
          value={code}
          onChange={(e) => setCode(cleanPromoInput(e.target.value))}
          placeholder="الكود بحروف إنجليزية وأرقام (مثال: VIP20)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm font-bold uppercase text-left"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDiscountType('percent')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              discountType === 'percent'
                ? 'bg-amber-500 text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)]'
            }`}
          >
            نسبة مئوية (%)
          </button>
          <button
            type="button"
            onClick={() => setDiscountType('fixed')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              discountType === 'fixed'
                ? 'bg-amber-500 text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)]'
            }`}
          >
            مبلغ ثابت (ج.م)
          </button>
        </div>
        <input
          type="number"
          value={discountVal}
          onChange={(e) => setDiscountVal(e.target.value)}
          placeholder={discountType === 'percent' ? 'النسبة % (1 - 95)' : 'مبلغ الخصم (ج.م)'}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            placeholder="أقل طلب (ج.م)"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
          />
          {discountType === 'percent' && (
            <input
              type="number"
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(e.target.value)}
              placeholder="أقصى خصم (ج.م)"
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />
          )}
        </div>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="وصف الكود للعميل"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 accent-cyan-400"
          />
          <span>تفعيل الكود حالياً</span>
        </label>
        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm cursor-pointer"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ الكود'}
        </button>
      </div>
    </div>
  );
};

export const AnnouncementEditorModal: React.FC<{
  open: boolean;
  existing: StoreAnnouncement | null;
  games: GameTopUpTitle[];
  storeSettings: LiveStoreSettings;
  onClose: () => void;
  onSave: (id: string, ann: StoreAnnouncement, isEdit: boolean) => Promise<void>;
}> = ({ open, existing, games, storeSettings, onClose, onSave }) => {
  const [title, setTitle] = useState(existing?.titleAr ?? '');
  const [body, setBody] = useState(existing?.bodyAr ?? '');
  const [kind, setKind] = useState(existing?.kind ?? AnnouncementKind.OFFER);
  const [promoCode, setPromoCode] = useState(existing?.promoCode ?? '');
  const [targetGameId, setTargetGameId] = useState(existing?.targetGameId ?? '');
  const [targetCategoryKey, setTargetCategoryKey] = useState(existing?.targetCategoryKey ?? '');
  const [imageData, setImageData] = useState(existing?.imageData ?? '');
  const [pinned, setPinned] = useState(existing?.pinned ?? true);
  const [active, setActive] = useState(existing?.active ?? true);
  const [processingImg, setProcessingImg] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const filterCategories = allStoreFilterEntries(storeSettings);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessingImg(true);
    const encoded = await encodePickedImageFileToDataUri(file);
    setProcessingImg(false);
    if (encoded) {
      setImageData(encoded);
      setErrorMsg(null);
    } else {
      setErrorMsg('تعذر ضغط الصورة أو حجمها كبير جداً');
    }
  };

  const handleSave = async () => {
    if (title.trim().length < 2 || body.trim().length < 2) {
      setErrorMsg('أدخل عنوان ومحتوى الرسالة (حرفان على الأقل)');
      return;
    }
    if (!isValidImageInput(imageData)) {
      setErrorMsg('رابط الصورة غير صالح');
      return;
    }
    const cleanPromo = cleanPromoInput(promoCode);
    const docId = existing?.id ?? `ann_${Date.now()}`;
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSave(
        docId,
        {
          id: docId,
          titleAr: title.trim(),
          bodyAr: body.trim(),
          kind,
          promoCode: cleanPromo.length >= 2 ? cleanPromo : null,
          targetGameId: targetGameId.trim() || null,
          targetCategoryKey: targetCategoryKey.trim() || null,
          imageData: imageData.trim() || null,
          pinned,
          active,
          createdAt: existing?.createdAt
        },
        Boolean(existing)
      );
      onClose();
    } catch (err) {
      setErrorMsg(formatDevErrorAr(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">{existing ? 'تعديل الرسالة' : 'إرسال إشعار للعملاء'}</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-[var(--bg-card)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {Object.values(AnnouncementKind).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                kind === k
                  ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)]'
              }`}
            >
              {ANNOUNCEMENT_KIND_LABELS[k]}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="عنوان الرسالة"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="محتوى الرسالة أو تفاصيل العرض"
          rows={3}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <input
          type="text"
          dir="ltr"
          value={promoCode}
          onChange={(e) => setPromoCode(cleanPromoInput(e.target.value))}
          placeholder="ربط برومو كود (اختياري — حروف وأرقام إنجليزية)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm text-left"
        />

        <select
          value={targetGameId}
          onChange={(e) => setTargetGameId(e.target.value)}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-xs"
        >
          <option value="">بدون توجيه للعبة</option>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              توجيه لصفحة اللعبة: {g.nameAr}
            </option>
          ))}
        </select>

        <select
          value={targetCategoryKey}
          onChange={(e) => setTargetCategoryKey(e.target.value)}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-xs"
        >
          <option value="">بدون توجيه لقسم منتجات</option>
          {filterCategories.map(([key, label]) => (
            <option key={key} value={key}>
              توجيه لقسم: {label}
            </option>
          ))}
        </select>

        {imageData && (
          <img src={imageData} alt={title} className="w-full h-28 object-cover rounded-xl" />
        )}

        <div className="flex items-center gap-2">
          <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] py-2 text-xs font-bold cursor-pointer">
            <ImagePlus className="w-4 h-4" />
            {processingImg ? 'جاري التحميل...' : imageData ? 'تغيير الصورة المرفقة' : 'إرفاق صورة'}
            <input type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
          </label>
          {imageData && (
            <button type="button" onClick={() => setImageData('')} className="text-xs text-rose-400 px-2 cursor-pointer">
              إزالة
            </button>
          )}
        </div>
        {!imageData.startsWith('data:image') && (
          <input
            type="url"
            dir="ltr"
            value={imageData}
            onChange={(e) => setImageData(e.target.value)}
            placeholder="أو رابط صورة الإشعار (https://...)"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-xs text-left"
          />
        )}

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="w-4 h-4 accent-cyan-400"
            />
            <span>تثبيت الإشعار أعلى صفحة المتجر</span>
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 accent-emerald-500"
            />
            <span>نشط ومفعّل للظهور للعملاء</span>
          </label>
        </div>

        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}
        <button
          type="button"
          disabled={saving || processingImg}
          onClick={() => void handleSave()}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'جاري الإرسال...' : existing ? 'حفظ التعديل' : 'إرسال للويب والتطبيق'}
        </button>
      </div>
    </div>
  );
};

export const ChangeDeveloperAuthModal: React.FC<{
  open: boolean;
  currentUsername: string;
  onClose: () => void;
  onSave: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
}> = ({ open, currentUsername, onClose, onSave }) => {
  const [username, setUsername] = useState(currentUsername);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setUsername(currentUsername);
      setPassword('');
      setConfirm('');
      setErrorMsg(null);
    }
  }, [open, currentUsername]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[var(--primary)]" />
            <h3 className="text-base font-extrabold">تحديث يوزر وباسورد المطور</h3>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-[var(--bg-card)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="اسم المستخدم الجديد"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="كلمة المرور الجديدة"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="تأكيد كلمة المرور"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />
        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (password !== confirm) {
              setErrorMsg('كلمتا المرور غير متطابقتين');
              return;
            }
            setBusy(true);
            const res = await onSave(username, password);
            setBusy(false);
            if (!res.ok) setErrorMsg(res.error ?? 'تعذر التحديث');
            else onClose();
          }}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm cursor-pointer"
        >
          {busy ? 'جاري الحفظ...' : 'حفظ'}
        </button>
      </div>
    </div>
  );
};

export const RewardEditorModal: React.FC<{
  open: boolean;
  existing: RewardItem | null;
  onClose: () => void;
  onSave: (rewardId: string, reward: RewardItem) => Promise<void>;
}> = ({ open, existing, onClose, onSave }) => {
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [requiredPoints, setRequiredPoints] = useState(
    existing?.requiredPoints ? String(existing.requiredPoints) : '100'
  );
  const [type, setType] = useState<RewardType>(existing?.type ?? 'free_item');
  const [discountPercent, setDiscountPercent] = useState(
    existing?.discountPercent ? String(existing.discountPercent) : '20'
  );
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(existing?.title ?? '');
    setDescription(existing?.description ?? '');
    setRequiredPoints(existing?.requiredPoints ? String(existing.requiredPoints) : '100');
    setType(existing?.type ?? 'free_item');
    setDiscountPercent(
      existing?.discountPercent && existing.discountPercent >= 5
        ? String(existing.discountPercent)
        : '20'
    );
    setIsActive(existing?.isActive ?? true);
    setErrorMsg(null);
  }, [open, existing]);

  if (!open) return null;

  const handleSave = async () => {
    const cleanTitle = title.trim();
    const pts = Number(StoreConfig.normalizeDigits(requiredPoints));
    const pct = Number(StoreConfig.normalizeDigits(discountPercent));
    if (cleanTitle.length < 2) {
      setErrorMsg('أدخل اسم المكافأة');
      return;
    }
    if (!Number.isFinite(pts) || pts < 1) {
      setErrorMsg('أدخل عدد نقاط صحيح أكبر من 0');
      return;
    }
    if (type === 'promo_code' && (!Number.isFinite(pct) || pct < 5 || pct > 50)) {
      setErrorMsg('نسبة خصم البرومو كود يجب أن تكون بين 5% و 50%');
      return;
    }
    const rewardId = existing?.id ?? `rew_${Date.now()}`;
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSave(rewardId, {
        id: rewardId,
        title: cleanTitle,
        description: description.trim(),
        requiredPoints: Math.round(pts),
        type,
        discountPercent: type === 'promo_code' ? Math.round(pct) : 0,
        isActive,
        createdAt: existing?.createdAt ?? null
      });
      onClose();
    } catch (err) {
      setErrorMsg(formatDevErrorAr(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">{existing ? 'تعديل المكافأة' : 'إضافة مكافأة نقاط جديدة'}</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-[var(--bg-card)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setType('free_item')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              type === 'free_item'
                ? 'bg-emerald-500 text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)]'
            }`}
          >
            منتج / خدمة مجانية
          </button>
          <button
            type="button"
            onClick={() => setType('promo_code')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              type === 'promo_code'
                ? 'bg-cyan-500 text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)]'
            }`}
          >
            برومو كود خصم (حتى 50%)
          </button>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="اسم المكافأة (مثال: اسكرينة هيدروجيل مجانية)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل المكافأة وشروط الاستلام"
          rows={2}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        <div className={type === 'promo_code' ? 'grid grid-cols-2 gap-2' : ''}>
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">النقاط المطلوبة</label>
            <input
              type="number"
              value={requiredPoints}
              onChange={(e) => setRequiredPoints(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-sm"
            />
          </div>
          {type === 'promo_code' && (
            <div>
              <label className="text-[11px] font-bold text-[var(--text-muted)]">نسبة الخصم (5% - 50%)</label>
              <input
                type="number"
                min={5}
                max={50}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                className="mt-1 w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 accent-cyan-400"
          />
          <span>تفعيل المكافأة للعملاء</span>
        </label>

        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm cursor-pointer"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ المكافأة'}
        </button>
      </div>
    </div>
  );
};

export const PromoCodeV2EditorModal: React.FC<{
  open: boolean;
  existing: PromoCodeV2 | null;
  onClose: () => void;
  onSave: (promo: PromoCodeV2) => Promise<void>;
}> = ({ open, existing, onClose, onSave }) => {
  const [code, setCode] = useState(existing?.code ?? '');
  const [discountPercent, setDiscountPercent] = useState(
    existing?.discountPercent ? String(existing.discountPercent) : '15'
  );
  const [maxUses, setMaxUses] = useState(existing ? String(existing.maxUses) : '100');
  const [assignedToUserId, setAssignedToUserId] = useState(existing?.assignedToUserId ?? '');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSave = async () => {
    const cleanCode = cleanPromoInput(code);
    const pct = Number(StoreConfig.normalizeDigits(discountPercent));
    const maxU = Number(StoreConfig.normalizeDigits(maxUses));
    if (cleanCode.length < 2 || cleanCode.length > 24) {
      setErrorMsg('الكود يجب أن يتكون من ٢ إلى ٢٤ حرف/رقم إنجليزي فقط (مثل 4R50)');
      return;
    }
    if (!Number.isFinite(pct) || pct < 1 || pct > 50) {
      setErrorMsg('نسبة الخصم يجب أن تكون بين 1% و 50%');
      return;
    }
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSave({
        id: existing?.id,
        code: cleanCode,
        discountPercent: Math.round(pct),
        maxUses: Number.isFinite(maxU) && maxU >= 0 ? Math.round(maxU) : 0,
        usedCount: existing?.usedCount ?? 0,
        isActive,
        assignedToUserId: assignedToUserId.trim() || null
      });
      onClose();
    } catch (err) {
      setErrorMsg(formatDevErrorAr(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">
            {existing ? 'تعديل برومو كود (5% - 50%)' : 'إضافة برومو كود (5% - 50%)'}
          </h3>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-[var(--bg-card)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          type="text"
          dir="ltr"
          value={code}
          disabled={Boolean(existing)}
          onChange={(e) => setCode(cleanPromoInput(e.target.value))}
          placeholder="الكود بحروف إنجليزية وأرقام (مثال: 4R50)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm font-bold uppercase text-left disabled:opacity-60"
        />

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">نسبة الخصم (1% - 50%)</label>
            <input
              type="number"
              min={1}
              max={50}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[var(--text-muted)]">أقصى عدد استخدام (0 = مفتوح)</label>
            <input
              type="number"
              min={0}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <input
          type="text"
          value={assignedToUserId}
          onChange={(e) => setAssignedToUserId(e.target.value)}
          placeholder="UID لمستخدم محدد (اختياري — اتركه فارغاً للعامة)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-xs"
        />

        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 accent-cyan-400"
          />
          <span>تفعيل الكود حالياً</span>
        </label>

        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ الكود'}
        </button>
      </div>
    </div>
  );
};

export const SendCustomerMessageModal: React.FC<{
  targetUser: UserProfile | null;
  onClose: () => void;
  onSend: (params: {
    customerUid: string;
    customerName: string;
    customerEmail: string;
    title: string;
    message: string;
    promoCode?: string;
  }) => Promise<void>;
}> = ({ targetUser, onClose, onSend }) => {
  const [title, setTitle] = useState('رسالة من إدارة 4R ONLINE');
  const [message, setMessage] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (targetUser) {
      setTitle('رسالة من إدارة 4R ONLINE');
      setMessage('');
      setPromoCode('');
      setErrorMsg(null);
    }
  }, [targetUser?.uid]);

  if (!targetUser) return null;

  const handleSend = async () => {
    if (title.trim().length < 2) {
      setErrorMsg('أدخل عنوان الرسالة');
      return;
    }
    if (message.trim().length < 2) {
      setErrorMsg('اكتب نص الرسالة المراد إرسالها للعميل');
      return;
    }
    setErrorMsg(null);
    setSending(true);
    try {
      await onSend({
        customerUid: targetUser.uid,
        customerName: targetUser.name,
        customerEmail: targetUser.email,
        title: title.trim(),
        message: message.trim(),
        promoCode: cleanPromoInput(promoCode) || undefined
      });
      onClose();
    } catch (err) {
      setErrorMsg(formatDevErrorAr(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-[var(--primary)]" />
            <h3 className="text-base font-extrabold">مراسلة العميل (الموقع والتطبيق)</h3>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-[var(--bg-card)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] p-2.5 text-xs space-y-0.5">
          <p className="font-extrabold">{targetUser.name || 'عميل 4R ONLINE'}</p>
          <p className="text-[11px] text-[var(--text-muted)]" dir="ltr">
            {targetUser.email}
          </p>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="عنوان الرسالة"
          maxLength={120}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="اكتب رسالتك هنا — ستصل للعميل في إشعارات التطبيق والموقع وتذاكر الدعم"
          rows={4}
          maxLength={1000}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        <input
          type="text"
          dir="ltr"
          value={promoCode}
          onChange={(e) => setPromoCode(cleanPromoInput(e.target.value))}
          placeholder="إرفاق برومو كود هدية (اختياري)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2 text-xs text-left"
        />

        {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}

        <button
          type="button"
          disabled={sending}
          onClick={() => void handleSend()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {sending ? 'جاري الإرسال...' : 'إرسال الرسالة الآن'}
        </button>
      </div>
    </div>
  );
};

