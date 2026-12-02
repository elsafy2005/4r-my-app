import { Timestamp } from 'firebase/firestore';
import { PromoRule, StoreConfig } from '../config/storeConfig';

export type FirestoreLikeTimestamp =
  | Timestamp
  | Date
  | number
  | string
  | { seconds?: number; nanoseconds?: number; _seconds?: number; _nanoseconds?: number }
  | null
  | undefined;

export function toTimestampMillis(ts: unknown): number {
  if (ts == null) return 0;
  if (typeof ts === 'number') {
    if (!Number.isFinite(ts) || ts <= 0) return 0;
    // Handle seconds vs milliseconds gracefully
    return ts < 1e12 ? ts * 1000 : ts;
  }
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (ts instanceof Date) {
    const ms = ts.getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof ts === 'object') {
    const obj = ts as {
      toMillis?: () => number;
      toDate?: () => Date;
      seconds?: unknown;
      nanoseconds?: unknown;
      _seconds?: unknown;
      _nanoseconds?: unknown;
    };
    if (typeof obj.toMillis === 'function') {
      try {
        const ms = obj.toMillis();
        return Number.isFinite(ms) ? ms : 0;
      } catch {
        return 0;
      }
    }
    if (typeof obj.toDate === 'function') {
      try {
        const ms = obj.toDate().getTime();
        return Number.isFinite(ms) ? ms : 0;
      } catch {
        return 0;
      }
    }
    const sec =
      typeof obj.seconds === 'number'
        ? obj.seconds
        : typeof obj._seconds === 'number'
          ? obj._seconds
          : null;
    if (sec !== null && Number.isFinite(sec)) {
      const nano =
        typeof obj.nanoseconds === 'number'
          ? obj.nanoseconds
          : typeof obj._nanoseconds === 'number'
            ? obj._nanoseconds
            : 0;
      return sec * 1000 + Math.floor(nano / 1e6);
    }
  }
  return 0;
}

export function toTimestampDate(ts: unknown): Date | null {
  const ms = toTimestampMillis(ts);
  if (!ms || ms <= 0) return null;
  const d = new Date(ms);
  return Number.isNaN(d.getTime()) ? null : d;
}

export interface AdminSyncStatus {
  databaseId: string;
  listenerErrors: Record<string, string>;
}

export enum StoreCategory {
  ALL = 'all',
  CHARGERS = 'chargers',
  AUDIO = 'audio',
  PROTECTION = 'protection',
  GAMING_GEAR = 'gaming_gear',
  WARRANTY = 'warranty',
  GAME_TOPUP = 'game_topup'
}

export const STORE_CATEGORY_LABELS: Record<StoreCategory, string> = {
  [StoreCategory.ALL]: 'الكل',
  [StoreCategory.CHARGERS]: 'شواحن وكابلات',
  [StoreCategory.AUDIO]: 'سماعات وصوتيات',
  [StoreCategory.PROTECTION]: 'حماية وجرابات',
  [StoreCategory.GAMING_GEAR]: 'إكسسوارات جيمنج',
  [StoreCategory.WARRANTY]: 'منتجات بضمان',
  [StoreCategory.GAME_TOPUP]: 'شحن ألعاب'
};

export enum CartItemType {
  ACCESSORY = 'accessory',
  TOPUP = 'topup'
}

export enum OrderStatus {
  AWAITING_PAYMENT_REVIEW = 'awaiting_payment_review',
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.AWAITING_PAYMENT_REVIEW]: 'بانتظار تأكيد الدفع',
  [OrderStatus.PENDING]: 'قيد التجهيز',
  [OrderStatus.PROCESSING]: 'تم تأكيد الدفع • جاري التنفيذ',
  [OrderStatus.COMPLETED]: 'مكتمل',
  [OrderStatus.CANCELLED]: 'ملغي'
};

export function orderStatusFromKey(raw: string): OrderStatus {
  return (Object.values(OrderStatus) as string[]).includes(raw)
    ? (raw as OrderStatus)
    : OrderStatus.AWAITING_PAYMENT_REVIEW;
}

export enum PaymentMethod {
  VODAFONE_CASH = 'vodafone_cash',
  INSTAPAY = 'instapay',
  CASH = 'cash',
  BRANCH_PICKUP = 'branch_pickup'
}

export type StoreBranchId = 'miami_scott' | 'el_falaky';

export interface StoreBranchOption {
  id: StoreBranchId;
  labelAr: string;
  fullLabelAr: string;
}

export const STORE_PICKUP_BRANCHES: StoreBranchOption[] = [
  {
    id: 'miami_scott',
    labelAr: 'فرع ميامي الجديدة اسكوت',
    fullLabelAr: 'الاستلام من فرع ميامي الجديدة اسكوت'
  },
  {
    id: 'el_falaky',
    labelAr: 'فرع الفلكي',
    fullLabelAr: 'الاستلام من فرع الفلكي'
  }
];

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { key: PaymentMethod; labelAr: string; subtitleAr: string; targetNumber: string | null }
> = {
  [PaymentMethod.VODAFONE_CASH]: {
    key: PaymentMethod.VODAFONE_CASH,
    labelAr: 'فودافون كاش',
    subtitleAr: `حوّل المبلغ إلى ${StoreConfig.VODAFONE_CASH_NUMBER}`,
    targetNumber: StoreConfig.VODAFONE_CASH_NUMBER
  },
  [PaymentMethod.INSTAPAY]: {
    key: PaymentMethod.INSTAPAY,
    labelAr: 'إنستاباي (InstaPay)',
    subtitleAr: `حوّل المبلغ إلى ${StoreConfig.INSTAPAY_NUMBER}`,
    targetNumber: StoreConfig.INSTAPAY_NUMBER
  },
  [PaymentMethod.CASH]: {
    key: PaymentMethod.CASH,
    labelAr: 'الدفع عند الاستلام',
    subtitleAr: 'متاح لطلبات إكسسوارات الموبايل فقط',
    targetNumber: null
  },
  [PaymentMethod.BRANCH_PICKUP]: {
    key: PaymentMethod.BRANCH_PICKUP,
    labelAr: 'الاستلام من الفرع',
    subtitleAr: 'ميامي الجديدة اسكوت أو الفلكي (بدون شحن)',
    targetNumber: null
  }
};

export function paymentMethodDisplayLabel(raw: string): string {
  if (raw === 'card') return 'بطاقة بنكية (طلب سابق)';
  if (raw === 'support') return 'خدمة العملاء';
  if (raw in PAYMENT_METHOD_META) {
    return PAYMENT_METHOD_META[raw as PaymentMethod].labelAr;
  }
  return PAYMENT_METHOD_META[PaymentMethod.VODAFONE_CASH].labelAr;
}

export enum TicketStatus {
  OPEN = 'open',
  ANSWERED = 'answered',
  CLOSED = 'closed'
}

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  [TicketStatus.OPEN]: 'مفتوحة • بانتظار الرد',
  [TicketStatus.ANSWERED]: 'تم الرد من المطور',
  [TicketStatus.CLOSED]: 'مغلقة'
};

export function ticketStatusFromKey(raw: string): TicketStatus {
  return (Object.values(TicketStatus) as string[]).includes(raw)
    ? (raw as TicketStatus)
    : TicketStatus.OPEN;
}

export enum TicketSenderRole {
  CUSTOMER = 'customer',
  ADMIN = 'admin'
}

export enum AnnouncementKind {
  OFFER = 'offer',
  PRODUCT = 'product',
  ALERT = 'alert'
}

export const ANNOUNCEMENT_KIND_LABELS: Record<AnnouncementKind, string> = {
  [AnnouncementKind.OFFER]: 'عرض وخصم',
  [AnnouncementKind.PRODUCT]: 'منتج جديد',
  [AnnouncementKind.ALERT]: 'تنبيه مهم'
};

export function announcementKindFromKey(raw: string): AnnouncementKind {
  return (Object.values(AnnouncementKind) as string[]).includes(raw)
    ? (raw as AnnouncementKind)
    : AnnouncementKind.OFFER;
}

export enum ReplacementStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  COMPLETED = 'completed',
  REJECTED = 'rejected'
}

export const REPLACEMENT_STATUS_LABELS: Record<ReplacementStatus, string> = {
  [ReplacementStatus.PENDING]: 'قيد المراجعة',
  [ReplacementStatus.APPROVED]: 'تمت الموافقة للاستبدال',
  [ReplacementStatus.COMPLETED]: 'تم الاستبدال بنجاح',
  [ReplacementStatus.REJECTED]: 'مرفوض (مخالف لشروط الضمان)'
};

export function replacementStatusFromKey(raw: string): ReplacementStatus {
  return (Object.values(ReplacementStatus) as string[]).includes(raw)
    ? (raw as ReplacementStatus)
    : ReplacementStatus.PENDING;
}

export const StoreUiSlots = {
  HERO_BANNER: 'ui_hero_banner',
  ACCESSORIES_BANNER: 'ui_accessories_banner',
  GAMING_BANNER: 'ui_gaming_banner',
  STORE_LOGO: 'ui_store_logo'
} as const;

export interface ProductItem {
  id: string;
  titleAr: string;
  subtitleAr: string;
  descriptionAr: string;
  category: StoreCategory;
  categoryKey: string;
  priceEgp: number;
  originalPriceEgp?: number | null;
  rating: number;
  reviewCount?: number;
  specs: string[];
  accentColor: string;
  badgeAr?: string | null;
  featuredDeal: boolean;
  warrantyMonths: number;
  imageUrl?: string | null;
  imageData?: string | null;
}

export function productHasOneYearWarranty(product: ProductItem): boolean {
  return product.warrantyMonths > 0 || product.categoryKey === StoreCategory.WARRANTY;
}

export interface TopUpPackage {
  id: string;
  label: string;
  amountText: string;
  bonusText?: string | null;
  priceEgp: number;
  popular?: boolean;
}

export interface GameTopUpTitle {
  id: string;
  nameAr: string;
  nameEn: string;
  currencyNameAr: string;
  deliveryTimeAr: string;
  requiresServerZone: boolean;
  idPlaceholderAr: string;
  zonePlaceholderAr: string;
  accentColor: string;
  packages: TopUpPackage[];
  imageUrl?: string | null;
  imageData?: string | null;
}

export interface CartItem {
  id: string;
  userId: string;
  productId: string;
  title: string;
  itemType: string;
  unitPrice: number;
  quantity: number;
  packageLabel?: string | null;
  playerId?: string | null;
  serverZone?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StoreOrder {
  id: string;
  userId: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  itemsSummary: string;
  itemsCount: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  totalAmount: number;
  hasPhysicalItems: boolean;
  paymentVerified: boolean;
  payerPhone?: string | null;
  transferredAmount?: number | null;
  customerEmail?: string | null;
  recipientName?: string | null;
  phone?: string | null;
  shippingAddress?: string | null;
  pickupBranch?: string | null;
  topUpDetails?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  userPhone?: string | null;
  itemsDetails?: string | null;
  totalPrice?: number | null;
  discountAmount?: number | null;
  finalPrice?: number | null;
  appliedPromoCode?: string | null;
  orderType?: string | null;
  isTopLevelOrder?: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  timestamp?: Timestamp | null;
}

export interface SavedGameAccount {
  id: string;
  userId: string;
  gameId: string;
  gameName: string;
  playerId: string;
  serverZone?: string | null;
  nickname?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FavoriteItem {
  id: string;
  userId: string;
  productId: string;
  createdAt?: Timestamp | null;
}

export interface SupportTicket {
  id: string;
  userId: string;
  orderId: string;
  orderNumber: string;
  orderTotal: number;
  paymentMethod: string;
  subject: string;
  status: string;
  lastMessage: string;
  customerEmail?: string | null;
  customerName?: string | null;
  unreadForAdmin: boolean;
  unreadForCustomer: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function isCredentialTopUpGame(gameId?: string | null): boolean {
  return gameId === 'roblox';
}

export function isGeneralSupportTicket(ticket: SupportTicket): boolean {
  return ticket.orderId === 'general_support' || ticket.orderTotal <= 0;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderRole: string;
  senderName: string;
  body: string;
  createdAt?: Timestamp | null;
}

export interface LiveStoreSettings {
  shippingFeeEgp: number;
  freeShippingThresholdEgp: number;
  vodafoneCashNumber: string;
  instapayNumber: string;
  storeNoticeBanner?: string | null;
  androidAppUrl?: string | null;
  categoryLabels: Record<string, string>;
  customCategories: Record<string, string>;
  disabledDefaultPromos?: string[];
  updatedAt?: Timestamp | null;
}

export const DEFAULT_LIVE_STORE_SETTINGS: LiveStoreSettings = {
  shippingFeeEgp: StoreConfig.STANDARD_SHIPPING_FEE_EGP,
  freeShippingThresholdEgp: StoreConfig.FREE_SHIPPING_THRESHOLD_EGP,
  vodafoneCashNumber: StoreConfig.VODAFONE_CASH_NUMBER,
  instapayNumber: StoreConfig.INSTAPAY_NUMBER,
  storeNoticeBanner: null,
  androidAppUrl: StoreConfig.ANDROID_APK_URL,
  categoryLabels: {},
  customCategories: {},
  disabledDefaultPromos: []
};

export function normalizeAndroidAppUrl(raw?: string | null): string | null {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return null;

  // Google Drive: force drive.usercontent.google.com direct download (bypasses virus-scan preview page for APKs)
  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveFileMatch?.[1]) {
    return `https://drive.usercontent.google.com/download?id=${driveFileMatch[1]}&export=download&confirm=t`;
  }
  const driveIdParamMatch = trimmed.match(
    /(?:drive\.google\.com\/(?:open|uc)|drive\.usercontent\.google\.com\/download)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i
  );
  if (driveIdParamMatch?.[1]) {
    return `https://drive.usercontent.google.com/download?id=${driveIdParamMatch[1]}&export=download&confirm=t`;
  }

  // Dropbox: convert share preview links (?dl=0) to direct file download (?dl=1)
  if (/^https?:\/\/(?:www\.)?dropbox\.com\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      url.searchParams.delete('raw');
      url.searchParams.set('dl', '1');
      return url.toString();
    } catch {
      return trimmed;
    }
  }

  if (/^(https?:\/\/|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function labelForCategoryKey(settings: LiveStoreSettings, key: string): string {
  const customLabel = settings.categoryLabels[key]?.trim();
  if (customLabel) return customLabel;
  const addedCat = settings.customCategories[key]?.trim();
  if (addedCat) return addedCat;
  if (key in STORE_CATEGORY_LABELS) {
    return STORE_CATEGORY_LABELS[key as StoreCategory];
  }
  return key;
}

export function allAccessoryCategoryEntries(settings: LiveStoreSettings): Array<[string, string]> {
  const baseKeys = [
    StoreCategory.CHARGERS,
    StoreCategory.AUDIO,
    StoreCategory.PROTECTION,
    StoreCategory.GAMING_GEAR,
    StoreCategory.WARRANTY
  ];
  const base: Array<[string, string]> = baseKeys.map((cat) => [
    cat,
    labelForCategoryKey(settings, cat)
  ]);
  const custom: Array<[string, string]> = Object.entries(settings.customCategories)
    .sort(([a], [b]) => a.localeCompare(b))
    .filter(([key, val]) => key.trim().length > 0 && val.trim().length > 0)
    .map(([key]) => [key, labelForCategoryKey(settings, key)]);
  return [...base, ...custom];
}

export function allStoreFilterEntries(settings: LiveStoreSettings): Array<[string, string]> {
  const allEntry: [string, string] = [
    StoreCategory.ALL,
    labelForCategoryKey(settings, StoreCategory.ALL)
  ];
  const accessories = allAccessoryCategoryEntries(settings);
  const topupEntry: [string, string] = [
    StoreCategory.GAME_TOPUP,
    labelForCategoryKey(settings, StoreCategory.GAME_TOPUP)
  ];
  return [allEntry, ...accessories, topupEntry];
}

export function targetNumberForMethod(
  settings: LiveStoreSettings,
  method: PaymentMethod
): string | null {
  if (method === PaymentMethod.VODAFONE_CASH) {
    return settings.vodafoneCashNumber.trim() || StoreConfig.VODAFONE_CASH_NUMBER;
  }
  if (method === PaymentMethod.INSTAPAY) {
    return settings.instapayNumber.trim() || StoreConfig.INSTAPAY_NUMBER;
  }
  return null;
}

export interface DeveloperAuthRecord {
  username: string;
  passwordHash: string;
  salt: string;
  updatedAt?: Timestamp | null;
}

export interface RemoteCatalogItem {
  id: string;
  itemKind: string;
  titleAr: string;
  subtitleAr?: string | null;
  descriptionAr?: string | null;
  specsText?: string | null;
  categoryKey?: string | null;
  gameId?: string | null;
  amountText?: string | null;
  priceEgp: number;
  originalPriceEgp?: number | null;
  badgeAr?: string | null;
  featuredDeal: boolean;
  warrantyMonths: number;
  active: boolean;
  imageData?: string | null;
  nameEn?: string | null;
  currencyNameAr?: string | null;
  deliveryTimeAr?: string | null;
  idPlaceholderAr?: string | null;
  zonePlaceholderAr?: string | null;
  requiresServerZone: boolean;
  updatedAt?: Timestamp | null;
}

export function parseProductSpecsText(raw?: string | null): string[] {
  if (!raw || !raw.trim()) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const cleaned = line.replace(/^\s*[-•*]+\s*/, '').trim();
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      out.push(cleaned);
      if (out.length >= 20) break;
    }
  }
  return out;
}

export interface StorePromoCode {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderEgp: number;
  maxDiscountEgp: number;
  descriptionAr: string;
  active: boolean;
  updatedAt?: Timestamp | null;
}

export function promoCodeToRule(promo: StorePromoCode): PromoRule {
  const cleanCode = promo.code.trim().toUpperCase();
  if (promo.discountType === 'fixed') {
    return {
      code: cleanCode,
      percentDiscount: 0,
      fixedDiscountEgp: Math.max(0, promo.discountValue),
      minOrderEgp: Math.max(0, promo.minOrderEgp),
      maxDiscountEgp: Math.max(0, promo.maxDiscountEgp),
      descriptionAr: promo.descriptionAr.trim() || `خصم ${Math.round(promo.discountValue)} ج.م`
    };
  }
  return {
    code: cleanCode,
    percentDiscount: Math.min(0.95, Math.max(0.01, promo.discountValue / 100)),
    fixedDiscountEgp: 0,
    minOrderEgp: Math.max(0, promo.minOrderEgp),
    maxDiscountEgp: promo.maxDiscountEgp > 0 ? promo.maxDiscountEgp : 500000,
    descriptionAr: promo.descriptionAr.trim() || `خصم ${Math.round(promo.discountValue)}%`
  };
}

export interface StoreAnnouncement {
  id: string;
  titleAr: string;
  bodyAr: string;
  kind: string;
  promoCode?: string | null;
  targetGameId?: string | null;
  targetCategoryKey?: string | null;
  imageData?: string | null;
  pinned: boolean;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FlashOfferDeal {
  id: string;
  titleAr: string;
  subtitleAr: string;
  descriptionAr: string;
  categoryKey: string;
  priceEgp: number;
  originalPriceEgp?: number | null;
  badgeAr?: string | null;
  imageData?: string | null;
  imageUrl?: string | null;
  accentColor: string;
  isFromFlashCatalog: boolean;
}

export function calcDiscountPercent(priceEgp: number, originalPriceEgp?: number | null): number {
  if (!originalPriceEgp || originalPriceEgp <= priceEgp || originalPriceEgp <= 0) return 0;
  return Math.min(99, Math.max(1, Math.floor(((originalPriceEgp - priceEgp) / originalPriceEgp) * 100)));
}

export interface WarrantyReplacementRequest {
  id: string;
  userId: string;
  orderId?: string | null;
  orderNumber: string;
  purchaseTimestampMillis?: number | null;
  productId: string;
  productTitle: string;
  customerEmail?: string | null;
  customerPhone: string;
  issueDescription: string;
  noCutConfirmed: boolean;
  noBreakConfirmed: boolean;
  hasOriginalBoxConfirmed: boolean;
  status: string;
  adminNote?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  points: number;
  referralCode: string;
  referredBy?: string | null;
  role: UserRole;
  referralRewarded?: boolean;
  platform?: string | null;
  fcmToken?: string | null;
  photoUrl?: string | null;
  timestamp?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type RewardType = 'free_item' | 'promo_code';

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  requiredPoints: number;
  type: RewardType;
  discountPercent: number;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const SEED_REWARDS_CATALOG: RewardItem[] = [
  {
    id: 'seed_hydrogel_screen',
    title: 'اسكرينة هيدروجيل أصلية مجانية',
    description: 'تركيب فوري لاسكرينة حماية هيدروجيل لأي موبايل مجاناً في الفرع أو مع طلبك القادم',
    requiredPoints: 75,
    type: 'free_item',
    discountPercent: 0,
    isActive: true
  },
  {
    id: 'seed_fast_cable',
    title: 'كابل شحن سريع أصلي مجاني',
    description: 'كابل Type-C أو Lightning عالي الجودة ضد القطع مجاناً عند استكمال النقاط',
    requiredPoints: 120,
    type: 'free_item',
    discountPercent: 0,
    isActive: true
  },
  {
    id: 'seed_pc_game',
    title: 'تحميل لعبة PC كاملة مجاناً',
    description: 'اختر لعبتك المفضلة للكمبيوتر أو البلايستيشن واستلمها مجاناً بالكامل من 4R ONLINE',
    requiredPoints: 140,
    type: 'free_item',
    discountPercent: 0,
    isActive: true
  },
  {
    id: 'seed_uc_voucher',
    title: 'قسيمة شحن شدات ببجي 60 UC مجاناً',
    description: 'شحن فوري لـ 60 UC على حسابك بمجرد استبدال نقاطك ومراجعة الطلب من الإدارة',
    requiredPoints: 110,
    type: 'free_item',
    discountPercent: 0,
    isActive: true
  },
  {
    id: 'seed_promo_20',
    title: 'برومو كود خصم 20% شخصي',
    description: 'احصل على برومو كود خصم 20% صالح للاستخدام في السلة على طلبك القادم',
    requiredPoints: 60,
    type: 'promo_code',
    discountPercent: 20,
    isActive: true
  },
  {
    id: 'seed_promo_50',
    title: 'برومو كود خصم 50% الذهبي',
    description: 'استبدل نقاطك بأكبر كود خصم 50% على المنتجات والإكسسوارات وشحن الألعاب',
    requiredPoints: 180,
    type: 'promo_code',
    discountPercent: 50,
    isActive: true
  }
];

export function mergeRewardsCatalog(remoteRewards: RewardItem[]): RewardItem[] {
  const byId = new Map<string, RewardItem>();
  for (const item of remoteRewards) {
    byId.set(item.id, item);
  }
  const seedIds = new Set(SEED_REWARDS_CATALOG.map((item) => item.id));
  const resolvedDefaults = SEED_REWARDS_CATALOG.map((def) => byId.get(def.id) ?? def);
  const customExtras = remoteRewards.filter((item) => !seedIds.has(item.id));
  return [...resolvedDefaults, ...customExtras].sort(
    (a, b) => a.requiredPoints - b.requiredPoints
  );
}

export enum RedemptionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  REJECTED = 'rejected'
}

export const REDEMPTION_STATUS_LABELS: Record<RedemptionStatus, string> = {
  [RedemptionStatus.PENDING]: 'قيد المراجعة والتنفيذ',
  [RedemptionStatus.COMPLETED]: 'مكتمل • تم التسليم',
  [RedemptionStatus.REJECTED]: 'مرفوض (تمت إعادة النقاط)'
};

export function redemptionStatusFromKey(raw: string): RedemptionStatus {
  return (Object.values(RedemptionStatus) as string[]).includes(raw)
    ? (raw as RedemptionStatus)
    : RedemptionStatus.PENDING;
}

export interface RedemptionRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string | null;
  rewardId?: string | null;
  rewardTitle: string;
  rewardType?: RewardType;
  discountPercent?: number;
  pointsDeducted: number;
  generatedPromoCode?: string | null;
  status: string;
  timestamp?: Timestamp | null;
}

export interface PromoCodeV2 {
  id?: string;
  code: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  assignedToUserId?: string | null;
  updatedAt?: Timestamp | null;
}

export interface UserDirectNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  body?: string | null;
  type: 'direct_message' | 'order_update' | 'reward_update' | 'alert';
  promoCode?: string | null;
  senderName?: string | null;
  isRead: boolean;
  timestamp?: Timestamp | null;
  createdAt?: Timestamp | null;
}

export function promoCodeV2ToRule(promo: PromoCodeV2): PromoRule {
  const cleanCode = promo.code.trim().toUpperCase();
  const pct = Math.min(50, Math.max(1, Math.round(promo.discountPercent)));
  return {
    code: cleanCode,
    percentDiscount: pct / 100,
    fixedDiscountEgp: 0,
    minOrderEgp: 0,
    maxDiscountEgp: 500000,
    descriptionAr: promo.assignedToUserId
      ? `كود استرداد خاص — خصم ${pct}%`
      : `خصم ${pct}%`
  };
}

export function generateReferralCode(uid: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    const codeChar = uid.charCodeAt((i * 5) % Math.max(1, uid.length)) || 65;
    const rand = Math.floor(Math.random() * chars.length);
    suffix += chars[(codeChar + rand) % chars.length];
  }
  return `4R-${suffix}`;
}

export function generateRedeemedPromoCode(discountPercent: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let randPart = '';
  for (let i = 0; i < 4; i++) {
    randPart += chars[Math.floor(Math.random() * chars.length)];
  }
  const pct = Math.min(50, Math.max(5, Math.round(discountPercent)));
  return `4R${pct}${randPart}`;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function buildInviteShareMessage(referralCode: string, appDownloadUrl: string): string {
  return `حمّل تطبيق 4R ONLINE دلوقتي لشحن الألعاب والإكسسوارات والصيانة بأفضل الأسعار، واستخدم كود الدعوة الخاص بي ${referralCode} عشان تاخد نقاط مجانية أول ما تسجل! رابط التحميل المباشر: ${appDownloadUrl}`;
}

