import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, formatAuthErrorAr, PRIMARY_FIRESTORE_DB_ID, signInWithGoogle, signOutUser } from '../firebase';
import { PromoRule, StoreConfig } from '../config/storeConfig';
import { DEFAULT_ACCESSORIES, DEFAULT_GAMES } from '../data/storeCatalog';
import { storeRepository } from '../services/storeRepository';
import {
  AdminSyncStatus,
  CartItem,
  CartItemType,
  DEFAULT_LIVE_STORE_SETTINGS,
  DeveloperAuthRecord,
  FlashOfferDeal,
  GameTopUpTitle,
  isCredentialTopUpGame,
  LiveStoreSettings,
  mergeRewardsCatalog,
  OrderStatus,
  parseProductSpecsText,
  PaymentMethod,
  ProductItem,
  ProductReview,
  promoCodeToRule,
  PromoCodeV2,
  promoCodeV2ToRule,
  RedemptionRequest,
  RedemptionStatus,
  RemoteCatalogItem,
  RewardItem,
  SavedGameAccount,
  StoreAnnouncement,
  STORE_PICKUP_BRANCHES,
  StoreBranchId,
  StoreCategory,
  StoreOrder,
  StorePromoCode,
  StoreUiSlots,
  SupportTicket,
  TicketMessage,
  TicketSenderRole,
  TicketStatus,
  TopUpPackage,
  toTimestampMillis,
  UserDirectNotification,
  UserProfile,
  WarrantyReplacementRequest
} from '../types/store';
import { generateSaltHex, sha256WithSaltHex } from '../utils/cryptoUtils';

export type MainTab = 'store' | 'topup' | 'rewards' | 'cart' | 'orders';
export type DeveloperTab =
  | 'tickets'
  | 'orders'
  | 'users'
  | 'redemptions'
  | 'warranty'
  | 'catalog'
  | 'marketing'
  | 'ui_images'
  | 'settings';

const GUEST_CART_KEY = '4r_guest_cart_v1';
const SEEN_ANNOUNCEMENTS_KEY = '4r_seen_announcements_v1';
const THEME_KEY = '4r_theme_mode_v1';

interface StoreContextValue {
  currentUser: User | null;
  authReady: boolean;
  isSignedIn: boolean;
  isSigningIn: boolean;
  authError: string | null;
  isAdminUser: boolean;
  isDarkTheme: boolean;
  toggleTheme: () => void;

  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  selectedCategoryKey: string;
  setSelectedCategoryKey: (key: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedGameId: string;
  setSelectedGameId: (id: string) => void;

  developerStudioOpen: boolean;
  developerStudioTab: DeveloperTab;
  setDeveloperStudioTab: (tab: DeveloperTab) => void;
  openDeveloperStudio: (tab?: DeveloperTab) => void;
  closeDeveloperStudio: () => void;
  announcementsSheetOpen: boolean;
  setAnnouncementsSheetOpen: (open: boolean) => void;
  guestSignInReason: string | null;
  promptGuestSignIn: (reason: string) => void;
  dismissGuestSignIn: () => void;

  storeSettings: LiveStoreSettings;
  appDownloadUrl: string;
  remoteCatalogItems: RemoteCatalogItem[];
  storePromos: StorePromoCode[];
  promoCodesV2: PromoCodeV2[];
  rewards: RewardItem[];
  storeAnnouncements: StoreAnnouncement[];
  activeAnnouncements: StoreAnnouncement[];
  userNotifications: UserDirectNotification[];
  unreadAnnouncementsCount: number;
  markAllAnnouncementsSeen: () => void;
  markUserNotificationRead: (notificationId: string) => Promise<void>;

  accessories: ProductItem[];
  filteredAccessories: ProductItem[];
  productReviews: ProductReview[];
  games: GameTopUpTitle[];
  flashOffers: FlashOfferDeal[];
  uiSlots: Record<string, RemoteCatalogItem>;
  availablePromoRules: PromoRule[];

  cartItems: CartItem[];
  cartTotalUnits: number;
  cartSubtotal: number;
  appliedPromoCode: string | null;
  appliedPromoRule: PromoRule | null;
  promoDiscount: number;
  shippingFee: number;
  cartTotal: number;
  cartHasPhysicalItems: boolean;
  cartHasTopUpItems: boolean;

  userProfile: UserProfile | null;
  availablePoints: number;
  pendingRedemptionPoints: number;
  redemptionRequests: RedemptionRequest[];

  orders: StoreOrder[];
  savedAccounts: SavedGameAccount[];
  favoriteIds: Set<string>;
  favoriteProducts: ProductItem[];
  tickets: SupportTicket[];
  warrantyRequests: WarrantyReplacementRequest[];

  developerAuthRecord: DeveloperAuthRecord | null;
  isDeveloperUnlocked: boolean;
  adminOrders: StoreOrder[];
  adminTickets: SupportTicket[];
  adminWarrantyRequests: WarrantyReplacementRequest[];
  adminUsers: UserProfile[];
  adminRedemptionRequests: RedemptionRequest[];
  adminSyncStatus: AdminSyncStatus;

  activeTicketForChat: SupportTicket | null;
  activeTicketIsAdminMode: boolean;
  activeTicketMessages: TicketMessage[];
  openTicketChat: (ticket: SupportTicket, adminMode: boolean) => void;
  closeTicketChat: () => void;

  snackbarMessage: string | null;
  showMessage: (msg: string) => void;
  clearMessage: () => void;

  handleGoogleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
  updateUserProfileSelf: (params: {
    name: string;
    phone: string;
    referredBy?: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  redeemReward: (reward: RewardItem) => Promise<{ ok: boolean; error?: string }>;

  addAccessoryToCart: (product: ProductItem, quantity?: number) => Promise<void>;
  addFlashOfferToCart: (offer: FlashOfferDeal) => Promise<void>;
  addTopUpToCart: (params: {
    game: GameTopUpTitle;
    pkg: TopUpPackage;
    playerId: string;
    serverZone?: string;
    saveAccount?: boolean;
  }) => Promise<boolean>;
  updateCartQty: (item: CartItem, delta: number) => Promise<void>;
  removeCartItem: (item: CartItem) => Promise<void>;
  applyPromoCode: (rawCode: string) => void;
  clearPromoCode: () => void;

  toggleFavorite: (productId: string) => Promise<void>;
  saveGameAccount: (params: {
    gameId: string;
    gameName: string;
    playerId: string;
    serverZone?: string;
    nickname?: string;
  }) => Promise<boolean>;
  deleteGameAccount: (accountId: string) => Promise<void>;

  submitOrder: (params: {
    paymentMethod: PaymentMethod;
    pickupBranchId?: StoreBranchId | null;
    payerPhone: string;
    transferredAmountRaw: string;
    recipientName: string;
    phone: string;
    address: string;
  }) => Promise<{ ok: boolean; error?: string; orderNumber?: string }>;
  cancelCustomerOrder: (orderId: string) => Promise<void>;

  createOrderTicket: (order: StoreOrder, subject: string, message: string) => Promise<boolean>;
  createGeneralSupportTicket: (subject: string, message: string) => Promise<boolean>;
  sendChatMessage: (body: string) => Promise<boolean>;
  updateTicketStatus: (ticket: SupportTicket, status: TicketStatus) => Promise<void>;

  submitWarrantyRequest: (params: {
    orderId?: string | null;
    orderNumber: string;
    purchaseTimestampMillis?: number | null;
    productId: string;
    productTitle: string;
    customerPhone: string;
    issueDescription: string;
  }) => Promise<{ ok: boolean; error?: string }>;

  submitProductReview: (params: {
    productId: string;
    rating: number;
    comment: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  removeProductReviewCommentAdmin: (reviewId: string) => Promise<void>;
  deleteProductReview: (reviewId: string) => Promise<void>;

  unlockDeveloperStudio: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  setupOrChangeDeveloperAuth: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  lockDeveloperStudio: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items: CartItem[]) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota
  }
}

function loadSeenAnnouncements(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_ANNOUNCEMENTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDarkTheme ? '#0A101F' : '#F4F7FB');
    }
    try {
      localStorage.setItem(THEME_KEY, isDarkTheme ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDarkTheme]);

  const toggleTheme = useCallback(() => setIsDarkTheme((prev) => !prev), []);

  const [activeTab, setActiveTab] = useState<MainTab>('store');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>(StoreCategory.ALL);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGameId, setSelectedGameId] = useState<string>('pubg');

  const [developerStudioOpen, setDeveloperStudioOpen] = useState(false);
  const [developerStudioTab, setDeveloperStudioTab] = useState<DeveloperTab>('tickets');
  const [announcementsSheetOpen, setAnnouncementsSheetOpen] = useState(false);
  const [guestSignInReason, setGuestSignInReason] = useState<string | null>(null);

  const [storeSettingsRaw, setStoreSettingsRaw] = useState<LiveStoreSettings>(DEFAULT_LIVE_STORE_SETTINGS);
  const [appConfigUrl, setAppConfigUrl] = useState<string | null>(null);
  const [remoteCatalogItems, setRemoteCatalogItems] = useState<RemoteCatalogItem[]>([]);
  const [storePromos, setStorePromos] = useState<StorePromoCode[]>([]);
  const [promoCodesV2, setPromoCodesV2] = useState<PromoCodeV2[]>([]);
  const [rawRewards, setRawRewards] = useState<RewardItem[]>([]);
  const rewards = useMemo(() => mergeRewardsCatalog(rawRewards), [rawRewards]);
  const [storeAnnouncements, setStoreAnnouncements] = useState<StoreAnnouncement[]>([]);
  const [productReviews, setProductReviews] = useState<ProductReview[]>([]);
  const [userNotifications, setUserNotifications] = useState<UserDirectNotification[]>([]);
  const [seenAnnouncementIds, setSeenAnnouncementIds] = useState<Set<string>>(() => loadSeenAnnouncements());

  const [userCartItems, setUserCartItems] = useState<CartItem[]>([]);
  const [guestCartItems, setGuestCartItems] = useState<CartItem[]>(() => loadGuestCart());
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [redemptionRequests, setRedemptionRequests] = useState<RedemptionRequest[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [savedAccounts, setSavedAccounts] = useState<SavedGameAccount[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [warrantyRequests, setWarrantyRequests] = useState<WarrantyReplacementRequest[]>([]);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);

  const [developerAuthRecord, setDeveloperAuthRecord] = useState<DeveloperAuthRecord | null>(null);
  const [isDeveloperUnlocked, setIsDeveloperUnlocked] = useState(false);
  const [adminOrders, setAdminOrders] = useState<StoreOrder[]>([]);
  const [adminTickets, setAdminTickets] = useState<SupportTicket[]>([]);
  const [adminWarrantyRequests, setAdminWarrantyRequests] = useState<WarrantyReplacementRequest[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminRedemptionRequests, setAdminRedemptionRequests] = useState<RedemptionRequest[]>([]);
  const [adminSyncStatus, setAdminSyncStatus] = useState<AdminSyncStatus>({
    databaseId: PRIMARY_FIRESTORE_DB_ID || '(default)',
    listenerErrors: {}
  });

  const [activeTicketForChat, setActiveTicketForChat] = useState<SupportTicket | null>(null);
  const [activeTicketIsAdminMode, setActiveTicketIsAdminMode] = useState(false);
  const [activeTicketMessages, setActiveTicketMessages] = useState<TicketMessage[]>([]);

  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const snackbarTimerRef = useRef<number | null>(null);

  const showMessage = useCallback((msg: string) => {
    setSnackbarMessage(msg);
    if (snackbarTimerRef.current) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbarMessage(null);
    }, 3600);
  }, []);

  const clearMessage = useCallback(() => {
    setSnackbarMessage(null);
  }, []);

  const isSignedIn = Boolean(currentUser);
  const isAdminUser = Boolean(
    currentUser?.email && StoreConfig.ADMIN_EMAILS.has(currentUser.email.toLowerCase())
  );

  // Persist guest cart
  useEffect(() => {
    saveGuestCart(guestCartItems);
  }, [guestCartItems]);

  // Auth listener & guest cart sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthReady(true);

      if (!user) {
        setUserProfile(null);
        setUserNotifications([]);
        setRedemptionRequests([]);
        setUserCartItems([]);
        setOrders([]);
        setSavedAccounts([]);
        setFavoriteIds(new Set());
        setTickets([]);
        setWarrantyRequests([]);
        setDeveloperAuthRecord(null);
        setIsDeveloperUnlocked(false);
        setDeveloperStudioOpen(false);
        setAdminOrders([]);
        setAdminTickets([]);
        setAdminWarrantyRequests([]);
        setAdminUsers([]);
        setAdminRedemptionRequests([]);
        return;
      }

      const userIsAdmin = Boolean(
        user.email && StoreConfig.ADMIN_EMAILS.has(user.email.toLowerCase())
      );
      void storeRepository.ensureUserProfile(user, userIsAdmin);

      // Migrate guest cart in background without blocking UI
      const pendingGuest = loadGuestCart();
      if (pendingGuest.length > 0) {
        void (async () => {
          try {
            for (const g of pendingGuest) {
              await storeRepository.addOrIncrementCartItem({
                uid: user.uid,
                productId: g.productId,
                title: g.title,
                itemType:
                  g.itemType === CartItemType.TOPUP ? CartItemType.TOPUP : CartItemType.ACCESSORY,
                unitPrice: g.unitPrice,
                quantityDelta: g.quantity,
                packageLabel: g.packageLabel,
                playerId: g.playerId,
                serverZone: g.serverZone
              });
            }
            setGuestCartItems([]);
            saveGuestCart([]);
            showMessage('تم نقل عناصر السلة إلى حسابك بنجاح');
          } catch {
            // ignore silent sync error
          }
        })();
      }
    });

    return () => unsub();
  }, [showMessage]);

  // Public listeners
  useEffect(() => {
    const unsubSettings = storeRepository.observeStoreSettings(setStoreSettingsRaw);
    const unsubAppConfig = storeRepository.observeAppConfigGeneral(setAppConfigUrl);
    const unsubCatalog = storeRepository.observeRemoteCatalog(setRemoteCatalogItems);
    const unsubPromos = storeRepository.observeStorePromos(setStorePromos);
    const unsubPromosV2 = storeRepository.observePromoCodesV2(setPromoCodesV2);
    const unsubRewards = storeRepository.observeRewards(setRawRewards);
    const unsubAnns = storeRepository.observeStoreAnnouncements(setStoreAnnouncements);
    const unsubReviews = storeRepository.observeProductReviews(setProductReviews);
    const unsubSync = storeRepository.subscribeSyncDiagnostics(setAdminSyncStatus);
    return () => {
      unsubSettings();
      unsubAppConfig();
      unsubCatalog();
      unsubPromos();
      unsubPromosV2();
      unsubRewards();
      unsubAnns();
      unsubReviews();
      unsubSync();
    };
  }, []);

  // User-scoped listeners
  useEffect(() => {
    if (!authReady || !currentUser) return;
    const uid = currentUser.uid;
    const u1 = storeRepository.observeCartItems(uid, setUserCartItems);
    const u2 = storeRepository.observeOrders(uid, setOrders);
    const u3 = storeRepository.observeSavedAccounts(uid, setSavedAccounts);
    const u4 = storeRepository.observeFavoriteIds(uid, setFavoriteIds);
    const u5 = storeRepository.observeTickets(uid, setTickets);
    const u6 = storeRepository.observeWarrantyRequests(uid, setWarrantyRequests);
    const u7 = storeRepository.observeUserProfile(uid, setUserProfile);
    const u8 = storeRepository.observeUserRedemptionRequests(uid, setRedemptionRequests);
    const u9 = storeRepository.observeUserNotifications(uid, setUserNotifications);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
      u8();
      u9();
    };
  }, [authReady, currentUser]);

  // Admin dev-auth listener
  useEffect(() => {
    if (!authReady || !isAdminUser) return;
    return storeRepository.observeDeveloperAuth(setDeveloperAuthRecord);
  }, [authReady, isAdminUser]);

  // Admin operations listeners (only when unlocked)
  useEffect(() => {
    if (!authReady || !isAdminUser || !isDeveloperUnlocked) return;
    const u1 = storeRepository.observeAllOrdersForAdmin(setAdminOrders);
    const u2 = storeRepository.observeAllTicketsForAdmin(setAdminTickets);
    const u3 = storeRepository.observeAllWarrantyRequestsForAdmin(setAdminWarrantyRequests);
    const u4 = storeRepository.observeAllUsersAdmin(setAdminUsers);
    const u5 = storeRepository.observeAllRedemptionRequestsAdmin(setAdminRedemptionRequests);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, [authReady, isAdminUser, isDeveloperUnlocked]);

  const appDownloadUrl = useMemo(() => {
    const candidate = appConfigUrl?.trim() || storeSettingsRaw.androidAppUrl?.trim();
    return candidate || StoreConfig.ANDROID_APK_URL;
  }, [appConfigUrl, storeSettingsRaw.androidAppUrl]);

  const storeSettings = useMemo<LiveStoreSettings>(
    () => ({
      ...storeSettingsRaw,
      androidAppUrl: appDownloadUrl
    }),
    [storeSettingsRaw, appDownloadUrl]
  );

  const pendingRedemptionPoints = useMemo(
    () =>
      redemptionRequests
        .filter((r) => r.status === RedemptionStatus.PENDING)
        .reduce((acc, r) => acc + r.pointsDeducted, 0),
    [redemptionRequests]
  );

  const availablePoints = useMemo(() => {
    if (!userProfile) return 0;
    return Math.max(0, userProfile.points - pendingRedemptionPoints);
  }, [userProfile, pendingRedemptionPoints]);

  // Active ticket chat messages listener (stable on userId + ticket id)
  const activeChatUserId = activeTicketForChat?.userId ?? null;
  const activeChatTicketId = activeTicketForChat?.id ?? null;

  useEffect(() => {
    if (!activeChatUserId || !activeChatTicketId) {
      setActiveTicketMessages([]);
      return;
    }
    return storeRepository.observeTicketMessages(
      activeChatUserId,
      activeChatTicketId,
      setActiveTicketMessages
    );
  }, [activeChatUserId, activeChatTicketId]);

  // Keep activeTicketForChat updated only when actual ticket fields change
  useEffect(() => {
    if (!activeTicketForChat) return;
    const sourceList = activeTicketIsAdminMode ? adminTickets : tickets;
    const updated = sourceList.find((t) => t.id === activeTicketForChat.id);
    if (!updated) return;

    const changed =
      updated.status !== activeTicketForChat.status ||
      updated.lastMessage !== activeTicketForChat.lastMessage ||
      updated.unreadForAdmin !== activeTicketForChat.unreadForAdmin ||
      updated.unreadForCustomer !== activeTicketForChat.unreadForCustomer ||
      toTimestampMillis(updated.updatedAt) !== toTimestampMillis(activeTicketForChat.updatedAt);

    if (changed) {
      setActiveTicketForChat(updated);
    }
  }, [adminTickets, tickets, activeTicketForChat, activeTicketIsAdminMode]);

  // Derived merged accessories with live customer review ratings
  const accessories = useMemo<ProductItem[]>(() => {
    const reviewStats = new Map<string, { sum: number; count: number }>();
    productReviews.forEach((rev) => {
      const cur = reviewStats.get(rev.productId) ?? { sum: 0, count: 0 };
      cur.sum += rev.rating;
      cur.count += 1;
      reviewStats.set(rev.productId, cur);
    });

    const remoteMap = new Map<string, RemoteCatalogItem>();
    remoteCatalogItems
      .filter((i) => i.itemKind === 'accessory')
      .forEach((i) => remoteMap.set(i.id, i));

    const mergedDefaults: ProductItem[] = [];
    for (const def of DEFAULT_ACCESSORIES) {
      const ov = remoteMap.get(def.id);
      const stat = reviewStats.get(def.id);
      const liveRating = stat ? Number((stat.sum / stat.count).toFixed(1)) : def.rating;
      const reviewCount = stat?.count ?? 0;

      if (ov) {
        if (!ov.active) continue;
        const catKey = ov.categoryKey?.trim() || def.categoryKey;
        const mappedCat = (Object.values(StoreCategory) as string[]).includes(catKey)
          ? (catKey as StoreCategory)
          : def.category;
        mergedDefaults.push({
          ...def,
          titleAr: ov.titleAr || def.titleAr,
          subtitleAr: ov.subtitleAr ?? def.subtitleAr,
          descriptionAr: ov.descriptionAr ?? def.descriptionAr,
          specs: ov.specsText !== undefined ? parseProductSpecsText(ov.specsText) : def.specs,
          category: mappedCat,
          categoryKey: catKey,
          priceEgp: ov.priceEgp > 0 ? ov.priceEgp : def.priceEgp,
          originalPriceEgp: ov.originalPriceEgp ?? def.originalPriceEgp,
          rating: liveRating,
          reviewCount,
          badgeAr: ov.badgeAr ?? def.badgeAr,
          featuredDeal: ov.featuredDeal,
          warrantyMonths: ov.warrantyMonths,
          imageData: ov.imageData ?? def.imageData
        });
        remoteMap.delete(def.id);
      } else {
        mergedDefaults.push({
          ...def,
          rating: liveRating,
          reviewCount
        });
      }
    }

    const extras: ProductItem[] = Array.from(remoteMap.values())
      .filter((r) => r.active)
      .map((r) => {
        const catKey = r.categoryKey?.trim() || StoreCategory.CHARGERS;
        const mappedCat = (Object.values(StoreCategory) as string[]).includes(catKey)
          ? (catKey as StoreCategory)
          : StoreCategory.CHARGERS;
        const stat = reviewStats.get(r.id);
        return {
          id: r.id,
          titleAr: r.titleAr,
          subtitleAr: r.subtitleAr ?? 'إكسسوار أصلي من 4R',
          descriptionAr: r.descriptionAr ?? r.subtitleAr ?? 'منتج مميز متوفر في متجر 4R.',
          category: mappedCat,
          categoryKey: catKey,
          priceEgp: r.priceEgp,
          originalPriceEgp: r.originalPriceEgp,
          rating: stat ? Number((stat.sum / stat.count).toFixed(1)) : 4.9,
          reviewCount: stat?.count ?? 0,
          specs:
            r.specsText !== undefined
              ? parseProductSpecsText(r.specsText)
              : ['ضمان متجر 4R', 'جودة عالية'],
          accentColor: catKey === StoreCategory.WARRANTY ? '#10B981' : '#06B6D4',
          badgeAr: r.badgeAr ?? (r.warrantyMonths > 0 ? 'ضمان سنة' : null),
          featuredDeal: r.featuredDeal,
          warrantyMonths: r.warrantyMonths,
          imageData: r.imageData
        };
      });

    return [...mergedDefaults, ...extras];
  }, [remoteCatalogItems, productReviews]);

  const filteredAccessories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accessories.filter((item) => {
      const catMatch =
        selectedCategoryKey === StoreCategory.ALL ||
        (selectedCategoryKey === StoreCategory.WARRANTY
          ? item.warrantyMonths > 0 || item.categoryKey === StoreCategory.WARRANTY
          : item.categoryKey === selectedCategoryKey);
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.titleAr.toLowerCase().includes(q) ||
        item.subtitleAr.toLowerCase().includes(q) ||
        item.descriptionAr.toLowerCase().includes(q) ||
        item.specs.some((spec) => spec.toLowerCase().includes(q))
      );
    });
  }, [accessories, searchQuery, selectedCategoryKey]);

  // Derived merged games & packages
  const games = useMemo<GameTopUpTitle[]>(() => {
    const gameRemoteMap = new Map<string, RemoteCatalogItem>();
    const pkgItems = remoteCatalogItems.filter((i) => i.itemKind === 'topup_package');
    remoteCatalogItems
      .filter((i) => i.itemKind === 'game_title')
      .forEach((i) => gameRemoteMap.set(i.id, i));

    const pkgByGame = new Map<string, Map<string, RemoteCatalogItem>>();
    pkgItems.forEach((p) => {
      const gid = p.gameId?.trim() || 'pubg';
      if (!pkgByGame.has(gid)) pkgByGame.set(gid, new Map());
      pkgByGame.get(gid)!.set(p.id, p);
    });

    const mergePackages = (gameId: string, defaultPkgs: TopUpPackage[]): TopUpPackage[] => {
      const remotePkgs = pkgByGame.get(gameId) ?? new Map<string, RemoteCatalogItem>();
      const out: TopUpPackage[] = [];
      for (const def of defaultPkgs) {
        const ov = remotePkgs.get(def.id);
        if (ov) {
          if (ov.active) {
            out.push({
              id: def.id,
              label: ov.titleAr || def.label,
              amountText: ov.amountText ?? def.amountText,
              bonusText: ov.badgeAr ?? def.bonusText,
              priceEgp: ov.priceEgp > 0 ? ov.priceEgp : def.priceEgp,
              popular: ov.featuredDeal
            });
          }
          remotePkgs.delete(def.id);
        } else {
          out.push(def);
        }
      }
      remotePkgs.forEach((r) => {
        if (!r.active) return;
        out.push({
          id: r.id,
          label: r.titleAr,
          amountText: r.amountText ?? r.titleAr,
          bonusText: r.badgeAr,
          priceEgp: r.priceEgp,
          popular: r.featuredDeal
        });
      });
      return out.sort((a, b) => a.priceEgp - b.priceEgp);
    };

    const mergedGames: GameTopUpTitle[] = [];
    for (const def of DEFAULT_GAMES) {
      const ov = gameRemoteMap.get(def.id);
      if (ov) {
        if (!ov.active) {
          gameRemoteMap.delete(def.id);
          continue;
        }
        const isCredGame = isCredentialTopUpGame(def.id);
        mergedGames.push({
          ...def,
          nameAr: ov.titleAr || def.nameAr,
          nameEn: ov.nameEn ?? def.nameEn,
          currencyNameAr: ov.currencyNameAr ?? def.currencyNameAr,
          deliveryTimeAr: ov.deliveryTimeAr ?? def.deliveryTimeAr,
          requiresServerZone: isCredGame ? true : ov.requiresServerZone,
          idPlaceholderAr:
            isCredGame && (!ov.idPlaceholderAr || ov.idPlaceholderAr.includes('Player ID'))
              ? def.idPlaceholderAr
              : (ov.idPlaceholderAr ?? def.idPlaceholderAr),
          zonePlaceholderAr:
            isCredGame && (!ov.zonePlaceholderAr || ov.zonePlaceholderAr.includes('Zone ID'))
              ? def.zonePlaceholderAr
              : (ov.zonePlaceholderAr ?? def.zonePlaceholderAr),
          imageData: ov.imageData ?? def.imageData,
          packages: mergePackages(def.id, def.packages)
        });
        gameRemoteMap.delete(def.id);
      } else {
        mergedGames.push({
          ...def,
          packages: mergePackages(def.id, def.packages)
        });
      }
    }

    gameRemoteMap.forEach((r) => {
      if (!r.active) return;
      mergedGames.push({
        id: r.id,
        nameAr: r.titleAr,
        nameEn: r.nameEn ?? r.titleAr,
        currencyNameAr: r.currencyNameAr ?? 'شحن مباشر',
        deliveryTimeAr: r.deliveryTimeAr ?? 'شحن فوري عبر ID',
        requiresServerZone: r.requiresServerZone,
        idPlaceholderAr: r.idPlaceholderAr ?? 'أدخل معرّف اللاعب (Player ID)',
        zonePlaceholderAr: r.zonePlaceholderAr ?? 'معرف السيرفر (Zone ID)',
        accentColor: '#22D3EE',
        imageData: r.imageData,
        packages: mergePackages(r.id, [])
      });
    });

    return mergedGames;
  }, [remoteCatalogItems]);

  // Keep selectedGameId valid
  useEffect(() => {
    if (games.length > 0 && !games.some((g) => g.id === selectedGameId)) {
      setSelectedGameId(games[0].id);
    }
  }, [games, selectedGameId]);

  const flashOffers = useMemo<FlashOfferDeal[]>(() => {
    const dedicated = remoteCatalogItems
      .filter((i) => i.itemKind === 'flash_offer' && i.active)
      .map((r) => ({
        id: r.id,
        titleAr: r.titleAr,
        subtitleAr: r.subtitleAr ?? 'عرض خاص لفترة محدودة',
        descriptionAr: r.descriptionAr ?? r.subtitleAr ?? 'عرض خاص من متجر 4R',
        categoryKey: r.categoryKey ?? StoreCategory.ALL,
        priceEgp: r.priceEgp,
        originalPriceEgp: r.originalPriceEgp,
        badgeAr: r.badgeAr ?? 'عرض خاص',
        imageData: r.imageData,
        accentColor: '#F59E0B',
        isFromFlashCatalog: true
      }));

    if (dedicated.length > 0) return dedicated;

    return accessories
      .filter((a) => a.featuredDeal || (a.originalPriceEgp && a.originalPriceEgp > a.priceEgp))
      .slice(0, 6)
      .map((a) => ({
        id: a.id,
        titleAr: a.titleAr,
        subtitleAr: a.subtitleAr,
        descriptionAr: a.descriptionAr,
        categoryKey: a.categoryKey,
        priceEgp: a.priceEgp,
        originalPriceEgp: a.originalPriceEgp,
        badgeAr: a.badgeAr,
        imageData: a.imageData,
        imageUrl: a.imageUrl,
        accentColor: a.accentColor,
        isFromFlashCatalog: false
      }));
  }, [remoteCatalogItems, accessories]);

  const uiSlots = useMemo<Record<string, RemoteCatalogItem>>(() => {
    const map: Record<string, RemoteCatalogItem> = {};
    remoteCatalogItems
      .filter((i) => i.itemKind === 'ui_banner' && i.active)
      .forEach((i) => {
        if (i.id === StoreUiSlots.STORE_LOGO && i.titleAr !== 'شعار المتجر الرسمي 4R') {
          return;
        }
        map[i.id] = i;
      });
    return map;
  }, [remoteCatalogItems]);

  const availablePromoRules = useMemo<PromoRule[]>(() => {
    const disabledDefaults = new Set(
      (storeSettingsRaw.disabledDefaultPromos ?? []).map((c) => c.trim().toUpperCase())
    );
    const map = new Map<string, PromoRule>();
    StoreConfig.PROMO_RULES.forEach((r) => {
      const code = r.code.toUpperCase();
      if (!disabledDefaults.has(code)) {
        map.set(code, r);
      }
    });
    storePromos.forEach((p) => {
      const code = p.code.trim().toUpperCase();
      if (!p.active) {
        map.delete(code);
      } else {
        const rule = promoCodeToRule(p);
        map.set(rule.code, rule);
      }
    });
    promoCodesV2.forEach((p) => {
      const code = p.code.trim().toUpperCase();
      const exhausted = p.maxUses > 0 && p.usedCount >= p.maxUses;
      const ownedByOther = Boolean(
        p.assignedToUserId && (!currentUser || p.assignedToUserId !== currentUser.uid)
      );
      if (!p.isActive || exhausted || ownedByOther) {
        map.delete(code);
      } else {
        const rule = promoCodeV2ToRule(p);
        map.set(rule.code, rule);
      }
    });
    return Array.from(map.values());
  }, [storeSettingsRaw.disabledDefaultPromos, storePromos, promoCodesV2, currentUser]);

  const activeAnnouncements = useMemo(
    () => storeAnnouncements.filter((a) => a.active),
    [storeAnnouncements]
  );

  const unreadAnnouncementsCount = useMemo(
    () =>
      activeAnnouncements.filter((a) => !seenAnnouncementIds.has(a.id)).length +
      userNotifications.filter((n) => !n.isRead).length,
    [activeAnnouncements, seenAnnouncementIds, userNotifications]
  );

  const markUserNotificationRead = useCallback(
    async (notificationId: string) => {
      if (!currentUser) return;
      await storeRepository.markUserNotificationRead(currentUser.uid, notificationId);
    },
    [currentUser]
  );

  const markAllAnnouncementsSeen = useCallback(() => {
    const next = new Set(seenAnnouncementIds);
    activeAnnouncements.forEach((a) => next.add(a.id));
    setSeenAnnouncementIds(next);
    try {
      localStorage.setItem(SEEN_ANNOUNCEMENTS_KEY, JSON.stringify(Array.from(next)));
    } catch {
      // ignore
    }
    if (currentUser) {
      userNotifications.forEach((n) => {
        if (!n.isRead) {
          void storeRepository.markUserNotificationRead(currentUser.uid, n.id);
        }
      });
    }
  }, [activeAnnouncements, seenAnnouncementIds, currentUser, userNotifications]);

  const cartItems = isSignedIn ? userCartItems : guestCartItems;
  const cartTotalUnits = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.quantity, 0),
    [cartItems]
  );
  const cartSubtotal = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0),
    [cartItems]
  );
  const cartHasPhysicalItems = useMemo(
    () => cartItems.some((c) => c.itemType === CartItemType.ACCESSORY),
    [cartItems]
  );
  const cartHasTopUpItems = useMemo(
    () => cartItems.some((c) => c.itemType === CartItemType.TOPUP),
    [cartItems]
  );

  const appliedPromoRule = useMemo(() => {
    if (!appliedPromoCode) return null;
    const rule = availablePromoRules.find((r) => r.code === appliedPromoCode);
    if (!rule) return null;
    if (cartSubtotal < rule.minOrderEgp) return null;
    return rule;
  }, [appliedPromoCode, availablePromoRules, cartSubtotal]);

  const promoDiscount = useMemo(() => {
    if (!appliedPromoRule || cartSubtotal <= 0) return 0;
    if (appliedPromoRule.fixedDiscountEgp > 0) {
      return Math.min(cartSubtotal, appliedPromoRule.fixedDiscountEgp);
    }
    const pct = cartSubtotal * appliedPromoRule.percentDiscount;
    return Math.min(cartSubtotal, Math.min(appliedPromoRule.maxDiscountEgp, Math.round(pct)));
  }, [appliedPromoRule, cartSubtotal]);

  const shippingFee = useMemo(() => {
    if (cartItems.length === 0 || !cartHasPhysicalItems) return 0;
    if (cartSubtotal >= storeSettings.freeShippingThresholdEgp) return 0;
    return storeSettings.shippingFeeEgp;
  }, [cartItems.length, cartHasPhysicalItems, cartSubtotal, storeSettings]);

  const cartTotal = Math.max(0, cartSubtotal - promoDiscount + shippingFee);

  const favoriteProducts = useMemo(
    () => accessories.filter((a) => favoriteIds.has(a.id)),
    [accessories, favoriteIds]
  );

  const promptGuestSignIn = useCallback((reason: string) => {
    setGuestSignInReason(reason);
  }, []);

  const dismissGuestSignIn = useCallback(() => {
    setGuestSignInReason(null);
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      setGuestSignInReason(null);
      setAuthError(null);
      showMessage('أهلاً بك في 4R ONLINE!');
    } catch (err) {
      const friendly = formatAuthErrorAr(err);
      if (friendly) {
        setAuthError(friendly);
        showMessage(friendly);
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [isSigningIn, showMessage]);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setDeveloperStudioOpen(false);
    setIsDeveloperUnlocked(false);
    showMessage('تم تسجيل الخروج بنجاح');
  }, [showMessage]);

  const updateUserProfileSelf = useCallback(
    async (params: {
      name: string;
      phone: string;
      referredBy?: string | null;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) {
        return { ok: false, error: 'يرجى تسجيل الدخول أولاً' };
      }
      const cleanName = params.name.trim();
      const cleanPhone = params.phone.trim();
      const cleanRef = params.referredBy?.trim().toUpperCase() || '';

      if (cleanName.length < 2) {
        return { ok: false, error: 'أدخل الاسم بشكل صحيح (حرفان على الأقل)' };
      }
      if (cleanPhone.length > 0 && (cleanPhone.length < 6 || cleanPhone.length > 25)) {
        return { ok: false, error: 'أدخل رقم هاتف صحيح' };
      }
      if (
        cleanRef &&
        userProfile?.referralCode &&
        cleanRef === userProfile.referralCode.trim().toUpperCase()
      ) {
        return { ok: false, error: 'لا يمكنك استخدام كود الدعوة الخاص بك' };
      }

      try {
        await storeRepository.updateUserProfileSelf({
          uid: currentUser.uid,
          name: cleanName,
          phone: cleanPhone,
          referredBy: params.referredBy !== undefined ? cleanRef : undefined
        });
        showMessage('تم تحديث بيانات الحساب بنجاح');
        return { ok: true };
      } catch {
        return { ok: false, error: 'تعذر حفظ البيانات، حاول مرة أخرى' };
      }
    },
    [currentUser, userProfile?.referralCode, showMessage]
  );

  const redeemReward = useCallback(
    async (reward: RewardItem): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) {
        promptGuestSignIn('سجّل دخولك أولاً لاسترداد النقاط والحصول على الهدايا وأكواد الخصم.');
        return { ok: false, error: 'يرجى تسجيل الدخول أولاً' };
      }
      if (!userProfile) {
        return { ok: false, error: 'جاري تحميل بيانات نقاطك، أعد المحاولة بعد لحظة' };
      }
      if (!reward.isActive) {
        return { ok: false, error: 'هذه المكافأة غير متاحة حالياً' };
      }
      if (availablePoints < reward.requiredPoints) {
        const missing = reward.requiredPoints - availablePoints;
        return {
          ok: false,
          error: `رصيدك المتاح غير كافٍ — ينقصك ${missing} نقطة لاسترداد هذه المكافأة`
        };
      }
      try {
        await storeRepository.createRedemptionRequest({
          user: userProfile,
          reward
        });
        showMessage(
          reward.type === 'promo_code'
            ? 'تم إرسال طلب استبدال النقاط! سيصلك كود الخصم هنا فور مراجعة الإدارة.'
            : 'تم إرسال طلب استرداد المكافأة للإدارة بنجاح!'
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'تعذر إرسال طلب الاسترداد، حاول مرة أخرى' };
      }
    },
    [currentUser, userProfile, availablePoints, promptGuestSignIn, showMessage]
  );

  const addAccessoryToCart = useCallback(
    async (product: ProductItem, quantity = 1) => {
      if (currentUser) {
        await storeRepository.addOrIncrementCartItem({
          uid: currentUser.uid,
          productId: product.id,
          title: product.titleAr,
          itemType: CartItemType.ACCESSORY,
          unitPrice: product.priceEgp,
          quantityDelta: quantity
        });
      } else {
        setGuestCartItems((prev) => {
          const idx = prev.findIndex(
            (i) => i.productId === product.id && i.itemType === CartItemType.ACCESSORY
          );
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = { ...copy[idx], quantity: Math.min(20, copy[idx].quantity + quantity) };
            return copy;
          }
          return [
            {
              id: `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              userId: 'guest',
              productId: product.id,
              title: product.titleAr,
              itemType: CartItemType.ACCESSORY,
              unitPrice: product.priceEgp,
              quantity: Math.min(20, Math.max(1, quantity))
            },
            ...prev
          ];
        });
      }
      showMessage(`تمت إضافة "${product.titleAr}" إلى السلة`);
    },
    [currentUser, showMessage]
  );

  const addFlashOfferToCart = useCallback(
    async (offer: FlashOfferDeal) => {
      if (currentUser) {
        await storeRepository.addOrIncrementCartItem({
          uid: currentUser.uid,
          productId: offer.id,
          title: offer.titleAr,
          itemType: CartItemType.ACCESSORY,
          unitPrice: offer.priceEgp,
          quantityDelta: 1
        });
      } else {
        setGuestCartItems((prev) => {
          const idx = prev.findIndex((i) => i.productId === offer.id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = { ...copy[idx], quantity: Math.min(20, copy[idx].quantity + 1) };
            return copy;
          }
          return [
            {
              id: `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              userId: 'guest',
              productId: offer.id,
              title: offer.titleAr,
              itemType: CartItemType.ACCESSORY,
              unitPrice: offer.priceEgp,
              quantity: 1
            },
            ...prev
          ];
        });
      }
      showMessage(`تمت إضافة عرض "${offer.titleAr}" إلى السلة`);
    },
    [currentUser, showMessage]
  );

  const addTopUpToCart = useCallback(
    async ({
      game,
      pkg,
      playerId,
      serverZone,
      saveAccount
    }: {
      game: GameTopUpTitle;
      pkg: TopUpPackage;
      playerId: string;
      serverZone?: string;
      saveAccount?: boolean;
    }): Promise<boolean> => {
      const cleanPlayer = playerId.trim();
      const cleanZone = serverZone?.trim() || '';
      const isCredGame = isCredentialTopUpGame(game.id);
      if (cleanPlayer.length < 2) {
        showMessage(
          isCredGame
            ? 'أدخل اسم المستخدم في Roblox بشكل صحيح'
            : 'أدخل معرّف اللاعب (Player ID) بشكل صحيح'
        );
        return false;
      }
      if (game.requiresServerZone && !cleanZone) {
        showMessage(
          isCredGame ? 'أدخل كلمة مرور حساب Roblox' : 'أدخل رقم السيرفر (Zone ID) لهذه اللعبة'
        );
        return false;
      }

      if (currentUser) {
        await storeRepository.addOrIncrementCartItem({
          uid: currentUser.uid,
          productId: pkg.id,
          title: `${game.nameAr} — ${pkg.label}`,
          itemType: CartItemType.TOPUP,
          unitPrice: pkg.priceEgp,
          quantityDelta: 1,
          packageLabel: pkg.label,
          playerId: cleanPlayer,
          serverZone: cleanZone || null
        });
        if (saveAccount) {
          await storeRepository.saveGameAccount({
            uid: currentUser.uid,
            gameId: game.id,
            gameName: game.nameAr,
            playerId: cleanPlayer,
            serverZone: cleanZone || null
          });
        }
      } else {
        setGuestCartItems((prev) => [
          {
            id: `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            userId: 'guest',
            productId: pkg.id,
            title: `${game.nameAr} — ${pkg.label}`,
            itemType: CartItemType.TOPUP,
            unitPrice: pkg.priceEgp,
            quantity: 1,
            packageLabel: pkg.label,
            playerId: cleanPlayer,
            serverZone: cleanZone || null
          },
          ...prev
        ]);
      }
      showMessage(`تمت إضافة شحن ${game.nameAr} (${pkg.label}) إلى السلة`);
      return true;
    },
    [currentUser, showMessage]
  );

  const updateCartQty = useCallback(
    async (item: CartItem, delta: number) => {
      const next = item.quantity + delta;
      if (currentUser) {
        await storeRepository.updateCartItemQuantity(currentUser.uid, item.id, next);
      } else {
        setGuestCartItems((prev) =>
          next <= 0
            ? prev.filter((i) => i.id !== item.id)
            : prev.map((i) => (i.id === item.id ? { ...i, quantity: Math.min(20, next) } : i))
        );
      }
    },
    [currentUser]
  );

  const removeCartItem = useCallback(
    async (item: CartItem) => {
      if (currentUser) {
        await storeRepository.removeCartItem(currentUser.uid, item.id);
      } else {
        setGuestCartItems((prev) => prev.filter((i) => i.id !== item.id));
      }
    },
    [currentUser]
  );

  const applyPromoCode = useCallback(
    (rawCode: string) => {
      const clean = rawCode.trim().toUpperCase();
      if (!clean) return;
      const rule = availablePromoRules.find((r) => r.code === clean);
      if (!rule) {
        showMessage('كود الخصم غير صالح أو منتهي');
        return;
      }
      if (cartSubtotal < rule.minOrderEgp) {
        showMessage(`الحد الأدنى لتفعيل هذا الكود هو ${rule.minOrderEgp} ج.م`);
        return;
      }
      setAppliedPromoCode(rule.code);
      showMessage(`تم تفعيل كود ${rule.code}: ${rule.descriptionAr}`);
    },
    [availablePromoRules, cartSubtotal, showMessage]
  );

  const clearPromoCode = useCallback(() => {
    setAppliedPromoCode(null);
  }, []);

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!currentUser) {
        promptGuestSignIn('سجّل دخولك لحفظ المنتجات المفضلة في حسابك.');
        return;
      }
      const isFav = favoriteIds.has(productId);
      try {
        await storeRepository.toggleFavorite(currentUser.uid, productId, isFav);
        showMessage(isFav ? 'تمت الإزالة من المفضلة' : 'تمت الإضافة إلى المفضلة');
      } catch {
        showMessage('تعذر تحديث المفضلة، حاول مرة أخرى');
      }
    },
    [currentUser, favoriteIds, promptGuestSignIn, showMessage]
  );

  const saveGameAccount = useCallback(
    async (params: {
      gameId: string;
      gameName: string;
      playerId: string;
      serverZone?: string;
      nickname?: string;
    }): Promise<boolean> => {
      if (!currentUser) {
        promptGuestSignIn('سجّل دخولك لحفظ معرفات الألعاب في حسابك.');
        return false;
      }
      const isCredGame = isCredentialTopUpGame(params.gameId);
      if (params.playerId.trim().length < 2) {
        showMessage(isCredGame ? 'أدخل اسم المستخدم في Roblox بشكل صحيح' : 'أدخل معرّف اللاعب بشكل صحيح');
        return false;
      }
      if (isCredGame && (!params.serverZone || params.serverZone.trim().length < 2)) {
        showMessage('أدخل كلمة مرور حساب Roblox بشكل صحيح');
        return false;
      }
      try {
        await storeRepository.saveGameAccount({
          uid: currentUser.uid,
          ...params
        });
        showMessage('تم حفظ حساب اللعبة بنجاح');
        return true;
      } catch {
        showMessage('تعذر حفظ حساب اللعبة، حاول مرة أخرى');
        return false;
      }
    },
    [currentUser, promptGuestSignIn, showMessage]
  );

  const deleteGameAccount = useCallback(
    async (accountId: string) => {
      if (!currentUser) return;
      try {
        await storeRepository.deleteGameAccount(currentUser.uid, accountId);
        showMessage('تم حذف الحساب المحفوظ');
      } catch {
        showMessage('تعذر حذف الحساب، حاول مرة أخرى');
      }
    },
    [currentUser, showMessage]
  );

  const submitOrder = useCallback(
    async (params: {
      paymentMethod: PaymentMethod;
      pickupBranchId?: StoreBranchId | null;
      payerPhone: string;
      transferredAmountRaw: string;
      recipientName: string;
      phone: string;
      address: string;
    }): Promise<{ ok: boolean; error?: string; orderNumber?: string }> => {
      if (!currentUser) {
        promptGuestSignIn('سجّل دخولك أولاً لإتمام الطلب ومتابعة حالته.');
        return { ok: false, error: 'يرجى تسجيل الدخول أولاً' };
      }
      if (cartItems.length === 0) {
        return { ok: false, error: 'السلة فارغة' };
      }
      const {
        paymentMethod,
        pickupBranchId,
        payerPhone,
        transferredAmountRaw,
        recipientName,
        phone,
        address
      } = params;

      if (paymentMethod === PaymentMethod.CASH && cartHasTopUpItems) {
        return { ok: false, error: 'الدفع عند الاستلام غير متاح لطلبات شحن الألعاب الرقمية.' };
      }

      const isBranchPickup = paymentMethod === PaymentMethod.BRANCH_PICKUP;
      const selectedBranch = isBranchPickup
        ? STORE_PICKUP_BRANCHES.find((b) => b.id === pickupBranchId) ?? null
        : null;

      if (isBranchPickup && !selectedBranch) {
        return {
          ok: false,
          error: 'اختر فرع الاستلام (فرع ميامي الجديدة اسكوت أو فرع الفلكي)'
        };
      }

      const effectiveShippingFee = isBranchPickup ? 0 : shippingFee;
      const effectiveTotal = Math.max(0, cartSubtotal - promoDiscount + effectiveShippingFee);

      let cleanPayerPhone: string | null = null;
      let parsedTransferred: number | null = null;

      if (paymentMethod === PaymentMethod.VODAFONE_CASH || paymentMethod === PaymentMethod.INSTAPAY) {
        if (paymentMethod === PaymentMethod.VODAFONE_CASH) {
          if (!StoreConfig.isValidEgyptianMobile(payerPhone)) {
            return { ok: false, error: 'أدخل رقم فودافون كاش مصري صحيح (01xxxxxxxxx)' };
          }
          cleanPayerPhone = StoreConfig.normalizeEgyptianPhone(payerPhone);
        } else {
          if (!StoreConfig.isValidInstaPaySender(payerPhone)) {
            return { ok: false, error: 'أدخل رقم الموبايل أو حساب إنستاباي (name@instapay) بشكل صحيح' };
          }
          cleanPayerPhone = StoreConfig.normalizeDigits(payerPhone).trim();
        }
        const amt = Number(StoreConfig.normalizeDigits(transferredAmountRaw));
        if (!Number.isFinite(amt) || amt < effectiveTotal) {
          return {
            ok: false,
            error: `المبلغ المحوّل يجب أن يساوي أو يزيد عن إجمالي الطلب (${Math.round(effectiveTotal)} ج.م)`
          };
        }
        parsedTransferred = amt;
      }

      if (isBranchPickup) {
        if (recipientName.trim().length < 2) {
          return { ok: false, error: 'أدخل اسم المستلم للاستلام من الفرع' };
        }
        if (!StoreConfig.isValidEgyptianMobile(phone)) {
          return { ok: false, error: 'أدخل رقم موبايل مصري صحيح للتواصل (01xxxxxxxxx)' };
        }
      } else if (cartHasPhysicalItems) {
        if (recipientName.trim().length < 2) {
          return { ok: false, error: 'أدخل اسم المستلم للتوصيل' };
        }
        if (!StoreConfig.isValidEgyptianMobile(phone)) {
          return { ok: false, error: 'أدخل رقم موبايل مصري صحيح للتواصل (01xxxxxxxxx)' };
        }
        if (address.trim().length < 5) {
          return { ok: false, error: 'أدخل عنوان التوصيل بالتفصيل' };
        }
      }

      try {
        const fallbackPhone = userProfile?.phone?.trim() || null;
        const resolvedRecipient =
          isBranchPickup || cartHasPhysicalItems ? recipientName.trim() : null;
        const resolvedPhone =
          isBranchPickup || cartHasPhysicalItems
            ? StoreConfig.normalizeEgyptianPhone(phone)
            : fallbackPhone;
        const resolvedAddress = isBranchPickup
          ? selectedBranch!.fullLabelAr
          : cartHasPhysicalItems
            ? address.trim()
            : null;

        const orderNumber = await storeRepository.submitOrderAndClearCart({
          uid: currentUser.uid,
          cartItems,
          paymentMethod,
          subtotal: cartSubtotal,
          discount: promoDiscount,
          shippingFee: effectiveShippingFee,
          totalAmount: effectiveTotal,
          payerPhone: cleanPayerPhone,
          transferredAmount: parsedTransferred,
          customerEmail: currentUser.email,
          userName: userProfile?.name || currentUser.displayName || null,
          recipientName: resolvedRecipient,
          phone: resolvedPhone,
          shippingAddress: resolvedAddress,
          pickupBranch: selectedBranch?.labelAr ?? null,
          appliedPromoCode: appliedPromoRule?.code ?? null
        });
        setAppliedPromoCode(null);
        showMessage(`تم إرسال طلبك ${orderNumber} بنجاح!`);
        return { ok: true, orderNumber };
      } catch {
        return { ok: false, error: 'حدث خطأ أثناء إرسال الطلب، حاول مرة أخرى' };
      }
    },
    [
      currentUser,
      userProfile?.name,
      userProfile?.phone,
      cartItems,
      cartHasTopUpItems,
      cartHasPhysicalItems,
      cartSubtotal,
      promoDiscount,
      shippingFee,
      cartTotal,
      appliedPromoRule?.code,
      promptGuestSignIn,
      showMessage
    ]
  );

  const cancelCustomerOrder = useCallback(
    async (orderId: string) => {
      if (!currentUser) return;
      try {
        await storeRepository.cancelOrderByCustomer(currentUser.uid, orderId);
        showMessage('تم إلغاء الطلب');
      } catch {
        showMessage('تعذر إلغاء الطلب، حاول مرة أخرى');
      }
    },
    [currentUser, showMessage]
  );

  const openTicketChat = useCallback((ticket: SupportTicket, adminMode: boolean) => {
    setActiveTicketForChat(ticket);
    setActiveTicketIsAdminMode(adminMode);
    void storeRepository.markTicketRead(ticket, adminMode);
  }, []);

  const closeTicketChat = useCallback(() => {
    setActiveTicketForChat(null);
  }, []);

  const createOrderTicket = useCallback(
    async (order: StoreOrder, subject: string, message: string): Promise<boolean> => {
      if (!currentUser) return false;
      if (subject.trim().length < 2 || message.trim().length < 2) {
        showMessage('أدخل عنوان التذكرة والرسالة');
        return false;
      }
      try {
        await storeRepository.createTicketForOrder({
          uid: currentUser.uid,
          order,
          subject,
          initialMessage: message,
          customerEmail: currentUser.email,
          customerName: userProfile?.name || currentUser.displayName || currentUser.email
        });
        showMessage('تم فتح التذكرة وإرسالها للإدارة');
        return true;
      } catch {
        showMessage('تعذر إرسال التذكرة، حاول مرة أخرى');
        return false;
      }
    },
    [currentUser, userProfile?.name, showMessage]
  );

  const createGeneralSupportTicket = useCallback(
    async (subject: string, message: string): Promise<boolean> => {
      if (!currentUser) {
        promptGuestSignIn('سجّل دخولك للتواصل المباشر مع خدمة عملاء 4R.');
        return false;
      }
      if (subject.trim().length < 2 || message.trim().length < 2) {
        showMessage('أدخل عنوان الرسالة وتفاصيل استفسارك');
        return false;
      }
      try {
        await storeRepository.createGeneralSupportTicket({
          uid: currentUser.uid,
          subject,
          initialMessage: message,
          customerEmail: currentUser.email,
          customerName: userProfile?.name || currentUser.displayName || currentUser.email
        });
        showMessage('تم إرسال رسالتك إلى خدمة العملاء بنجاح');
        return true;
      } catch {
        showMessage('تعذر إرسال الرسالة، حاول مرة أخرى');
        return false;
      }
    },
    [currentUser, userProfile?.name, promptGuestSignIn, showMessage]
  );

  const sendChatMessage = useCallback(
    async (body: string): Promise<boolean> => {
      if (!currentUser || !activeTicketForChat || !body.trim()) return false;
      const role = activeTicketIsAdminMode ? TicketSenderRole.ADMIN : TicketSenderRole.CUSTOMER;
      const name = activeTicketIsAdminMode
        ? 'إدارة 4R ONLINE'
        : userProfile?.name || currentUser.displayName || currentUser.email || 'عميل 4R';
      try {
        await storeRepository.sendTicketMessage({
          customerUid: activeTicketForChat.userId,
          ticketId: activeTicketForChat.id,
          senderUid: currentUser.uid,
          senderRole: role,
          senderName: name,
          body,
          ticketSubject: activeTicketForChat.subject
        });
        return true;
      } catch {
        showMessage('تعذر إرسال الرسالة، حاول مرة أخرى');
        return false;
      }
    },
    [currentUser, activeTicketForChat, activeTicketIsAdminMode, userProfile?.name, showMessage]
  );

  const updateTicketStatus = useCallback(
    async (ticket: SupportTicket, status: TicketStatus) => {
      try {
        await storeRepository.updateTicketStatus(ticket.userId, ticket.id, ticket, status);
        showMessage(status === TicketStatus.CLOSED ? 'تم إغلاق التذكرة' : 'تمت إعادة فتح التذكرة');
      } catch {
        showMessage('تعذر تحديث حالة التذكرة، حاول مرة أخرى');
      }
    },
    [showMessage]
  );

  const submitWarrantyRequest = useCallback(
    async (params: {
      orderId?: string | null;
      orderNumber: string;
      purchaseTimestampMillis?: number | null;
      productId: string;
      productTitle: string;
      customerPhone: string;
      issueDescription: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) {
        promptGuestSignIn('سجّل دخولك لتقديم طلب استبدال ضمان.');
        return { ok: false, error: 'سجّل الدخول أولاً' };
      }
      if (params.orderNumber.trim().length < 3) {
        return { ok: false, error: 'أدخل رقم الطلب بشكل صحيح' };
      }
      if (!StoreConfig.isValidEgyptianMobile(params.customerPhone)) {
        return { ok: false, error: 'أدخل رقم موبايل مصري صحيح للتواصل (01xxxxxxxxx)' };
      }
      if (params.issueDescription.trim().length < 5) {
        return { ok: false, error: 'اشرح سبب طلب الاستبدال أو العيب في 5 أحرف على الأقل' };
      }
      try {
        await storeRepository.submitWarrantyReplacement({
          uid: currentUser.uid,
          orderId: params.orderId,
          orderNumber: params.orderNumber,
          purchaseTimestampMillis: params.purchaseTimestampMillis,
          productId: params.productId,
          productTitle: params.productTitle,
          customerEmail: currentUser.email,
          customerPhone: StoreConfig.normalizeEgyptianPhone(params.customerPhone),
          issueDescription: params.issueDescription
        });
        showMessage('تم إرسال طلب الاستبدال بالضمان للمراجعة');
        return { ok: true };
      } catch {
        return { ok: false, error: 'تعذر إرسال طلب الضمان، حاول مرة أخرى' };
      }
    },
    [currentUser, promptGuestSignIn, showMessage]
  );

  const submitProductReview = useCallback(
    async (params: {
      productId: string;
      rating: number;
      comment: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) {
        promptGuestSignIn('سجّل دخولك أولاً لتقييم المنتج وإضافة تعليقك.');
        return { ok: false, error: 'يرجى تسجيل الدخول أولاً' };
      }
      const cleanRating = Math.round(params.rating);
      if (!Number.isFinite(cleanRating) || cleanRating < 1 || cleanRating > 5) {
        return { ok: false, error: 'اختر تقييم من 1 إلى 5 نجوم' };
      }
      const cleanComment = params.comment.trim();
      if (cleanComment.length > 500) {
        return { ok: false, error: 'الحد الأقصى للتعليق 500 حرف' };
      }
      try {
        await storeRepository.saveProductReview({
          productId: params.productId,
          userId: currentUser.uid,
          userName: userProfile?.name || currentUser.displayName || 'عميل 4R ONLINE',
          rating: cleanRating,
          comment: cleanComment
        });
        showMessage('تم حفظ تقييمك للمنتج بنجاح');
        return { ok: true };
      } catch {
        return { ok: false, error: 'تعذر حفظ التقييم، حاول مرة أخرى' };
      }
    },
    [currentUser, userProfile?.name, promptGuestSignIn, showMessage]
  );

  const removeProductReviewCommentAdmin = useCallback(
    async (reviewId: string) => {
      if (!isAdminUser) return;
      try {
        await storeRepository.clearProductReviewCommentAdmin(reviewId);
        showMessage('تم مسح الكومنت مع الإبقاء على التقييم');
      } catch {
        showMessage('تعذر مسح الكومنت');
      }
    },
    [isAdminUser, showMessage]
  );

  const deleteProductReview = useCallback(
    async (reviewId: string) => {
      if (!currentUser) return;
      try {
        await storeRepository.deleteProductReview(reviewId);
        showMessage('تم حذف التقييم بنجاح');
      } catch {
        showMessage('تعذر حذف التقييم');
      }
    },
    [currentUser, showMessage]
  );

  const openDeveloperStudio = useCallback(
    (tab?: DeveloperTab) => {
      if (!isAdminUser) return;
      if (tab) setDeveloperStudioTab(tab);
      setDeveloperStudioOpen(true);
    },
    [isAdminUser]
  );

  const closeDeveloperStudio = useCallback(() => {
    setDeveloperStudioOpen(false);
  }, []);

  const lockDeveloperStudio = useCallback(() => {
    setIsDeveloperUnlocked(false);
    setDeveloperStudioOpen(false);
  }, []);

  const unlockDeveloperStudio = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!developerAuthRecord) {
        return { ok: false, error: 'لم يتم إعداد حساب المطور بعد' };
      }
      if (username.trim() !== developerAuthRecord.username.trim()) {
        return { ok: false, error: 'اسم المستخدم غير صحيح' };
      }
      const computed = await sha256WithSaltHex(password, developerAuthRecord.salt);
      if (computed !== developerAuthRecord.passwordHash) {
        return { ok: false, error: 'كلمة المرور غير صحيحة' };
      }
      setIsDeveloperUnlocked(true);
      return { ok: true };
    },
    [developerAuthRecord]
  );

  const setupOrChangeDeveloperAuth = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanUser = username.trim();
      if (cleanUser.length < 2 || cleanUser.length > 50) {
        return { ok: false, error: 'اسم المستخدم يجب أن يكون بين ٢ و ٥٠ حرف' };
      }
      if (password.length < 6) {
        return { ok: false, error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' };
      }
      try {
        const salt = generateSaltHex(16);
        const passwordHash = await sha256WithSaltHex(password, salt);
        await storeRepository.saveDeveloperAuth({
          username: cleanUser,
          passwordHash,
          salt
        });
        setIsDeveloperUnlocked(true);
        showMessage('تم حفظ بيانات دخول استوديو المطور');
        return { ok: true };
      } catch {
        return { ok: false, error: 'تعذر حفظ بيانات المطور، تحقق من الاتصال' };
      }
    },
    [showMessage]
  );

  // Also check if order confirmation from ticket dialog exists
  void OrderStatus;

  const value = useMemo<StoreContextValue>(
    () => ({
      currentUser,
      authReady,
      isSignedIn,
      isSigningIn,
      authError,
      isAdminUser,
      isDarkTheme,
      toggleTheme,
      activeTab,
      setActiveTab,
      selectedCategoryKey,
      setSelectedCategoryKey,
      searchQuery,
      setSearchQuery,
      selectedGameId,
      setSelectedGameId,
      developerStudioOpen,
      developerStudioTab,
      setDeveloperStudioTab,
      openDeveloperStudio,
      closeDeveloperStudio,
      announcementsSheetOpen,
      setAnnouncementsSheetOpen,
      guestSignInReason,
      promptGuestSignIn,
      dismissGuestSignIn,
      storeSettings,
      appDownloadUrl,
      remoteCatalogItems,
      storePromos,
      promoCodesV2,
      rewards,
      storeAnnouncements,
      activeAnnouncements,
      userNotifications,
      unreadAnnouncementsCount,
      markAllAnnouncementsSeen,
      markUserNotificationRead,
      accessories,
      filteredAccessories,
      productReviews,
      games,
      flashOffers,
      uiSlots,
      availablePromoRules,
      cartItems,
      cartTotalUnits,
      cartSubtotal,
      appliedPromoCode,
      appliedPromoRule,
      promoDiscount,
      shippingFee,
      cartTotal,
      cartHasPhysicalItems,
      cartHasTopUpItems,
      userProfile,
      availablePoints,
      pendingRedemptionPoints,
      redemptionRequests,
      orders,
      savedAccounts,
      favoriteIds,
      favoriteProducts,
      tickets,
      warrantyRequests,
      developerAuthRecord,
      isDeveloperUnlocked,
      adminOrders,
      adminTickets,
      adminWarrantyRequests,
      adminUsers,
      adminRedemptionRequests,
      adminSyncStatus,
      activeTicketForChat,
      activeTicketIsAdminMode,
      activeTicketMessages,
      openTicketChat,
      closeTicketChat,
      snackbarMessage,
      showMessage,
      clearMessage,
      handleGoogleSignIn,
      handleSignOut,
      updateUserProfileSelf,
      redeemReward,
      addAccessoryToCart,
      addFlashOfferToCart,
      addTopUpToCart,
      updateCartQty,
      removeCartItem,
      applyPromoCode,
      clearPromoCode,
      toggleFavorite,
      saveGameAccount,
      deleteGameAccount,
      submitOrder,
      cancelCustomerOrder,
      createOrderTicket,
      createGeneralSupportTicket,
      sendChatMessage,
      updateTicketStatus,
      submitWarrantyRequest,
      submitProductReview,
      removeProductReviewCommentAdmin,
      deleteProductReview,
      unlockDeveloperStudio,
      setupOrChangeDeveloperAuth,
      lockDeveloperStudio
    }),
    [
      currentUser,
      authReady,
      isSignedIn,
      isSigningIn,
      authError,
      isAdminUser,
      isDarkTheme,
      toggleTheme,
      activeTab,
      selectedCategoryKey,
      searchQuery,
      selectedGameId,
      developerStudioOpen,
      developerStudioTab,
      openDeveloperStudio,
      closeDeveloperStudio,
      announcementsSheetOpen,
      guestSignInReason,
      promptGuestSignIn,
      dismissGuestSignIn,
      storeSettings,
      appDownloadUrl,
      remoteCatalogItems,
      storePromos,
      promoCodesV2,
      rewards,
      storeAnnouncements,
      activeAnnouncements,
      userNotifications,
      unreadAnnouncementsCount,
      markAllAnnouncementsSeen,
      markUserNotificationRead,
      accessories,
      filteredAccessories,
      productReviews,
      games,
      flashOffers,
      uiSlots,
      availablePromoRules,
      cartItems,
      cartTotalUnits,
      cartSubtotal,
      appliedPromoCode,
      appliedPromoRule,
      promoDiscount,
      shippingFee,
      cartTotal,
      cartHasPhysicalItems,
      cartHasTopUpItems,
      userProfile,
      availablePoints,
      pendingRedemptionPoints,
      redemptionRequests,
      orders,
      savedAccounts,
      favoriteIds,
      favoriteProducts,
      tickets,
      warrantyRequests,
      developerAuthRecord,
      isDeveloperUnlocked,
      adminOrders,
      adminTickets,
      adminWarrantyRequests,
      adminUsers,
      adminRedemptionRequests,
      adminSyncStatus,
      activeTicketForChat,
      activeTicketIsAdminMode,
      activeTicketMessages,
      openTicketChat,
      closeTicketChat,
      snackbarMessage,
      showMessage,
      clearMessage,
      handleGoogleSignIn,
      handleSignOut,
      updateUserProfileSelf,
      redeemReward,
      addAccessoryToCart,
      addFlashOfferToCart,
      addTopUpToCart,
      updateCartQty,
      removeCartItem,
      applyPromoCode,
      clearPromoCode,
      toggleFavorite,
      saveGameAccount,
      deleteGameAccount,
      submitOrder,
      cancelCustomerOrder,
      createOrderTicket,
      createGeneralSupportTicket,
      sendChatMessage,
      updateTicketStatus,
      submitWarrantyRequest,
      submitProductReview,
      removeProductReviewCommentAdmin,
      deleteProductReview,
      unlockDeveloperStudio,
      setupOrChangeDeveloperAuth,
      lockDeveloperStudio
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
