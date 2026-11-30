import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  Firestore,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { StoreConfig } from '../config/storeConfig';
import {
  auth,
  db,
  defaultDb,
  handleFirestoreError,
  OperationType,
  PRIMARY_FIRESTORE_DB_ID
} from '../firebase';
import {
  AdminSyncStatus,
  CartItem,
  CartItemType,
  DEFAULT_LIVE_STORE_SETTINGS,
  DeveloperAuthRecord,
  generateRedeemedPromoCode,
  generateReferralCode,
  LiveStoreSettings,
  OrderStatus,
  PaymentMethod,
  PromoCodeV2,
  RedemptionRequest,
  RedemptionStatus,
  RemoteCatalogItem,
  RewardItem,
  SavedGameAccount,
  StoreAnnouncement,
  StoreOrder,
  StorePromoCode,
  SupportTicket,
  TicketMessage,
  TicketSenderRole,
  TicketStatus,
  toTimestampMillis,
  UserDirectNotification,
  UserProfile,
  WarrantyReplacementRequest
} from '../types/store';

function nonEmptyOrUndefined(val: string | null | undefined, maxLen: number): string | undefined {
  const clean = val?.trim();
  if (!clean) return undefined;
  return clean.slice(0, maxLen);
}

function isValidDocId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

function cleanPromoCodeKey(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
}

function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string })?.code ?? '';
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return code === 'permission-denied' || /permission[-_ ]denied|missing or insufficient permissions/i.test(msg);
}

function extractErrorCodeOrMsg(err: unknown): string {
  const code = (err as { code?: string })?.code;
  const msg = err instanceof Error ? err.message : String(err ?? 'unknown');
  return code ? `${code}: ${msg}` : msg;
}

const syncState: AdminSyncStatus = {
  primaryDbId: PRIMARY_FIRESTORE_DB_ID || '(default)',
  bridgeActive: Boolean(defaultDb),
  defaultDbReachable: defaultDb ? null : false,
  defaultDbError: null,
  primaryUsersCount: 0,
  defaultUsersCount: 0,
  primaryOrdersCount: 0,
  defaultOrdersCount: 0,
  listenerErrors: {}
};

const syncListeners = new Set<(status: AdminSyncStatus) => void>();

function emitSyncDiagnostics() {
  const snapshot: AdminSyncStatus = {
    ...syncState,
    listenerErrors: { ...syncState.listenerErrors }
  };
  syncListeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // ignore subscriber failure
    }
  });
}

function updateSyncDiagnostics(patch: Partial<AdminSyncStatus>) {
  Object.assign(syncState, patch);
  emitSyncDiagnostics();
}

function setListenerError(key: string, err: unknown) {
  syncState.listenerErrors[key] = extractErrorCodeOrMsg(err);
  emitSyncDiagnostics();
}

function clearListenerError(key: string) {
  if (key in syncState.listenerErrors) {
    delete syncState.listenerErrors[key];
    emitSyncDiagnostics();
  }
}

function reportListenerError(err: unknown, op: OperationType, path: string): void {
  if (!auth.currentUser && isPermissionDeniedError(err)) {
    return;
  }
  const msg = extractErrorCodeOrMsg(err);
  console.error(`Firestore Listener Error [${op}] ${path}:`, msg);
  setListenerError(path, err);
}

async function mirrorToDefaultDb(label: string, fn: (target: Firestore) => Promise<void>): Promise<void> {
  if (!defaultDb) return;
  try {
    await fn(defaultDb);
    updateSyncDiagnostics({ defaultDbReachable: true, defaultDbError: null });
  } catch (err) {
    const msg = extractErrorCodeOrMsg(err);
    console.warn(`Android (default) mirror skipped for ${label}:`, msg);
    if (isPermissionDeniedError(err)) {
      updateSyncDiagnostics({ defaultDbReachable: false, defaultDbError: msg });
    }
  }
}

function asTimestampOrNull(val: unknown): Timestamp | null {
  if (val && typeof (val as { toMillis?: unknown }).toMillis === 'function') {
    return val as Timestamp;
  }
  const ms = toTimestampMillis(val);
  return ms > 0 ? Timestamp.fromMillis(ms) : null;
}

export const storeRepository = {
  subscribeSyncDiagnostics(onData: (status: AdminSyncStatus) => void): Unsubscribe {
    syncListeners.add(onData);
    onData({
      ...syncState,
      listenerErrors: { ...syncState.listenerErrors }
    });
    return () => {
      syncListeners.delete(onData);
    };
  },

  // --- Public Store Listeners ---
  observeStoreSettings(onData: (settings: LiveStoreSettings) => void): Unsubscribe {
    const path = 'store_settings/main';
    return onSnapshot(
      doc(db, 'store_settings', 'main'),
      (snap) => {
        clearListenerError(path);
        if (!snap.exists()) {
          onData(DEFAULT_LIVE_STORE_SETTINGS);
          return;
        }
        const d = snap.data();
        onData({
          shippingFeeEgp: typeof d.shippingFeeEgp === 'number' ? d.shippingFeeEgp : DEFAULT_LIVE_STORE_SETTINGS.shippingFeeEgp,
          freeShippingThresholdEgp:
            typeof d.freeShippingThresholdEgp === 'number'
              ? d.freeShippingThresholdEgp
              : DEFAULT_LIVE_STORE_SETTINGS.freeShippingThresholdEgp,
          vodafoneCashNumber:
            typeof d.vodafoneCashNumber === 'string' && d.vodafoneCashNumber.trim()
              ? d.vodafoneCashNumber
              : DEFAULT_LIVE_STORE_SETTINGS.vodafoneCashNumber,
          instapayNumber:
            typeof d.instapayNumber === 'string' && d.instapayNumber.trim()
              ? d.instapayNumber
              : DEFAULT_LIVE_STORE_SETTINGS.instapayNumber,
          storeNoticeBanner: typeof d.storeNoticeBanner === 'string' ? d.storeNoticeBanner : null,
          androidAppUrl:
            typeof d.androidAppUrl === 'string' && d.androidAppUrl.trim()
              ? d.androidAppUrl.trim() === StoreConfig.LEGACY_ANDROID_APK_URL
                ? StoreConfig.ANDROID_APK_URL
                : d.androidAppUrl
              : DEFAULT_LIVE_STORE_SETTINGS.androidAppUrl,
          categoryLabels:
            d.categoryLabels && typeof d.categoryLabels === 'object' ? (d.categoryLabels as Record<string, string>) : {},
          customCategories:
            d.customCategories && typeof d.customCategories === 'object' ? (d.customCategories as Record<string, string>) : {},
          disabledDefaultPromos: Array.isArray(d.disabledDefaultPromos)
            ? d.disabledDefaultPromos
                .filter((x): x is string => typeof x === 'string' && x.trim().length >= 2)
                .map((x) => cleanPromoCodeKey(x))
                .filter(Boolean)
            : [],
          updatedAt: d.updatedAt as Timestamp | undefined
        });
      },
      (err) => reportListenerError(err, OperationType.GET, path)
    );
  },

  observeAppConfigGeneral(onData: (appDownloadUrl: string | null) => void): Unsubscribe {
    const path = 'app_config/general';
    return onSnapshot(
      doc(db, 'app_config', 'general'),
      (snap) => {
        clearListenerError(path);
        if (!snap.exists()) {
          onData(null);
          return;
        }
        const raw = snap.data().appDownloadUrl;
        if (typeof raw === 'string' && raw.trim()) {
          onData(
            raw.trim() === StoreConfig.LEGACY_ANDROID_APK_URL
              ? StoreConfig.ANDROID_APK_URL
              : raw.trim()
          );
        } else {
          onData(null);
        }
      },
      (err) => reportListenerError(err, OperationType.GET, path)
    );
  },

  observeRewards(onData: (rewards: RewardItem[]) => void): Unsubscribe {
    const path = 'rewards';
    return onSnapshot(
      collection(db, path),
      (snap) => {
        clearListenerError(path);
        const list: RewardItem[] = snap.docs
          .map((docSnap) => mapRewardDoc(docSnap.id, docSnap.data()))
          .sort((a, b) => a.requiredPoints - b.requiredPoints);
        onData(list);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  observePromoCodesV2(onData: (promos: PromoCodeV2[]) => void): Unsubscribe {
    const path = 'promo_codes';
    return onSnapshot(
      collection(db, path),
      (snap) => {
        clearListenerError(path);
        const list: PromoCodeV2[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            code: String(d.code ?? docSnap.id).toUpperCase(),
            discountPercent: typeof d.discountPercent === 'number' ? d.discountPercent : 10,
            maxUses: typeof d.maxUses === 'number' ? d.maxUses : 0,
            usedCount: typeof d.usedCount === 'number' ? d.usedCount : 0,
            isActive: d.isActive !== false,
            assignedToUserId: d.assignedToUserId ? String(d.assignedToUserId) : null,
            updatedAt: d.updatedAt as Timestamp | undefined
          };
        });
        onData(list);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  observeRemoteCatalog(onData: (items: RemoteCatalogItem[]) => void): Unsubscribe {
    const path = 'store_catalog_items';
    return onSnapshot(
      collection(db, path),
      (snap) => {
        clearListenerError(path);
        const items: RemoteCatalogItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            itemKind: String(d.itemKind ?? 'accessory'),
            titleAr: String(d.titleAr ?? ''),
            subtitleAr: d.subtitleAr ? String(d.subtitleAr) : null,
            descriptionAr: d.descriptionAr ? String(d.descriptionAr) : null,
            categoryKey: d.categoryKey ? String(d.categoryKey) : null,
            gameId: d.gameId ? String(d.gameId) : null,
            amountText: d.amountText ? String(d.amountText) : null,
            priceEgp: typeof d.priceEgp === 'number' ? d.priceEgp : 0,
            originalPriceEgp: typeof d.originalPriceEgp === 'number' ? d.originalPriceEgp : null,
            badgeAr: d.badgeAr ? String(d.badgeAr) : null,
            featuredDeal: Boolean(d.featuredDeal),
            warrantyMonths: typeof d.warrantyMonths === 'number' ? d.warrantyMonths : 0,
            active: d.active !== false,
            imageData: d.imageData ? String(d.imageData) : null,
            nameEn: d.nameEn ? String(d.nameEn) : null,
            currencyNameAr: d.currencyNameAr ? String(d.currencyNameAr) : null,
            deliveryTimeAr: d.deliveryTimeAr ? String(d.deliveryTimeAr) : null,
            idPlaceholderAr: d.idPlaceholderAr ? String(d.idPlaceholderAr) : null,
            zonePlaceholderAr: d.zonePlaceholderAr ? String(d.zonePlaceholderAr) : null,
            requiresServerZone: Boolean(d.requiresServerZone),
            updatedAt: d.updatedAt as Timestamp | undefined
          };
        });
        onData(items);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  observeStorePromos(onData: (promos: StorePromoCode[]) => void): Unsubscribe {
    const path = 'store_promos';
    return onSnapshot(
      collection(db, path),
      (snap) => {
        clearListenerError(path);
        const list: StorePromoCode[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            code: String(d.code ?? docSnap.id),
            discountType: d.discountType === 'fixed' ? 'fixed' : 'percent',
            discountValue: typeof d.discountValue === 'number' ? d.discountValue : 0,
            minOrderEgp: typeof d.minOrderEgp === 'number' ? d.minOrderEgp : 0,
            maxDiscountEgp: typeof d.maxDiscountEgp === 'number' ? d.maxDiscountEgp : 300,
            descriptionAr: String(d.descriptionAr ?? ''),
            active: d.active !== false,
            updatedAt: d.updatedAt as Timestamp | undefined
          };
        });
        onData(list);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  observeStoreAnnouncements(onData: (items: StoreAnnouncement[]) => void): Unsubscribe {
    const storeAnnMap = new Map<string, StoreAnnouncement>();
    const publicNotifMap = new Map<string, StoreAnnouncement>();
    const defaultAnnMap = new Map<string, StoreAnnouncement>();
    const defaultNotifMap = new Map<string, StoreAnnouncement>();

    const emitMerged = () => {
      const merged = new Map<string, StoreAnnouncement>();
      defaultNotifMap.forEach((v, k) => merged.set(k, v));
      defaultAnnMap.forEach((v, k) => merged.set(k, v));
      publicNotifMap.forEach((v, k) => merged.set(k, v));
      storeAnnMap.forEach((v, k) => {
        const hadDefault = defaultAnnMap.has(k) || defaultNotifMap.has(k);
        merged.set(k, { ...v, sourceDb: hadDefault ? 'both' : 'primary' });
      });

      const list = Array.from(merged.values()).sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (
          toTimestampMillis(b.updatedAt ?? b.createdAt) -
          toTimestampMillis(a.updatedAt ?? a.createdAt)
        );
      });
      onData(list);
    };

    const u1 = onSnapshot(
      collection(db, 'store_announcements'),
      (snap) => {
        clearListenerError('store_announcements');
        storeAnnMap.clear();
        snap.docs.forEach((docSnap) => {
          storeAnnMap.set(docSnap.id, mapAnnouncementDoc(docSnap.id, docSnap.data(), 'primary'));
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, 'store_announcements')
    );

    const u2 = onSnapshot(
      collection(db, 'notifications'),
      (snap) => {
        clearListenerError('notifications');
        publicNotifMap.clear();
        snap.docs.forEach((docSnap) => {
          publicNotifMap.set(docSnap.id, mapPublicNotifToAnnouncement(docSnap.id, docSnap.data(), 'primary'));
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, 'notifications')
    );

    const unsubs: Unsubscribe[] = [u1, u2];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collection(defaultDb, 'store_announcements'),
          (snap) => {
            defaultAnnMap.clear();
            snap.docs.forEach((docSnap) => {
              defaultAnnMap.set(docSnap.id, mapAnnouncementDoc(docSnap.id, docSnap.data(), 'default'));
            });
            emitMerged();
          },
          () => {
            // non-blocking secondary bridge
          }
        )
      );
      unsubs.push(
        onSnapshot(
          collection(defaultDb, 'notifications'),
          (snap) => {
            defaultNotifMap.clear();
            snap.docs.forEach((docSnap) => {
              defaultNotifMap.set(docSnap.id, mapPublicNotifToAnnouncement(docSnap.id, docSnap.data(), 'default'));
            });
            emitMerged();
          },
          () => {
            // non-blocking secondary bridge
          }
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  // --- User-Scoped Listeners ---
  observeCartItems(uid: string, onData: (items: CartItem[]) => void): Unsubscribe {
    const path = `users/${uid}/cart_items`;
    return onSnapshot(
      collection(db, 'users', uid, 'cart_items'),
      (snap) => {
        clearListenerError(path);
        const items: CartItem[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              userId: String(d.userId ?? uid),
              productId: String(d.productId ?? ''),
              title: String(d.title ?? ''),
              itemType: String(d.itemType ?? CartItemType.ACCESSORY),
              unitPrice: typeof d.unitPrice === 'number' ? d.unitPrice : 0,
              quantity: typeof d.quantity === 'number' ? d.quantity : 1,
              packageLabel: d.packageLabel ? String(d.packageLabel) : null,
              playerId: d.playerId ? String(d.playerId) : null,
              serverZone: d.serverZone ? String(d.serverZone) : null,
              createdAt: d.createdAt as Timestamp | undefined,
              updatedAt: d.updatedAt as Timestamp | undefined
            };
          })
          .sort((a, b) => toTimestampMillis(b.createdAt) - toTimestampMillis(a.createdAt));
        onData(items);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  observeOrders(uid: string, onData: (orders: StoreOrder[]) => void): Unsubscribe {
    const path = `users/${uid}/orders`;
    const primaryUserMap = new Map<string, StoreOrder>();
    const defaultUserMap = new Map<string, StoreOrder>();

    const emitMerged = () => {
      const merged = new Map<string, StoreOrder>();
      defaultUserMap.forEach((v, k) => merged.set(k, v));
      primaryUserMap.forEach((v, k) => {
        merged.set(k, { ...v, sourceDb: defaultUserMap.has(k) ? 'both' : 'primary' });
      });
      const list = Array.from(merged.values()).sort(
        (a, b) => toTimestampMillis(b.createdAt ?? b.updatedAt) - toTimestampMillis(a.createdAt ?? a.updatedAt)
      );
      onData(list);
    };

    const u1 = onSnapshot(
      collection(db, 'users', uid, 'orders'),
      (snap) => {
        clearListenerError(path);
        primaryUserMap.clear();
        snap.docs.forEach((docSnap) => {
          primaryUserMap.set(docSnap.id, mapOrderDoc(docSnap.id, docSnap.data(), docSnap.ref.path, 'primary'));
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collection(defaultDb, 'users', uid, 'orders'),
          (snap) => {
            defaultUserMap.clear();
            snap.docs.forEach((docSnap) => {
              defaultUserMap.set(docSnap.id, mapOrderDoc(docSnap.id, docSnap.data(), docSnap.ref.path, 'default'));
            });
            emitMerged();
          },
          () => {}
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(defaultDb, 'orders'), where('userId', '==', uid)),
          (snap) => {
            snap.docs.forEach((docSnap) => {
              defaultUserMap.set(
                `top_${docSnap.id}`,
                mapOrderDoc(docSnap.id, docSnap.data(), docSnap.ref.path, 'default')
              );
            });
            emitMerged();
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeUserProfile(uid: string, onData: (profile: UserProfile | null) => void): Unsubscribe {
    const path = `users/${uid}`;
    let primaryProfile: UserProfile | null = null;
    let defaultProfile: UserProfile | null = null;

    const emit = () => {
      if (primaryProfile && defaultProfile) {
        onData({ ...primaryProfile, sourceDb: 'both' });
      } else {
        onData(primaryProfile ?? defaultProfile);
      }
    };

    const u1 = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        clearListenerError(path);
        primaryProfile = snap.exists() ? mapUserProfileDoc(snap.id, snap.data(), 'primary') : null;
        emit();
      },
      (err) => reportListenerError(err, OperationType.GET, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          doc(defaultDb, 'users', uid),
          (snap) => {
            defaultProfile = snap.exists() ? mapUserProfileDoc(snap.id, snap.data(), 'default') : null;
            emit();
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeUserNotifications(
    uid: string,
    onData: (items: UserDirectNotification[]) => void
  ): Unsubscribe {
    const path = `users/${uid}/notifications`;
    const primaryMap = new Map<string, UserDirectNotification>();
    const defaultMap = new Map<string, UserDirectNotification>();

    const emitMerged = () => {
      const merged = new Map<string, UserDirectNotification>();
      defaultMap.forEach((v, k) => merged.set(k, v));
      primaryMap.forEach((v, k) => {
        merged.set(k, { ...v, sourceDb: defaultMap.has(k) ? 'both' : 'primary' });
      });
      const list = Array.from(merged.values()).sort(
        (a, b) => toTimestampMillis(b.timestamp ?? b.createdAt) - toTimestampMillis(a.timestamp ?? a.createdAt)
      );
      onData(list);
    };

    const u1 = onSnapshot(
      collection(db, 'users', uid, 'notifications'),
      (snap) => {
        clearListenerError(path);
        primaryMap.clear();
        snap.docs.forEach((docSnap) => {
          primaryMap.set(docSnap.id, mapUserNotificationDoc(docSnap.id, uid, docSnap.data(), 'primary'));
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collection(defaultDb, 'users', uid, 'notifications'),
          (snap) => {
            defaultMap.clear();
            snap.docs.forEach((docSnap) => {
              defaultMap.set(docSnap.id, mapUserNotificationDoc(docSnap.id, uid, docSnap.data(), 'default'));
            });
            emitMerged();
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeUserRedemptionRequests(
    uid: string,
    onData: (requests: RedemptionRequest[]) => void
  ): Unsubscribe {
    const path = 'redemption_requests';
    const q = query(collection(db, path), where('userId', '==', uid));
    return onSnapshot(
      q,
      (snap) => {
        clearListenerError(path);
        const list = snap.docs
          .map((docSnap) => mapRedemptionDoc(docSnap.id, docSnap.data(), 'primary'))
          .sort((a, b) => toTimestampMillis(b.timestamp) - toTimestampMillis(a.timestamp));
        onData(list);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  observeSavedAccounts(uid: string, onData: (accounts: SavedGameAccount[]) => void): Unsubscribe {
    const path = `users/${uid}/saved_accounts`;
    return onSnapshot(
      collection(db, 'users', uid, 'saved_accounts'),
      (snap) => {
        clearListenerError(path);
        const list: SavedGameAccount[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              userId: String(d.userId ?? uid),
              gameId: String(d.gameId ?? 'pubg'),
              gameName: String(d.gameName ?? ''),
              playerId: String(d.playerId ?? ''),
              serverZone: d.serverZone ? String(d.serverZone) : null,
              nickname: d.nickname ? String(d.nickname) : null,
              createdAt: d.createdAt as Timestamp | undefined,
              updatedAt: d.updatedAt as Timestamp | undefined
            };
          })
          .sort((a, b) => toTimestampMillis(b.updatedAt ?? b.createdAt) - toTimestampMillis(a.updatedAt ?? a.createdAt));
        onData(list);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  observeFavoriteIds(uid: string, onData: (ids: Set<string>) => void): Unsubscribe {
    const path = `users/${uid}/favorites`;
    return onSnapshot(
      collection(db, 'users', uid, 'favorites'),
      (snap) => {
        clearListenerError(path);
        const ids = new Set<string>();
        snap.docs.forEach((docSnap) => {
          const pid = String(docSnap.data().productId ?? docSnap.id);
          if (pid) ids.add(pid);
        });
        onData(ids);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  observeTickets(uid: string, onData: (tickets: SupportTicket[]) => void): Unsubscribe {
    const path = `users/${uid}/tickets`;
    const primaryMap = new Map<string, SupportTicket>();
    const defaultMap = new Map<string, SupportTicket>();

    const emitMerged = () => {
      const merged = new Map<string, SupportTicket>();
      defaultMap.forEach((v, k) => merged.set(k, v));
      primaryMap.forEach((v, k) => {
        merged.set(k, { ...v, sourceDb: defaultMap.has(k) ? 'both' : 'primary' });
      });
      const list = Array.from(merged.values()).sort(
        (a, b) => toTimestampMillis(b.updatedAt ?? b.createdAt) - toTimestampMillis(a.updatedAt ?? a.createdAt)
      );
      onData(list);
    };

    const u1 = onSnapshot(
      collection(db, 'users', uid, 'tickets'),
      (snap) => {
        clearListenerError(path);
        primaryMap.clear();
        snap.docs.forEach((docSnap) => {
          primaryMap.set(docSnap.id, mapTicketDoc(docSnap.id, docSnap.data(), 'primary'));
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collection(defaultDb, 'users', uid, 'tickets'),
          (snap) => {
            defaultMap.clear();
            snap.docs.forEach((docSnap) => {
              defaultMap.set(docSnap.id, mapTicketDoc(docSnap.id, docSnap.data(), 'default'));
            });
            emitMerged();
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeTicketMessages(
    customerUid: string,
    ticketId: string,
    onData: (messages: TicketMessage[]) => void
  ): Unsubscribe {
    const path = `users/${customerUid}/tickets/${ticketId}/messages`;
    const primaryMap = new Map<string, TicketMessage>();
    const defaultMap = new Map<string, TicketMessage>();

    const emitMerged = () => {
      const merged = new Map<string, TicketMessage>();
      defaultMap.forEach((v, k) => merged.set(k, v));
      primaryMap.forEach((v, k) => merged.set(k, v));
      const list = Array.from(merged.values()).sort(
        (a, b) => toTimestampMillis(a.createdAt) - toTimestampMillis(b.createdAt)
      );
      onData(list);
    };

    const mapMsgs = (snap: { docs: Array<{ id: string; data: () => Record<string, unknown> }> }) =>
      snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ticketId: String(d.ticketId ?? ticketId),
          senderId: String(d.senderId ?? ''),
          senderRole: String(d.senderRole ?? TicketSenderRole.CUSTOMER),
          senderName: String(d.senderName ?? ''),
          body: String(d.body ?? ''),
          createdAt: d.createdAt as Timestamp | undefined
        };
      });

    const u1 = onSnapshot(
      collection(db, 'users', customerUid, 'tickets', ticketId, 'messages'),
      (snap) => {
        clearListenerError(path);
        primaryMap.clear();
        mapMsgs(snap).forEach((m) => primaryMap.set(m.id, m));
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collection(defaultDb, 'users', customerUid, 'tickets', ticketId, 'messages'),
          (snap) => {
            defaultMap.clear();
            mapMsgs(snap).forEach((m) => defaultMap.set(m.id, m));
            emitMerged();
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeWarrantyRequests(
    uid: string,
    onData: (items: WarrantyReplacementRequest[]) => void
  ): Unsubscribe {
    const path = `users/${uid}/warranty_requests`;
    return onSnapshot(
      collection(db, 'users', uid, 'warranty_requests'),
      (snap) => {
        clearListenerError(path);
        const list = snap.docs
          .map((docSnap) => mapWarrantyDoc(docSnap.id, docSnap.data()))
          .sort((a, b) => toTimestampMillis(b.createdAt ?? b.updatedAt) - toTimestampMillis(a.createdAt ?? a.updatedAt));
        onData(list);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  // --- Admin Listeners ---
  observeDeveloperAuth(onData: (record: DeveloperAuthRecord | null) => void): Unsubscribe {
    const path = 'store_settings/developer_auth';
    return onSnapshot(
      doc(db, 'store_settings', 'developer_auth'),
      (snap) => {
        clearListenerError(path);
        if (!snap.exists()) {
          onData(null);
          return;
        }
        const d = snap.data();
        onData({
          username: String(d.username ?? ''),
          passwordHash: String(d.passwordHash ?? ''),
          salt: String(d.salt ?? ''),
          updatedAt: d.updatedAt as Timestamp | undefined
        });
      },
      (err) => reportListenerError(err, OperationType.GET, path)
    );
  },

  observeAllOrdersForAdmin(onData: (orders: StoreOrder[]) => void): Unsubscribe {
    const path = 'collectionGroup:orders';
    const primaryMap = new Map<string, StoreOrder>();
    const defaultGroupMap = new Map<string, StoreOrder>();
    const defaultTopMap = new Map<string, StoreOrder>();

    const emitMerged = () => {
      const defaultMerged = new Map<string, StoreOrder>();
      defaultGroupMap.forEach((v, k) => defaultMerged.set(k, v));
      defaultTopMap.forEach((v, k) => defaultMerged.set(k, v));

      const merged = new Map<string, StoreOrder>();
      defaultMerged.forEach((v, k) => merged.set(k, v));
      primaryMap.forEach((v, k) => {
        merged.set(k, { ...v, sourceDb: defaultMerged.has(k) ? 'both' : 'primary' });
      });

      const list = Array.from(merged.values()).sort(
        (a, b) => toTimestampMillis(b.createdAt ?? b.updatedAt) - toTimestampMillis(a.createdAt ?? a.updatedAt)
      );
      updateSyncDiagnostics({
        primaryOrdersCount: primaryMap.size,
        defaultOrdersCount: defaultMerged.size
      });
      onData(list);
    };

    const u1 = onSnapshot(
      collectionGroup(db, 'orders'),
      (snap) => {
        clearListenerError(path);
        primaryMap.clear();
        snap.docs.forEach((docSnap) => {
          const order = mapOrderDoc(docSnap.id, docSnap.data(), docSnap.ref.path, 'primary');
          const key = `${order.isTopLevelOrder ? 'top' : order.userId}_${order.id}`;
          primaryMap.set(key, order);
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collectionGroup(defaultDb, 'orders'),
          (snap) => {
            updateSyncDiagnostics({ defaultDbReachable: true, defaultDbError: null });
            defaultGroupMap.clear();
            snap.docs.forEach((docSnap) => {
              const order = mapOrderDoc(docSnap.id, docSnap.data(), docSnap.ref.path, 'default');
              const key = `${order.isTopLevelOrder ? 'top' : order.userId}_${order.id}`;
              defaultGroupMap.set(key, order);
            });
            emitMerged();
          },
          (err) => {
            updateSyncDiagnostics({ defaultDbReachable: false, defaultDbError: extractErrorCodeOrMsg(err) });
          }
        )
      );
      unsubs.push(
        onSnapshot(
          collection(defaultDb, 'orders'),
          (snap) => {
            updateSyncDiagnostics({ defaultDbReachable: true, defaultDbError: null });
            defaultTopMap.clear();
            snap.docs.forEach((docSnap) => {
              const order = mapOrderDoc(docSnap.id, docSnap.data(), docSnap.ref.path, 'default');
              defaultTopMap.set(`top_${order.id}`, order);
            });
            emitMerged();
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeAllUsersAdmin(onData: (users: UserProfile[]) => void): Unsubscribe {
    const path = 'users';
    const primaryMap = new Map<string, UserProfile>();
    const defaultMap = new Map<string, UserProfile>();

    const emitMerged = () => {
      const merged = new Map<string, UserProfile>();
      defaultMap.forEach((v, k) => merged.set(k, v));
      primaryMap.forEach((v, k) => {
        merged.set(k, { ...v, sourceDb: defaultMap.has(k) ? 'both' : 'primary' });
      });

      const list = Array.from(merged.values()).sort(
        (a, b) => toTimestampMillis(b.createdAt ?? b.updatedAt) - toTimestampMillis(a.createdAt ?? a.updatedAt)
      );
      updateSyncDiagnostics({
        primaryUsersCount: primaryMap.size,
        defaultUsersCount: defaultMap.size
      });
      onData(list);
    };

    const u1 = onSnapshot(
      collection(db, path),
      (snap) => {
        clearListenerError(path);
        primaryMap.clear();
        snap.docs.forEach((docSnap) => {
          const u = mapUserProfileDoc(docSnap.id, docSnap.data(), 'primary');
          primaryMap.set(u.uid || docSnap.id, u);
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collection(defaultDb, path),
          (snap) => {
            updateSyncDiagnostics({ defaultDbReachable: true, defaultDbError: null });
            defaultMap.clear();
            snap.docs.forEach((docSnap) => {
              const u = mapUserProfileDoc(docSnap.id, docSnap.data(), 'default');
              defaultMap.set(u.uid || docSnap.id, u);
            });
            emitMerged();
          },
          (err) => {
            updateSyncDiagnostics({ defaultDbReachable: false, defaultDbError: extractErrorCodeOrMsg(err) });
          }
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeAllRedemptionRequestsAdmin(
    onData: (requests: RedemptionRequest[]) => void
  ): Unsubscribe {
    const path = 'redemption_requests';
    const primaryMap = new Map<string, RedemptionRequest>();
    const defaultMap = new Map<string, RedemptionRequest>();

    const emitMerged = () => {
      const merged = new Map<string, RedemptionRequest>();
      defaultMap.forEach((v, k) => merged.set(k, v));
      primaryMap.forEach((v, k) => {
        merged.set(k, { ...v, sourceDb: defaultMap.has(k) ? 'both' : 'primary' });
      });
      const list = Array.from(merged.values()).sort(
        (a, b) => toTimestampMillis(b.timestamp) - toTimestampMillis(a.timestamp)
      );
      onData(list);
    };

    const u1 = onSnapshot(
      collection(db, path),
      (snap) => {
        clearListenerError(path);
        primaryMap.clear();
        snap.docs.forEach((docSnap) => {
          primaryMap.set(docSnap.id, mapRedemptionDoc(docSnap.id, docSnap.data(), 'primary'));
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collection(defaultDb, path),
          (snap) => {
            defaultMap.clear();
            snap.docs.forEach((docSnap) => {
              defaultMap.set(docSnap.id, mapRedemptionDoc(docSnap.id, docSnap.data(), 'default'));
            });
            emitMerged();
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeAllTicketsForAdmin(onData: (tickets: SupportTicket[]) => void): Unsubscribe {
    const path = 'collectionGroup:tickets';
    const primaryMap = new Map<string, SupportTicket>();
    const defaultMap = new Map<string, SupportTicket>();

    const emitMerged = () => {
      const merged = new Map<string, SupportTicket>();
      defaultMap.forEach((v, k) => merged.set(k, v));
      primaryMap.forEach((v, k) => {
        merged.set(k, { ...v, sourceDb: defaultMap.has(k) ? 'both' : 'primary' });
      });
      const list = Array.from(merged.values()).sort(
        (a, b) => toTimestampMillis(b.updatedAt ?? b.createdAt) - toTimestampMillis(a.updatedAt ?? a.createdAt)
      );
      onData(list);
    };

    const u1 = onSnapshot(
      collectionGroup(db, 'tickets'),
      (snap) => {
        clearListenerError(path);
        primaryMap.clear();
        snap.docs.forEach((docSnap) => {
          const t = mapTicketDoc(docSnap.id, docSnap.data(), 'primary');
          primaryMap.set(`${t.userId}_${t.id}`, t);
        });
        emitMerged();
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );

    const unsubs: Unsubscribe[] = [u1];
    if (defaultDb) {
      unsubs.push(
        onSnapshot(
          collectionGroup(defaultDb, 'tickets'),
          (snap) => {
            defaultMap.clear();
            snap.docs.forEach((docSnap) => {
              const t = mapTicketDoc(docSnap.id, docSnap.data(), 'default');
              defaultMap.set(`${t.userId}_${t.id}`, t);
            });
            emitMerged();
          },
          () => {}
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  },

  observeAllWarrantyRequestsForAdmin(
    onData: (items: WarrantyReplacementRequest[]) => void
  ): Unsubscribe {
    const path = 'collectionGroup:warranty_requests';
    return onSnapshot(
      collectionGroup(db, 'warranty_requests'),
      (snap) => {
        clearListenerError(path);
        const list = snap.docs
          .map((docSnap) => mapWarrantyDoc(docSnap.id, docSnap.data()))
          .sort(
            (a, b) =>
              toTimestampMillis(b.createdAt ?? b.updatedAt) - toTimestampMillis(a.createdAt ?? a.updatedAt)
          );
        onData(list);
      },
      (err) => reportListenerError(err, OperationType.LIST, path)
    );
  },

  // --- Cart Operations ---
  async addOrIncrementCartItem(params: {
    uid: string;
    productId: string;
    title: string;
    itemType: CartItemType;
    unitPrice: number;
    quantityDelta?: number;
    packageLabel?: string | null;
    playerId?: string | null;
    serverZone?: string | null;
  }): Promise<void> {
    const {
      uid,
      productId,
      title,
      itemType,
      unitPrice,
      quantityDelta = 1,
      packageLabel,
      playerId,
      serverZone
    } = params;
    const path = `users/${uid}/cart_items`;
    const colRef = collection(db, 'users', uid, 'cart_items');
    try {
      const q = query(colRef, where('productId', '==', productId));
      const snap = await getDocs(q);
      const cleanPlayer = playerId?.trim() ?? '';
      const cleanZone = serverZone?.trim() ?? '';
      const cleanPkg = packageLabel?.trim() ?? '';

      const existingMatch = snap.docs.find((docSnap) => {
        const d = docSnap.data();
        return (
          String(d.playerId ?? '') === cleanPlayer &&
          String(d.serverZone ?? '') === cleanZone &&
          String(d.packageLabel ?? '') === cleanPkg
        );
      });

      if (existingMatch) {
        const curQty = Number(existingMatch.data().quantity ?? 1);
        const nextQty = Math.min(20, Math.max(1, curQty + quantityDelta));
        await updateDoc(existingMatch.ref, {
          quantity: nextQty,
          updatedAt: serverTimestamp()
        });
      } else {
        const payload: Record<string, unknown> = {
          userId: uid,
          productId: productId.slice(0, 64),
          title: title.trim().slice(0, 120),
          itemType,
          unitPrice,
          quantity: Math.min(20, Math.max(1, quantityDelta)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        const optPkg = nonEmptyOrUndefined(packageLabel, 60);
        const optPlayer = nonEmptyOrUndefined(playerId, 40);
        const optZone = nonEmptyOrUndefined(serverZone, 40);
        if (optPkg) payload.packageLabel = optPkg;
        if (optPlayer) payload.playerId = optPlayer;
        if (optZone) payload.serverZone = optZone;

        await addDoc(colRef, payload);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async updateCartItemQuantity(uid: string, cartItemId: string, newQuantity: number): Promise<void> {
    const path = `users/${uid}/cart_items/${cartItemId}`;
    try {
      if (newQuantity <= 0) {
        await deleteDoc(doc(db, 'users', uid, 'cart_items', cartItemId));
      } else {
        await updateDoc(doc(db, 'users', uid, 'cart_items', cartItemId), {
          quantity: Math.min(20, Math.max(1, newQuantity)),
          updatedAt: serverTimestamp()
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async removeCartItem(uid: string, cartItemId: string): Promise<void> {
    const path = `users/${uid}/cart_items/${cartItemId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'cart_items', cartItemId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // --- Saved Game Accounts ---
  async saveGameAccount(params: {
    uid: string;
    gameId: string;
    gameName: string;
    playerId: string;
    serverZone?: string | null;
    nickname?: string | null;
  }): Promise<void> {
    const { uid, gameId, gameName, playerId, serverZone, nickname } = params;
    const path = `users/${uid}/saved_accounts`;
    const colRef = collection(db, 'users', uid, 'saved_accounts');
    try {
      const q = query(colRef, where('gameId', '==', gameId));
      const snap = await getDocs(q);
      const cleanPlayer = playerId.trim().slice(0, 40);
      const existing = snap.docs.find((d) => String(d.data().playerId ?? '') === cleanPlayer);

      if (existing) {
        const updatePayload: Record<string, unknown> = {
          playerId: cleanPlayer,
          updatedAt: serverTimestamp()
        };
        const optZone = nonEmptyOrUndefined(serverZone, 40);
        const optNick = nonEmptyOrUndefined(nickname, 50);
        if (optZone) updatePayload.serverZone = optZone;
        if (optNick) updatePayload.nickname = optNick;
        await updateDoc(existing.ref, updatePayload);
      } else {
        const createPayload: Record<string, unknown> = {
          userId: uid,
          gameId: gameId.slice(0, 64),
          gameName: gameName.trim().slice(0, 60),
          playerId: cleanPlayer,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        const optZone = nonEmptyOrUndefined(serverZone, 40);
        const optNick = nonEmptyOrUndefined(nickname, 50);
        if (optZone) createPayload.serverZone = optZone;
        if (optNick) createPayload.nickname = optNick;
        await addDoc(colRef, createPayload);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteGameAccount(uid: string, accountId: string): Promise<void> {
    const path = `users/${uid}/saved_accounts/${accountId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'saved_accounts', accountId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // --- Favorites ---
  async toggleFavorite(uid: string, productId: string, currentlyFavorite: boolean): Promise<void> {
    const path = `users/${uid}/favorites/${productId}`;
    const docRef = doc(db, 'users', uid, 'favorites', productId);
    try {
      if (currentlyFavorite) {
        await deleteDoc(docRef);
      } else {
        await setDoc(docRef, {
          userId: uid,
          productId,
          createdAt: serverTimestamp()
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  // --- User Profile & Loyalty ---
  async ensureUserProfile(user: User, isAdmin: boolean): Promise<void> {
    const path = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const fallbackName =
          user.displayName?.trim() ||
          (user.email ? user.email.split('@')[0] : '') ||
          'عميل 4R ONLINE';
        await setDoc(userRef, {
          uid: user.uid,
          name: fallbackName.slice(0, 80),
          email: (user.email || 'user@4ronline.app').slice(0, 120),
          phone: '',
          points: 25,
          referralCode: generateReferralCode(user.uid),
          role: isAdmin ? 'admin' : 'user',
          referralRewarded: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } else if (isAdmin && snap.data().role !== 'admin') {
        await updateDoc(userRef, {
          role: 'admin',
          updatedAt: serverTimestamp()
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async updateUserProfileSelf(params: {
    uid: string;
    name: string;
    phone: string;
    referredBy?: string | null;
  }): Promise<void> {
    const { uid, name, phone, referredBy } = params;
    const path = `users/${uid}`;
    const payload: Record<string, unknown> = {
      name: name.trim().slice(0, 80),
      phone: phone.trim().slice(0, 25),
      updatedAt: serverTimestamp()
    };
    const cleanRef = referredBy?.trim().toUpperCase().slice(0, 24);
    if (cleanRef !== undefined) {
      payload.referredBy = cleanRef;
    }
    try {
      await updateDoc(doc(db, 'users', uid), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async createRedemptionRequest(params: {
    user: UserProfile;
    reward: RewardItem;
  }): Promise<string> {
    const { user, reward } = params;
    const path = 'redemption_requests';
    const generatedCode =
      reward.type === 'promo_code'
        ? generateRedeemedPromoCode(reward.discountPercent > 0 ? reward.discountPercent : 20)
        : undefined;
    const payload: Record<string, unknown> = {
      userId: user.uid,
      userName: (user.name || 'عميل 4R ONLINE').slice(0, 80),
      userEmail: user.email.slice(0, 120),
      userPhone: (user.phone || '').slice(0, 25),
      rewardId: reward.id.slice(0, 128),
      rewardTitle: reward.title.slice(0, 120),
      rewardType: reward.type,
      discountPercent: Math.min(50, Math.max(0, Math.round(reward.discountPercent))),
      pointsDeducted: Math.max(1, Math.round(reward.requiredPoints)),
      status: RedemptionStatus.PENDING,
      timestamp: serverTimestamp()
    };
    if (generatedCode) {
      payload.generatedPromoCode = generatedCode;
    }
    try {
      const ref = await addDoc(collection(db, path), payload);
      return ref.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  // --- Orders ---
  async submitOrderAndClearCart(params: {
    uid: string;
    cartItems: CartItem[];
    paymentMethod: PaymentMethod;
    subtotal: number;
    discount: number;
    shippingFee: number;
    totalAmount: number;
    payerPhone?: string | null;
    transferredAmount?: number | null;
    customerEmail?: string | null;
    userName?: string | null;
    recipientName?: string | null;
    phone?: string | null;
    shippingAddress?: string | null;
    appliedPromoCode?: string | null;
  }): Promise<string> {
    const {
      uid,
      cartItems,
      paymentMethod,
      subtotal,
      discount,
      shippingFee,
      totalAmount,
      payerPhone,
      transferredAmount,
      customerEmail,
      userName,
      recipientName,
      phone,
      shippingAddress,
      appliedPromoCode
    } = params;

    const orderNumber = `4R-${100000 + Math.floor(Math.random() * 900000)}`;
    const hasPhysicalItems = cartItems.some((c) => c.itemType === CartItemType.ACCESSORY);
    const hasTopUpItems = cartItems.some((c) => c.itemType === CartItemType.TOPUP);
    const orderType =
      hasPhysicalItems && hasTopUpItems ? 'mixed' : hasTopUpItems ? 'topup' : 'product';
    const itemsSummary = cartItems
      .map((c) => (c.packageLabel ? `${c.title} (${c.packageLabel}) ×${c.quantity}` : `${c.title} ×${c.quantity}`))
      .join(' • ')
      .slice(0, 500);
    const itemsCount = cartItems.reduce((acc, c) => acc + c.quantity, 0);
    const topUpDetailsRaw = cartItems
      .filter((c) => c.itemType === CartItemType.TOPUP && c.playerId)
      .map((c) => (c.serverZone ? `${c.title}: ${c.playerId} (${c.serverZone})` : `${c.title}: ${c.playerId}`))
      .join(' | ');

    const isCash = paymentMethod === PaymentMethod.CASH;
    const initialStatus = isCash ? OrderStatus.PENDING : OrderStatus.AWAITING_PAYMENT_REVIEW;

    const orderPayload: Record<string, unknown> = {
      userId: uid,
      orderNumber,
      status: initialStatus,
      paymentMethod,
      itemsSummary: itemsSummary || 'طلب من متجر 4R ONLINE',
      itemsCount: Math.max(1, itemsCount),
      subtotal,
      discount,
      shippingFee,
      totalAmount,
      hasPhysicalItems,
      paymentVerified: false,
      orderType,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const optPayer = nonEmptyOrUndefined(payerPhone, 40);
    if (!isCash && optPayer) orderPayload.payerPhone = optPayer;
    if (!isCash && typeof transferredAmount === 'number') {
      orderPayload.transferredAmount = transferredAmount;
    }
    const optEmail = nonEmptyOrUndefined(customerEmail, 120);
    if (optEmail) orderPayload.customerEmail = optEmail;
    const optUserName = nonEmptyOrUndefined(userName, 80);
    if (optUserName) orderPayload.userName = optUserName;
    const optRecipient = nonEmptyOrUndefined(recipientName, 80);
    if (optRecipient) orderPayload.recipientName = optRecipient;
    const optPhone = nonEmptyOrUndefined(phone, 25);
    if (optPhone) orderPayload.phone = optPhone;
    const optAddr = nonEmptyOrUndefined(shippingAddress, 250);
    if (optAddr) orderPayload.shippingAddress = optAddr;
    const optTopUp = nonEmptyOrUndefined(topUpDetailsRaw, 200);
    if (optTopUp) orderPayload.topUpDetails = optTopUp;
    const optPromo = nonEmptyOrUndefined(appliedPromoCode, 24);
    if (optPromo) orderPayload.appliedPromoCode = optPromo;

    const orderColRef = collection(db, 'users', uid, 'orders');
    const newOrderRef = doc(orderColRef);
    const path = `users/${uid}/orders/${newOrderRef.id}`;

    try {
      const batch = writeBatch(db);
      batch.set(newOrderRef, orderPayload);
      cartItems.forEach((item) => {
        if (item.id && !item.id.startsWith('guest_')) {
          batch.delete(doc(db, 'users', uid, 'cart_items', item.id));
        }
      });
      await batch.commit();
      return orderNumber;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async cancelOrderByCustomer(uid: string, orderId: string): Promise<void> {
    const path = `users/${uid}/orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'orders', orderId), {
        status: OrderStatus.CANCELLED,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  // --- Support Tickets ---
  async createTicketForOrder(params: {
    uid: string;
    order: StoreOrder;
    subject: string;
    initialMessage: string;
    customerEmail?: string | null;
    customerName?: string | null;
  }): Promise<string> {
    const { uid, order, subject, initialMessage, customerEmail, customerName } = params;
    const cleanSubject = subject.trim().slice(0, 120);
    const cleanMsg = initialMessage.trim().slice(0, 1000);
    const ticketRef = doc(collection(db, 'users', uid, 'tickets'));
    const msgRef = doc(collection(db, 'users', uid, 'tickets', ticketRef.id, 'messages'));

    const ticketPayload: Record<string, unknown> = {
      userId: uid,
      orderId: order.id,
      orderNumber: order.orderNumber,
      orderTotal: order.totalAmount,
      paymentMethod: order.paymentMethod,
      subject: cleanSubject,
      status: TicketStatus.OPEN,
      lastMessage: cleanMsg.slice(0, 500),
      unreadForAdmin: true,
      unreadForCustomer: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const optEmail = nonEmptyOrUndefined(customerEmail, 120);
    if (optEmail) ticketPayload.customerEmail = optEmail;
    const optName = nonEmptyOrUndefined(customerName, 80);
    if (optName) ticketPayload.customerName = optName;

    const msgPayload = {
      ticketId: ticketRef.id,
      senderId: uid,
      senderRole: TicketSenderRole.CUSTOMER,
      senderName: (optName || 'عميل 4R').slice(0, 80),
      body: cleanMsg,
      createdAt: serverTimestamp()
    };

    try {
      const batch = writeBatch(db);
      batch.set(ticketRef, ticketPayload);
      batch.set(msgRef, msgPayload);
      await batch.commit();
      return ticketRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/tickets/${ticketRef.id}`);
    }
  },

  async createGeneralSupportTicket(params: {
    uid: string;
    subject: string;
    initialMessage: string;
    customerEmail?: string | null;
    customerName?: string | null;
  }): Promise<string> {
    const { uid, subject, initialMessage, customerEmail, customerName } = params;
    const cleanSubject = subject.trim().slice(0, 120);
    const cleanMsg = initialMessage.trim().slice(0, 1000);
    const ticketRef = doc(collection(db, 'users', uid, 'tickets'));
    const msgRef = doc(collection(db, 'users', uid, 'tickets', ticketRef.id, 'messages'));

    const ticketPayload: Record<string, unknown> = {
      userId: uid,
      orderId: 'general_support',
      orderNumber: 'خدمة العملاء',
      orderTotal: 0,
      paymentMethod: 'support',
      subject: cleanSubject,
      status: TicketStatus.OPEN,
      lastMessage: cleanMsg.slice(0, 500),
      unreadForAdmin: true,
      unreadForCustomer: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const optEmail = nonEmptyOrUndefined(customerEmail, 120);
    if (optEmail) ticketPayload.customerEmail = optEmail;
    const optName = nonEmptyOrUndefined(customerName, 80);
    if (optName) ticketPayload.customerName = optName;

    const msgPayload = {
      ticketId: ticketRef.id,
      senderId: uid,
      senderRole: TicketSenderRole.CUSTOMER,
      senderName: (optName || 'عميل 4R').slice(0, 80),
      body: cleanMsg,
      createdAt: serverTimestamp()
    };

    try {
      const batch = writeBatch(db);
      batch.set(ticketRef, ticketPayload);
      batch.set(msgRef, msgPayload);
      await batch.commit();
      return ticketRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/tickets/${ticketRef.id}`);
    }
  },

  async sendTicketMessage(params: {
    customerUid: string;
    ticketId: string;
    senderUid: string;
    senderRole: TicketSenderRole;
    senderName: string;
    body: string;
    ticketSubject?: string;
  }): Promise<void> {
    const { customerUid, ticketId, senderUid, senderRole, senderName, body, ticketSubject } = params;
    const cleanBody = body.trim().slice(0, 1000);
    if (!cleanBody) return;
    const cleanSenderName = (senderName.trim() || (senderRole === TicketSenderRole.ADMIN ? 'إدارة 4R ONLINE' : 'عميل 4R')).slice(0, 80);
    const isAdminSender = senderRole === TicketSenderRole.ADMIN;
    const msgId = doc(collection(db, 'users', customerUid, 'tickets', ticketId, 'messages')).id;
    const notifId = doc(collection(db, 'users', customerUid, 'notifications')).id;

    const applyToDb = async (targetDb: Firestore) => {
      const tRef = doc(targetDb, 'users', customerUid, 'tickets', ticketId);
      const tSnap = await getDoc(tRef);
      if (!tSnap.exists()) return false;
      const batch = writeBatch(targetDb);
      batch.set(doc(targetDb, 'users', customerUid, 'tickets', ticketId, 'messages', msgId), {
        ticketId,
        senderId: senderUid,
        senderRole,
        senderName: cleanSenderName,
        body: cleanBody,
        createdAt: serverTimestamp()
      });
      batch.update(tRef, {
        status: isAdminSender ? TicketStatus.ANSWERED : TicketStatus.OPEN,
        lastMessage: cleanBody.slice(0, 500),
        unreadForAdmin: !isAdminSender,
        unreadForCustomer: isAdminSender,
        updatedAt: serverTimestamp()
      });
      if (isAdminSender) {
        batch.set(doc(targetDb, 'users', customerUid, 'notifications', notifId), {
          userId: customerUid,
          title: (ticketSubject?.trim() ? `رد الإدارة: ${ticketSubject.trim()}` : 'رد جديد من إدارة 4R ONLINE').slice(0, 120),
          message: cleanBody,
          body: cleanBody,
          type: 'direct_message',
          senderName: cleanSenderName,
          isRead: false,
          read: false,
          timestamp: serverTimestamp(),
          createdAt: serverTimestamp()
        });
      }
      await batch.commit();
      return true;
    };

    try {
      const updatedPrimary = await applyToDb(db);
      if (defaultDb) {
        if (!updatedPrimary) {
          await applyToDb(defaultDb);
        } else {
          void mirrorToDefaultDb(`ticket_message:${ticketId}`, async (target) => {
            await applyToDb(target);
          });
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${customerUid}/tickets/${ticketId}`);
    }
  },

  async markTicketRead(ticket: SupportTicket, adminMode: boolean): Promise<void> {
    const needsClear = adminMode ? ticket.unreadForAdmin : ticket.unreadForCustomer;
    if (!needsClear || !ticket.userId || !ticket.id) return;
    const patch = {
      status: ticket.status || TicketStatus.OPEN,
      lastMessage: (ticket.lastMessage || 'تمت القراءة').slice(0, 500),
      unreadForAdmin: adminMode ? false : ticket.unreadForAdmin,
      unreadForCustomer: adminMode ? ticket.unreadForCustomer : false,
      updatedAt: serverTimestamp()
    };
    try {
      await updateDoc(doc(db, 'users', ticket.userId, 'tickets', ticket.id), patch);
    } catch {
      // Non-blocking read receipt
    }
    if (defaultDb && (ticket.sourceDb === 'default' || ticket.sourceDb === 'both')) {
      void mirrorToDefaultDb(`markTicketRead:${ticket.id}`, async (target) => {
        await updateDoc(doc(target, 'users', ticket.userId, 'tickets', ticket.id), patch);
      });
    }
  },

  async markUserNotificationRead(uid: string, notificationId: string): Promise<void> {
    if (!uid || !notificationId) return;
    try {
      await updateDoc(doc(db, 'users', uid, 'notifications', notificationId), {
        isRead: true,
        read: true
      });
    } catch {
      // Non-blocking read marker
    }
    void mirrorToDefaultDb(`markUserNotificationRead:${notificationId}`, async (target) => {
      await updateDoc(doc(target, 'users', uid, 'notifications', notificationId), {
        isRead: true,
        read: true
      });
    });
  },

  async sendDirectMessageToCustomerAdmin(params: {
    customerUid: string;
    customerName?: string | null;
    customerEmail?: string | null;
    senderUid: string;
    senderName: string;
    title: string;
    message: string;
    promoCode?: string | null;
  }): Promise<void> {
    const {
      customerUid,
      customerName,
      customerEmail,
      senderUid,
      senderName,
      title,
      message,
      promoCode
    } = params;
    const rawTitle = title.trim();
    const cleanTitle = (rawTitle.length >= 2 ? rawTitle : 'رسالة من إدارة 4R ONLINE').slice(0, 120);
    const cleanMessage = message.trim().slice(0, 1000);
    if (!cleanMessage) return;
    const cleanSender = (senderName.trim() || 'إدارة 4R ONLINE').slice(0, 80);
    const optPromo = promoCode ? cleanPromoCodeKey(promoCode) : undefined;
    const notifId = doc(collection(db, 'users', customerUid, 'notifications')).id;
    const ticketId = doc(collection(db, 'users', customerUid, 'tickets')).id;
    const msgId = doc(collection(db, 'users', customerUid, 'tickets', ticketId, 'messages')).id;
    const path = `users/${customerUid}/notifications/${notifId}`;

    const writeToDb = async (targetDb: Firestore) => {
      const batch = writeBatch(targetDb);
      const notifPayload: Record<string, unknown> = {
        userId: customerUid,
        title: cleanTitle,
        message: cleanMessage,
        body: cleanMessage,
        type: 'direct_message',
        senderName: cleanSender,
        isRead: false,
        read: false,
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp()
      };
      if (optPromo && optPromo.length >= 2) notifPayload.promoCode = optPromo;
      batch.set(doc(targetDb, 'users', customerUid, 'notifications', notifId), notifPayload);

      const ticketPayload: Record<string, unknown> = {
        userId: customerUid,
        orderId: 'direct_admin_msg',
        orderNumber: 'رسالة من الإدارة',
        orderTotal: 0,
        paymentMethod: 'support',
        subject: cleanTitle,
        status: TicketStatus.ANSWERED,
        lastMessage: cleanMessage.slice(0, 500),
        unreadForAdmin: false,
        unreadForCustomer: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const optEmail = nonEmptyOrUndefined(customerEmail, 120);
      if (optEmail) ticketPayload.customerEmail = optEmail;
      const optName = nonEmptyOrUndefined(customerName, 80);
      if (optName) ticketPayload.customerName = optName;
      batch.set(doc(targetDb, 'users', customerUid, 'tickets', ticketId), ticketPayload);

      batch.set(doc(targetDb, 'users', customerUid, 'tickets', ticketId, 'messages', msgId), {
        ticketId,
        senderId: senderUid,
        senderRole: TicketSenderRole.ADMIN,
        senderName: cleanSender,
        body: cleanMessage,
        createdAt: serverTimestamp()
      });

      await batch.commit();
    };

    try {
      await writeToDb(db);
      void mirrorToDefaultDb(`direct_message:${customerUid}`, writeToDb);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async updateTicketStatus(
    customerUid: string,
    ticketId: string,
    ticket: SupportTicket,
    newStatus: TicketStatus
  ): Promise<void> {
    const path = `users/${customerUid}/tickets/${ticketId}`;
    try {
      await updateDoc(doc(db, 'users', customerUid, 'tickets', ticketId), {
        status: newStatus,
        lastMessage: (ticket.lastMessage || 'تحديث الحالة').slice(0, 500),
        unreadForAdmin: ticket.unreadForAdmin,
        unreadForCustomer: ticket.unreadForCustomer,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  // --- Warranty Replacement Requests ---
  async submitWarrantyReplacement(params: {
    uid: string;
    orderId?: string | null;
    orderNumber: string;
    purchaseTimestampMillis?: number | null;
    productId: string;
    productTitle: string;
    customerEmail?: string | null;
    customerPhone: string;
    issueDescription: string;
  }): Promise<void> {
    const {
      uid,
      orderId,
      orderNumber,
      purchaseTimestampMillis,
      productId,
      productTitle,
      customerEmail,
      customerPhone,
      issueDescription
    } = params;
    const path = `users/${uid}/warranty_requests`;
    const payload: Record<string, unknown> = {
      userId: uid,
      orderNumber: orderNumber.trim().slice(0, 32),
      productId: productId.trim().slice(0, 64),
      productTitle: productTitle.trim().slice(0, 120),
      customerPhone: customerPhone.trim().slice(0, 25),
      issueDescription: issueDescription.trim().slice(0, 500),
      noCutConfirmed: true,
      noBreakConfirmed: true,
      hasOriginalBoxConfirmed: true,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const optOrderId = nonEmptyOrUndefined(orderId, 128);
    if (optOrderId) payload.orderId = optOrderId;
    if (typeof purchaseTimestampMillis === 'number' && purchaseTimestampMillis > 0) {
      payload.purchaseTimestampMillis = Math.floor(purchaseTimestampMillis);
    }
    const optEmail = nonEmptyOrUndefined(customerEmail, 120);
    if (optEmail) payload.customerEmail = optEmail;

    try {
      await addDoc(collection(db, 'users', uid, 'warranty_requests'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  // --- Admin Operations ---
  async updateOrderStatusAdmin(
    customerUid: string,
    orderId: string,
    newStatus: OrderStatus,
    paymentVerified: boolean,
    isTopLevelOrder = false,
    orderNumber?: string
  ): Promise<void> {
    const path = isTopLevelOrder ? `orders/${orderId}` : `users/${customerUid}/orders/${orderId}`;
    const notifId = doc(collection(db, 'users', customerUid || 'unknown', 'notifications')).id;
    const label =
      newStatus === OrderStatus.COMPLETED
        ? 'تم إكمال طلبك بنجاح ✅'
        : newStatus === OrderStatus.PROCESSING
          ? 'تم تأكيد الدفع وجاري تنفيذ طلبك ⚡'
          : newStatus === OrderStatus.CANCELLED
            ? 'تم إلغاء الطلب'
            : 'تحديث حالة الطلب';

    const updateOnTarget = async (targetDb: Firestore, sendNotif: boolean): Promise<boolean> => {
      const orderRef = isTopLevelOrder
        ? doc(targetDb, 'orders', orderId)
        : doc(targetDb, 'users', customerUid, 'orders', orderId);
      const snap = await getDoc(orderRef);
      if (!snap.exists()) return false;
      const batch = writeBatch(targetDb);
      if (isTopLevelOrder) {
        batch.update(orderRef, {
          status: newStatus,
          timestamp: serverTimestamp()
        });
      } else {
        batch.update(orderRef, {
          status: newStatus,
          paymentVerified,
          updatedAt: serverTimestamp()
        });
      }
      if (
        sendNotif &&
        customerUid &&
        (newStatus === OrderStatus.PROCESSING ||
          newStatus === OrderStatus.COMPLETED ||
          newStatus === OrderStatus.CANCELLED)
      ) {
        const orderTitle = orderNumber ? `تحديث الطلب ${orderNumber}` : 'تحديث حالة طلبك في 4R ONLINE';
        batch.set(doc(targetDb, 'users', customerUid, 'notifications', notifId), {
          userId: customerUid,
          title: orderTitle.slice(0, 120),
          message: label,
          body: label,
          type: 'order_update',
          senderName: 'إدارة 4R ONLINE',
          isRead: false,
          read: false,
          timestamp: serverTimestamp(),
          createdAt: serverTimestamp()
        });
      }
      await batch.commit();
      return true;
    };

    try {
      const updatedPrimary = await updateOnTarget(db, true);
      if (defaultDb) {
        if (!updatedPrimary) {
          await updateOnTarget(defaultDb, true);
        } else {
          void mirrorToDefaultDb(`order_status:${orderId}`, async (target) => {
            await updateOnTarget(target, true);
          });
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deleteOrderAdmin(
    customerUid: string,
    orderId: string,
    isTopLevelOrder = false
  ): Promise<void> {
    const path = isTopLevelOrder ? `orders/${orderId}` : `users/${customerUid}/orders/${orderId}`;
    try {
      if (isTopLevelOrder) {
        await deleteDoc(doc(db, 'orders', orderId));
      } else {
        await deleteDoc(doc(db, 'users', customerUid, 'orders', orderId));
      }
      void mirrorToDefaultDb(`deleteOrder:${orderId}`, async (target) => {
        if (isTopLevelOrder) {
          await deleteDoc(doc(target, 'orders', orderId));
        } else {
          await deleteDoc(doc(target, 'users', customerUid, 'orders', orderId));
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async deleteAllOrdersAdmin(orders: StoreOrder[]): Promise<void> {
    const deleteFromDb = async (targetDb: Firestore, list: StoreOrder[]) => {
      const chunkSize = 400;
      for (let i = 0; i < list.length; i += chunkSize) {
        const batch = writeBatch(targetDb);
        const slice = list.slice(i, i + chunkSize);
        slice.forEach((o) => {
          if (!o.id) return;
          if (o.isTopLevelOrder) {
            batch.delete(doc(targetDb, 'orders', o.id));
          } else if (o.userId) {
            batch.delete(doc(targetDb, 'users', o.userId, 'orders', o.id));
          }
        });
        await batch.commit();
      }
    };
    try {
      await deleteFromDb(db, orders.filter((o) => o.sourceDb !== 'default'));
      if (defaultDb) {
        const defaultOrders = orders.filter((o) => o.sourceDb === 'default' || o.sourceDb === 'both');
        if (defaultOrders.length > 0) {
          await mirrorToDefaultDb('deleteAllOrders', (target) => deleteFromDb(target, defaultOrders));
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'collectionGroup:orders');
    }
  },

  async adjustUserPointsAdmin(uid: string, nextPoints: number): Promise<void> {
    const path = `users/${uid}`;
    const safePoints = Math.max(0, Math.min(1000000, Math.round(nextPoints)));
    const updateOnDb = async (targetDb: Firestore): Promise<boolean> => {
      const ref = doc(targetDb, 'users', uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) return false;
      await updateDoc(ref, {
        points: safePoints,
        updatedAt: serverTimestamp()
      });
      return true;
    };
    try {
      const updatedPrimary = await updateOnDb(db);
      if (defaultDb) {
        if (!updatedPrimary) {
          await updateOnDb(defaultDb);
        } else {
          void mirrorToDefaultDb(`adjustUserPoints:${uid}`, async (target) => {
            await updateOnDb(target);
          });
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async adjustUserPointsDeltaAdmin(uid: string, delta: number): Promise<void> {
    const path = `users/${uid}`;
    const applyTx = async (targetDb: Firestore): Promise<boolean> => {
      const userRef = doc(targetDb, 'users', uid);
      return runTransaction(targetDb, async (tx) => {
        const snap = await tx.get(userRef);
        if (!snap.exists()) return false;
        const cur = Number(snap.data()?.points ?? 0);
        const next = Math.max(0, Math.min(1000000, Math.round((Number.isFinite(cur) ? cur : 0) + delta)));
        tx.update(userRef, {
          points: next,
          updatedAt: serverTimestamp()
        });
        return true;
      });
    };
    try {
      const updatedPrimary = await applyTx(db);
      if (defaultDb) {
        if (!updatedPrimary) {
          await applyTx(defaultDb);
        } else {
          void mirrorToDefaultDb(`adjustUserPointsDelta:${uid}`, async (target) => {
            await applyTx(target);
          });
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async grantReferralRewardAdmin(
    invitedUser: UserProfile,
    inviterUser: UserProfile
  ): Promise<void> {
    const path = `users/${invitedUser.uid}`;
    const applyOnDb = async (targetDb: Firestore): Promise<boolean> => {
      const invitedRef = doc(targetDb, 'users', invitedUser.uid);
      const inviterRef = doc(targetDb, 'users', inviterUser.uid);
      return runTransaction(targetDb, async (tx) => {
        const invitedSnap = await tx.get(invitedRef);
        const inviterSnap = await tx.get(inviterRef);
        if (!invitedSnap.exists() || !inviterSnap.exists()) {
          return false;
        }
        if (invitedSnap.data()?.referralRewarded === true) {
          throw new Error('تم صرف مكافأة هذه الدعوة بالفعل.');
        }
        const inviterPts = Number(inviterSnap.data()?.points ?? 0);
        const invitedPts = Number(invitedSnap.data()?.points ?? 0);
        tx.update(inviterRef, {
          points: Math.min(1000000, Math.max(0, inviterPts + 30)),
          updatedAt: serverTimestamp()
        });
        tx.update(invitedRef, {
          points: Math.min(1000000, Math.max(0, invitedPts + 20)),
          referralRewarded: true,
          updatedAt: serverTimestamp()
        });
        return true;
      });
    };

    try {
      const donePrimary = await applyOnDb(db);
      if (defaultDb) {
        if (!donePrimary) {
          const doneDefault = await applyOnDb(defaultDb);
          if (!doneDefault) {
            throw new Error('تعذر العثور على حساب المدعو أو الداعي.');
          }
        } else {
          void mirrorToDefaultDb(`referralReward:${invitedUser.uid}`, async (target) => {
            await applyOnDb(target);
          });
        }
      } else if (!donePrimary) {
        throw new Error('تعذر العثور على حساب المدعو أو الداعي.');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async updateRedemptionRequestAdmin(
    req: RedemptionRequest,
    nextStatus: RedemptionStatus.COMPLETED | RedemptionStatus.REJECTED
  ): Promise<string | null> {
    const path = `redemption_requests/${req.id}`;
    const notifId = doc(collection(db, 'users', req.userId, 'notifications')).id;

    const applyOnDb = async (targetDb: Firestore): Promise<{ found: boolean; code: string | null }> => {
      const reqRef = doc(targetDb, 'redemption_requests', req.id);
      const userRef = doc(targetDb, 'users', req.userId);
      return runTransaction(targetDb, async (tx) => {
        const reqSnap = await tx.get(reqRef);
        if (!reqSnap.exists()) {
          return { found: false, code: null };
        }
        const reqData = reqSnap.data();
        if (reqData.status !== RedemptionStatus.PENDING) {
          throw new Error('تمت معالجة هذا الطلب مسبقاً.');
        }

        let issuedCode: string | null =
          (typeof reqData.generatedPromoCode === 'string' && reqData.generatedPromoCode.trim().toUpperCase()) ||
          req.generatedPromoCode?.trim().toUpperCase() ||
          null;

        if (nextStatus === RedemptionStatus.COMPLETED) {
          const userSnap = await tx.get(userRef);
          if (userSnap.exists()) {
            const curPts = Number(userSnap.data()?.points ?? 0);
            tx.update(userRef, {
              points: Math.max(0, curPts - req.pointsDeducted),
              updatedAt: serverTimestamp()
            });
          }

          const isPromoReward = req.rewardType === 'promo_code' || (req.discountPercent ?? 0) > 0;
          if (isPromoReward) {
            const pct = Math.min(50, Math.max(5, Math.round(req.discountPercent || 20)));
            if (!issuedCode || !isValidDocId(issuedCode)) {
              issuedCode = generateRedeemedPromoCode(pct);
            }
            tx.set(doc(targetDb, 'promo_codes', issuedCode), {
              code: issuedCode,
              discountPercent: pct,
              maxUses: 1,
              usedCount: 0,
              isActive: true,
              assignedToUserId: req.userId,
              updatedAt: serverTimestamp()
            });
          }

          const reqUpdate: Record<string, unknown> = {
            status: RedemptionStatus.COMPLETED,
            timestamp: serverTimestamp()
          };
          if (issuedCode) reqUpdate.generatedPromoCode = issuedCode;
          tx.update(reqRef, reqUpdate);

          const msg = issuedCode
            ? `تم تسليم مكافأة "${req.rewardTitle}" — كود الخصم الخاص بك: ${issuedCode}`
            : `تمت الموافقة وتنفيذ مكافأة "${req.rewardTitle}" بنجاح.`;
          tx.set(doc(targetDb, 'users', req.userId, 'notifications', notifId), {
            userId: req.userId,
            title: 'تم تنفيذ طلب استرداد النقاط',
            message: msg,
            body: msg,
            type: 'reward_update',
            ...(issuedCode ? { promoCode: issuedCode } : {}),
            senderName: 'إدارة 4R ONLINE',
            isRead: false,
            read: false,
            timestamp: serverTimestamp(),
            createdAt: serverTimestamp()
          });
        } else {
          tx.update(reqRef, {
            status: RedemptionStatus.REJECTED,
            timestamp: serverTimestamp()
          });
        }
        return { found: true, code: issuedCode };
      });
    };

    try {
      const resPrimary = await applyOnDb(db);
      if (defaultDb) {
        if (!resPrimary.found) {
          const resDefault = await applyOnDb(defaultDb);
          if (!resDefault.found) {
            throw new Error('طلب الاسترداد غير موجود.');
          }
          return resDefault.code;
        } else {
          void mirrorToDefaultDb(`redemption:${req.id}`, async (target) => {
            await applyOnDb(target);
          });
        }
      } else if (!resPrimary.found) {
        throw new Error('طلب الاسترداد غير موجود.');
      }
      return resPrimary.code;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteRedemptionRequestAdmin(requestId: string): Promise<void> {
    const path = `redemption_requests/${requestId}`;
    try {
      await deleteDoc(doc(db, 'redemption_requests', requestId));
      void mirrorToDefaultDb(`deleteRedemption:${requestId}`, (target) =>
        deleteDoc(doc(target, 'redemption_requests', requestId))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async saveRewardAdmin(rewardId: string, reward: RewardItem): Promise<void> {
    const path = `rewards/${rewardId}`;
    const payload = {
      title: reward.title.trim().slice(0, 120),
      description: reward.description.trim().slice(0, 500),
      requiredPoints: Math.max(1, Math.min(1000000, Math.round(reward.requiredPoints))),
      type: reward.type,
      discountPercent:
        reward.type === 'promo_code'
          ? Math.min(50, Math.max(5, Math.round(reward.discountPercent)))
          : 0,
      isActive: reward.isActive !== false,
      updatedAt: serverTimestamp()
    };
    try {
      await setDoc(doc(db, 'rewards', rewardId), payload);
      void mirrorToDefaultDb(`saveReward:${rewardId}`, (target) =>
        setDoc(doc(target, 'rewards', rewardId), payload)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async seedDefaultRewardsAdmin(): Promise<void> {
    const defaults: Array<{ id: string; item: Omit<RewardItem, 'id'> }> = [
      {
        id: 'reward_hydrogel_free',
        item: {
          title: 'اسكرينة هيدروجيل أصلية مجانية',
          description: 'تركيب اسكرينة حماية هيدروجيل أمامية لأي هاتف مجاناً.',
          requiredPoints: 150,
          type: 'free_item',
          discountPercent: 0,
          isActive: true
        }
      },
      {
        id: 'reward_cable_free',
        item: {
          title: 'كابل شحن سريع هدية',
          description: 'كابل شحن سريع PD / Type-C أو Lightning مجاناً عند استبدال النقاط.',
          requiredPoints: 280,
          type: 'free_item',
          discountPercent: 0,
          isActive: true
        }
      },
      {
        id: 'reward_promo_25',
        item: {
          title: 'برومو كود خصم 25%',
          description: 'توليد كود خصم فوري بقيمة 25% صالح لطلبك القادم.',
          requiredPoints: 200,
          type: 'promo_code',
          discountPercent: 25,
          isActive: true
        }
      },
      {
        id: 'reward_promo_50',
        item: {
          title: 'برومو كود خصم 50% VIP',
          description: 'توليد كود خصم VIP بقيمة 50% على الإكسسوارات أو خدمات المتجر.',
          requiredPoints: 450,
          type: 'promo_code',
          discountPercent: 50,
          isActive: true
        }
      }
    ];
    const seedOn = async (targetDb: Firestore) => {
      const batch = writeBatch(targetDb);
      defaults.forEach(({ id, item }) => {
        batch.set(doc(targetDb, 'rewards', id), {
          ...item,
          updatedAt: serverTimestamp()
        });
      });
      await batch.commit();
    };
    try {
      await seedOn(db);
      void mirrorToDefaultDb('seedDefaultRewards', seedOn);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'rewards');
    }
  },

  async deleteRewardAdmin(rewardId: string): Promise<void> {
    const path = `rewards/${rewardId}`;
    try {
      await deleteDoc(doc(db, 'rewards', rewardId));
      void mirrorToDefaultDb(`deleteReward:${rewardId}`, (target) =>
        deleteDoc(doc(target, 'rewards', rewardId))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async setDefaultPromoDisabled(code: string, disable: boolean): Promise<void> {
    const cleanCode = cleanPromoCodeKey(code);
    if (cleanCode.length < 2) return;
    const settingsRef = doc(db, 'store_settings', 'main');
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(settingsRef);
        const existing = snap.exists() ? snap.data() : {};
        const prevList: string[] = Array.isArray(existing.disabledDefaultPromos)
          ? existing.disabledDefaultPromos
              .filter((x): x is string => typeof x === 'string')
              .map((x) => cleanPromoCodeKey(x))
              .filter((x) => x.length >= 2)
          : [];
        const nextSet = new Set(prevList);
        if (disable) nextSet.add(cleanCode);
        else nextSet.delete(cleanCode);
        const nextList = Array.from(nextSet).slice(0, 20);

        const nextPayload: Record<string, unknown> = {
          shippingFeeEgp:
            typeof existing.shippingFeeEgp === 'number'
              ? existing.shippingFeeEgp
              : DEFAULT_LIVE_STORE_SETTINGS.shippingFeeEgp,
          freeShippingThresholdEgp:
            typeof existing.freeShippingThresholdEgp === 'number'
              ? existing.freeShippingThresholdEgp
              : DEFAULT_LIVE_STORE_SETTINGS.freeShippingThresholdEgp,
          vodafoneCashNumber:
            typeof existing.vodafoneCashNumber === 'string' && existing.vodafoneCashNumber.trim().length >= 8
              ? existing.vodafoneCashNumber.trim()
              : DEFAULT_LIVE_STORE_SETTINGS.vodafoneCashNumber,
          instapayNumber:
            typeof existing.instapayNumber === 'string' && existing.instapayNumber.trim().length >= 4
              ? existing.instapayNumber.trim()
              : DEFAULT_LIVE_STORE_SETTINGS.instapayNumber,
          categoryLabels:
            existing.categoryLabels && typeof existing.categoryLabels === 'object'
              ? existing.categoryLabels
              : {},
          customCategories:
            existing.customCategories && typeof existing.customCategories === 'object'
              ? existing.customCategories
              : {},
          disabledDefaultPromos: nextList,
          updatedAt: serverTimestamp()
        };
        if (typeof existing.storeNoticeBanner === 'string' && existing.storeNoticeBanner.trim()) {
          nextPayload.storeNoticeBanner = existing.storeNoticeBanner.trim().slice(0, 180);
        }
        if (typeof existing.androidAppUrl === 'string' && existing.androidAppUrl.trim()) {
          nextPayload.androidAppUrl = existing.androidAppUrl.trim().slice(0, 500);
        }
        tx.set(settingsRef, nextPayload);
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'store_settings/main');
    }
  },

  async savePromoCodeV2Admin(promo: PromoCodeV2): Promise<void> {
    const cleanCode = cleanPromoCodeKey(promo.code);
    if (cleanCode.length < 2) {
      throw new Error('كود الخصم يجب أن يحتوي على حرفين أو أرقام إنجليزية على الأقل.');
    }
    const targetId = promo.id && isValidDocId(promo.id) ? promo.id : cleanCode;
    const path = `promo_codes/${targetId}`;
    const payload: Record<string, unknown> = {
      code: cleanCode,
      discountPercent: Math.min(50, Math.max(1, Math.round(promo.discountPercent))),
      maxUses: Math.max(0, Math.round(promo.maxUses)),
      usedCount: Math.max(0, Math.round(promo.usedCount)),
      isActive: promo.isActive !== false,
      updatedAt: serverTimestamp()
    };
    const optAssigned = nonEmptyOrUndefined(promo.assignedToUserId, 128);
    if (optAssigned) payload.assignedToUserId = optAssigned;
    try {
      await setDoc(doc(db, 'promo_codes', targetId), payload);
      void mirrorToDefaultDb(`savePromoV2:${targetId}`, (target) =>
        setDoc(doc(target, 'promo_codes', targetId), payload)
      );
      if (promo.isActive !== false && StoreConfig.PROMO_RULES.some((r) => r.code === cleanCode)) {
        await storeRepository.setDefaultPromoDisabled(cleanCode, false);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deletePromoCodeV2Admin(docIdOrCode: string, code?: string): Promise<void> {
    const rawId = docIdOrCode.trim();
    const cleanCode = cleanPromoCodeKey(code ?? docIdOrCode);
    const path = `promo_codes/${rawId || cleanCode}`;
    const deleteOn = async (targetDb: Firestore) => {
      const batch = writeBatch(targetDb);
      if (isValidDocId(rawId)) {
        batch.delete(doc(targetDb, 'promo_codes', rawId));
      }
      if (cleanCode && isValidDocId(cleanCode) && cleanCode !== rawId) {
        batch.delete(doc(targetDb, 'promo_codes', cleanCode));
      }
      if (cleanCode) {
        if (isValidDocId(cleanCode)) {
          batch.delete(doc(targetDb, 'store_promos', cleanCode));
        }
        const [matchingPromosV1, matchingPromosV2] = await Promise.all([
          getDocs(query(collection(targetDb, 'store_promos'), where('code', '==', cleanCode))),
          getDocs(query(collection(targetDb, 'promo_codes'), where('code', '==', cleanCode)))
        ]);
        matchingPromosV1.docs.forEach((d) => {
          if (isValidDocId(d.id)) batch.delete(d.ref);
        });
        matchingPromosV2.docs.forEach((d) => {
          if (isValidDocId(d.id)) batch.delete(d.ref);
        });
      }
      await batch.commit();
    };
    try {
      await deleteOn(db);
      void mirrorToDefaultDb(`deletePromoV2:${rawId || cleanCode}`, deleteOn);
      if (cleanCode && StoreConfig.PROMO_RULES.some((r) => r.code === cleanCode)) {
        await storeRepository.setDefaultPromoDisabled(cleanCode, true);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async updateWarrantyStatusAdmin(
    customerUid: string,
    requestId: string,
    newStatus: string,
    adminNote?: string | null
  ): Promise<void> {
    const path = `users/${customerUid}/warranty_requests/${requestId}`;
    const optNote = nonEmptyOrUndefined(adminNote, 300);
    const payload: Record<string, unknown> = {
      status: newStatus,
      adminNote: optNote ?? deleteField(),
      updatedAt: serverTimestamp()
    };
    try {
      await updateDoc(doc(db, 'users', customerUid, 'warranty_requests', requestId), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deleteWarrantyRequestAdmin(customerUid: string, requestId: string): Promise<void> {
    const path = `users/${customerUid}/warranty_requests/${requestId}`;
    try {
      await deleteDoc(doc(db, 'users', customerUid, 'warranty_requests', requestId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async saveStoreSettings(settings: LiveStoreSettings): Promise<void> {
    const path = 'store_settings/main';
    const payload: Record<string, unknown> = {
      shippingFeeEgp: settings.shippingFeeEgp,
      freeShippingThresholdEgp: settings.freeShippingThresholdEgp,
      vodafoneCashNumber: settings.vodafoneCashNumber.trim().slice(0, 30),
      instapayNumber: settings.instapayNumber.trim().slice(0, 50),
      categoryLabels: settings.categoryLabels,
      customCategories: settings.customCategories,
      updatedAt: serverTimestamp()
    };
    const optNotice = nonEmptyOrUndefined(settings.storeNoticeBanner, 180);
    if (optNotice) payload.storeNoticeBanner = optNotice;
    const optAndroidUrl = nonEmptyOrUndefined(settings.androidAppUrl, 500);
    if (optAndroidUrl) payload.androidAppUrl = optAndroidUrl;
    if (Array.isArray(settings.disabledDefaultPromos) && settings.disabledDefaultPromos.length > 0) {
      payload.disabledDefaultPromos = Array.from(
        new Set(settings.disabledDefaultPromos.map((c) => cleanPromoCodeKey(c)).filter((c) => c.length >= 2))
      ).slice(0, 20);
    }
    const appConfigPayload = {
      appDownloadUrl: optAndroidUrl || StoreConfig.ANDROID_APK_URL,
      updatedAt: serverTimestamp()
    };
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'store_settings', 'main'), payload);
      batch.set(doc(db, 'app_config', 'general'), appConfigPayload);
      await batch.commit();
      void mirrorToDefaultDb('saveStoreSettings', async (target) => {
        const b = writeBatch(target);
        b.set(doc(target, 'store_settings', 'main'), payload);
        b.set(doc(target, 'app_config', 'general'), appConfigPayload);
        await b.commit();
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async saveDeveloperAuth(record: DeveloperAuthRecord): Promise<void> {
    const path = 'store_settings/developer_auth';
    try {
      await setDoc(doc(db, 'store_settings', 'developer_auth'), {
        username: record.username.trim().slice(0, 50),
        passwordHash: record.passwordHash,
        salt: record.salt,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async saveCatalogItem(itemId: string, item: RemoteCatalogItem): Promise<void> {
    const path = `store_catalog_items/${itemId}`;
    const payload: Record<string, unknown> = {
      itemKind: item.itemKind,
      titleAr: item.titleAr.trim().slice(0, 120),
      priceEgp: item.priceEgp,
      featuredDeal: Boolean(item.featuredDeal),
      warrantyMonths: Math.max(0, Math.min(60, Math.round(item.warrantyMonths))),
      requiresServerZone: Boolean(item.requiresServerZone),
      active: item.active !== false,
      updatedAt: serverTimestamp()
    };
    const addOpt = (k: string, val: string | null | undefined, max: number) => {
      const clean = nonEmptyOrUndefined(val, max);
      if (clean) payload[k] = clean;
    };
    addOpt('subtitleAr', item.subtitleAr, 180);
    addOpt('descriptionAr', item.descriptionAr, 500);
    addOpt('categoryKey', item.categoryKey, 64);
    addOpt('gameId', item.gameId, 64);
    addOpt('amountText', item.amountText, 80);
    addOpt('imageData', item.imageData, 350000);
    addOpt('nameEn', item.nameEn, 80);
    addOpt('currencyNameAr', item.currencyNameAr, 60);
    addOpt('deliveryTimeAr', item.deliveryTimeAr, 100);
    addOpt('idPlaceholderAr', item.idPlaceholderAr, 120);
    addOpt('zonePlaceholderAr', item.zonePlaceholderAr, 120);
    addOpt('badgeAr', item.badgeAr, 40);
    if (typeof item.originalPriceEgp === 'number' && item.originalPriceEgp > 0) {
      payload.originalPriceEgp = item.originalPriceEgp;
    }
    try {
      await setDoc(doc(db, 'store_catalog_items', itemId), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteCatalogItem(itemId: string): Promise<void> {
    const path = `store_catalog_items/${itemId}`;
    try {
      await deleteDoc(doc(db, 'store_catalog_items', itemId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async savePromoCode(promoId: string, promo: StorePromoCode): Promise<void> {
    const cleanCode = cleanPromoCodeKey(promo.code);
    if (cleanCode.length < 2) {
      throw new Error('كود الخصم يجب أن يتكون من حروف أو أرقام إنجليزية صالحة.');
    }
    const targetId = isValidDocId(promoId) ? promoId : cleanCode;
    const path = `store_promos/${targetId}`;
    const desc =
      promo.descriptionAr.trim().length >= 2
        ? promo.descriptionAr.trim().slice(0, 160)
        : promo.discountType === 'fixed'
          ? `خصم ${Math.round(promo.discountValue)} ج.م`
          : `خصم ${Math.round(promo.discountValue)}%`;
    const payload = {
      code: cleanCode,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      minOrderEgp: Math.max(0, promo.minOrderEgp),
      maxDiscountEgp: Math.max(0, promo.maxDiscountEgp),
      descriptionAr: desc,
      active: promo.active !== false,
      updatedAt: serverTimestamp()
    };
    try {
      await setDoc(doc(db, 'store_promos', targetId), payload);
      void mirrorToDefaultDb(`savePromoCode:${targetId}`, (target) =>
        setDoc(doc(target, 'store_promos', targetId), payload)
      );
      if (promo.active !== false && StoreConfig.PROMO_RULES.some((r) => r.code === cleanCode)) {
        await storeRepository.setDefaultPromoDisabled(cleanCode, false);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deletePromoCode(promoId: string, code?: string): Promise<void> {
    const rawId = promoId.trim();
    const cleanCode = cleanPromoCodeKey(code ?? promoId);
    const path = `store_promos/${rawId || cleanCode}`;
    const deleteOn = async (targetDb: Firestore) => {
      const batch = writeBatch(targetDb);
      if (isValidDocId(rawId)) {
        batch.delete(doc(targetDb, 'store_promos', rawId));
      }
      if (cleanCode && isValidDocId(cleanCode) && cleanCode !== rawId) {
        batch.delete(doc(targetDb, 'store_promos', cleanCode));
      }
      if (cleanCode) {
        if (isValidDocId(cleanCode)) {
          batch.delete(doc(targetDb, 'promo_codes', cleanCode));
        }
        const [matchingPromosV1, matchingPromosV2] = await Promise.all([
          getDocs(query(collection(targetDb, 'store_promos'), where('code', '==', cleanCode))),
          getDocs(query(collection(targetDb, 'promo_codes'), where('code', '==', cleanCode)))
        ]);
        matchingPromosV1.docs.forEach((d) => {
          if (isValidDocId(d.id)) batch.delete(d.ref);
        });
        matchingPromosV2.docs.forEach((d) => {
          if (isValidDocId(d.id)) batch.delete(d.ref);
        });
      }
      await batch.commit();
    };
    try {
      await deleteOn(db);
      void mirrorToDefaultDb(`deletePromoCode:${rawId || cleanCode}`, deleteOn);
      if (cleanCode && StoreConfig.PROMO_RULES.some((r) => r.code === cleanCode)) {
        await storeRepository.setDefaultPromoDisabled(cleanCode, true);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async saveAnnouncement(
    docId: string,
    ann: StoreAnnouncement,
    isEdit: boolean
  ): Promise<void> {
    const path = `store_announcements/${docId}`;
    const cleanTitle = ann.titleAr.trim().slice(0, 120);
    const cleanBody = ann.bodyAr.trim().slice(0, 1000);
    const safeKind = ann.kind === 'product' || ann.kind === 'alert' ? ann.kind : 'offer';
    const optPromo = nonEmptyOrUndefined(ann.promoCode ? cleanPromoCodeKey(ann.promoCode) : undefined, 24);
    const optGame = nonEmptyOrUndefined(ann.targetGameId, 64);
    const optCat = nonEmptyOrUndefined(ann.targetCategoryKey, 64);
    const optImg = nonEmptyOrUndefined(ann.imageData, 350000);

    const writeOnDb = async (targetDb: Firestore) => {
      let existingStoreCreatedAt: Timestamp | null = isEdit ? asTimestampOrNull(ann.createdAt) : null;
      let existingNotifCreatedAt: Timestamp | null = null;

      if (isEdit && !existingStoreCreatedAt) {
        const snap = await getDoc(doc(targetDb, 'store_announcements', docId));
        if (snap.exists()) {
          existingStoreCreatedAt = asTimestampOrNull(snap.data()?.createdAt);
        }
      }
      const notifSnap = await getDoc(doc(targetDb, 'notifications', docId));
      if (notifSnap.exists()) {
        existingNotifCreatedAt = asTimestampOrNull(notifSnap.data()?.createdAt);
      }

      const payload: Record<string, unknown> = {
        titleAr: cleanTitle,
        bodyAr: cleanBody,
        kind: safeKind,
        pinned: Boolean(ann.pinned),
        active: ann.active !== false,
        createdAt: existingStoreCreatedAt ?? serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (optPromo && optPromo.length >= 2) payload.promoCode = optPromo;
      if (optGame) payload.targetGameId = optGame;
      if (optCat) payload.targetCategoryKey = optCat;
      if (optImg) payload.imageData = optImg;

      const notifPayload: Record<string, unknown> = {
        title: cleanTitle,
        titleAr: cleanTitle,
        body: cleanBody,
        message: cleanBody,
        bodyAr: cleanBody,
        type: safeKind,
        kind: safeKind,
        pinned: Boolean(ann.pinned),
        isActive: ann.active !== false,
        active: ann.active !== false,
        timestamp: serverTimestamp(),
        createdAt: existingNotifCreatedAt ?? existingStoreCreatedAt ?? serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (optPromo && optPromo.length >= 2) notifPayload.promoCode = optPromo;
      if (optGame) notifPayload.targetGameId = optGame;
      if (optCat) notifPayload.targetCategoryKey = optCat;
      if (optImg) notifPayload.imageData = optImg;

      const batch = writeBatch(targetDb);
      batch.set(doc(targetDb, 'store_announcements', docId), payload);
      batch.set(doc(targetDb, 'notifications', docId), notifPayload);
      await batch.commit();
    };

    try {
      await writeOnDb(db);
      void mirrorToDefaultDb(`saveAnnouncement:${docId}`, writeOnDb);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteAnnouncement(docId: string): Promise<void> {
    const path = `store_announcements/${docId}`;
    const deleteOnDb = async (targetDb: Firestore) => {
      const batch = writeBatch(targetDb);
      batch.delete(doc(targetDb, 'store_announcements', docId));
      batch.delete(doc(targetDb, 'notifications', docId));
      await batch.commit();
    };
    try {
      await deleteOnDb(db);
      void mirrorToDefaultDb(`deleteAnnouncement:${docId}`, deleteOnDb);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
};

function mapAnnouncementDoc(
  id: string,
  d: Record<string, unknown>,
  sourceDb: 'primary' | 'default' = 'primary'
): StoreAnnouncement {
  return {
    id,
    titleAr: String(d.titleAr ?? d.title ?? ''),
    bodyAr: String(d.bodyAr ?? d.body ?? d.message ?? ''),
    kind: String(d.kind ?? (d.type === 'announcement' ? 'offer' : d.type) ?? 'offer'),
    promoCode: d.promoCode ? String(d.promoCode) : null,
    targetGameId: d.targetGameId ? String(d.targetGameId) : null,
    targetCategoryKey: d.targetCategoryKey ? String(d.targetCategoryKey) : null,
    imageData: d.imageData ? String(d.imageData) : null,
    pinned: Boolean(d.pinned),
    active: d.active !== undefined ? d.active !== false : d.isActive !== false,
    sourceDb,
    createdAt: (d.createdAt ?? d.timestamp) as Timestamp | undefined,
    updatedAt: (d.updatedAt ?? d.timestamp ?? d.createdAt) as Timestamp | undefined
  };
}

function mapPublicNotifToAnnouncement(
  id: string,
  d: Record<string, unknown>,
  sourceDb: 'primary' | 'default' = 'primary'
): StoreAnnouncement {
  const rawType = String(d.kind ?? d.type ?? 'offer');
  const safeKind = rawType === 'product' || rawType === 'alert' ? rawType : 'offer';
  return {
    id,
    titleAr: String(d.titleAr ?? d.title ?? 'إشعار من 4R ONLINE'),
    bodyAr: String(d.bodyAr ?? d.body ?? d.message ?? ''),
    kind: safeKind,
    promoCode: d.promoCode ? String(d.promoCode) : null,
    targetGameId: d.targetGameId ? String(d.targetGameId) : null,
    targetCategoryKey: d.targetCategoryKey ? String(d.targetCategoryKey) : null,
    imageData: d.imageData ? String(d.imageData) : null,
    pinned: Boolean(d.pinned),
    active: d.isActive !== undefined ? d.isActive !== false : d.active !== false,
    sourceDb,
    createdAt: (d.createdAt ?? d.timestamp) as Timestamp | undefined,
    updatedAt: (d.updatedAt ?? d.timestamp ?? d.createdAt) as Timestamp | undefined
  };
}

function mapUserNotificationDoc(
  id: string,
  fallbackUid: string,
  d: Record<string, unknown>,
  sourceDb: 'primary' | 'default' = 'primary'
): UserDirectNotification {
  const rawType = String(d.type ?? 'direct_message');
  const safeType: UserDirectNotification['type'] =
    rawType === 'order_update' || rawType === 'reward_update' || rawType === 'alert'
      ? rawType
      : 'direct_message';
  return {
    id,
    userId: String(d.userId ?? fallbackUid),
    title: String(d.title ?? 'رسالة من إدارة 4R ONLINE'),
    message: String(d.message ?? d.body ?? ''),
    body: d.body ? String(d.body) : null,
    type: safeType,
    promoCode: d.promoCode ? String(d.promoCode) : null,
    senderName: d.senderName ? String(d.senderName) : null,
    isRead: Boolean(d.isRead ?? d.read),
    sourceDb,
    timestamp: (d.timestamp ?? d.createdAt) as Timestamp | undefined,
    createdAt: (d.createdAt ?? d.timestamp) as Timestamp | undefined
  };
}

function mapOrderDoc(
  id: string,
  d: Record<string, unknown>,
  docPath = '',
  sourceDb: 'primary' | 'default' = 'primary'
): StoreOrder {
  const isTopLevelOrder = Boolean(docPath && !docPath.includes('/users/'));
  const subtotal = Number.isFinite(Number(d.subtotal))
    ? Number(d.subtotal)
    : Number.isFinite(Number(d.totalPrice))
      ? Number(d.totalPrice)
      : 0;
  const discount = Number.isFinite(Number(d.discount))
    ? Number(d.discount)
    : Number.isFinite(Number(d.discountAmount))
      ? Number(d.discountAmount)
      : 0;
  const totalAmount = Number.isFinite(Number(d.totalAmount))
    ? Number(d.totalAmount)
    : Number.isFinite(Number(d.finalPrice))
      ? Number(d.finalPrice)
      : subtotal;

  return {
    id,
    userId: String(d.userId ?? ''),
    orderNumber: String(d.orderNumber ?? (isTopLevelOrder ? `APP-${id.slice(0, 6).toUpperCase()}` : '')),
    status: String(d.status ?? OrderStatus.AWAITING_PAYMENT_REVIEW),
    paymentMethod: String(d.paymentMethod ?? PaymentMethod.VODAFONE_CASH),
    itemsSummary: String(d.itemsSummary ?? d.itemsDetails ?? ''),
    itemsCount: Number.isFinite(Number(d.itemsCount)) ? Number(d.itemsCount) : 1,
    subtotal,
    discount,
    shippingFee: Number.isFinite(Number(d.shippingFee)) ? Number(d.shippingFee) : 0,
    totalAmount,
    hasPhysicalItems:
      typeof d.hasPhysicalItems === 'boolean'
        ? d.hasPhysicalItems
        : d.orderType === 'product' || d.orderType === 'mixed',
    paymentVerified: Boolean(d.paymentVerified),
    payerPhone: d.payerPhone ? String(d.payerPhone) : null,
    transferredAmount: Number.isFinite(Number(d.transferredAmount)) ? Number(d.transferredAmount) : null,
    customerEmail: d.customerEmail
      ? String(d.customerEmail)
      : d.userEmail
        ? String(d.userEmail)
        : null,
    recipientName: d.recipientName
      ? String(d.recipientName)
      : d.userName
        ? String(d.userName)
        : null,
    phone: d.phone ? String(d.phone) : d.userPhone ? String(d.userPhone) : null,
    shippingAddress: d.shippingAddress ? String(d.shippingAddress) : null,
    topUpDetails: d.topUpDetails ? String(d.topUpDetails) : null,
    userName: d.userName ? String(d.userName) : null,
    appliedPromoCode: d.appliedPromoCode ? String(d.appliedPromoCode) : null,
    orderType: d.orderType ? String(d.orderType) : null,
    isTopLevelOrder,
    sourceDb,
    createdAt: (d.createdAt ?? d.timestamp) as Timestamp | undefined,
    updatedAt: (d.updatedAt ?? d.timestamp) as Timestamp | undefined
  };
}

function mapUserProfileDoc(
  uid: string,
  d: Record<string, unknown>,
  sourceDb: 'primary' | 'default' = 'primary'
): UserProfile {
  const numericPoints = Number(d.points ?? 0);
  return {
    uid: String(d.uid ?? uid),
    name: String(d.name ?? 'عميل 4R ONLINE'),
    email: String(d.email ?? ''),
    phone: String(d.phone ?? ''),
    points: Number.isFinite(numericPoints) ? Math.max(0, Math.round(numericPoints)) : 0,
    referralCode: String(d.referralCode ?? generateReferralCode(uid)),
    referredBy: d.referredBy ? String(d.referredBy) : null,
    role: d.role === 'admin' ? 'admin' : 'user',
    referralRewarded: Boolean(d.referralRewarded),
    sourceDb,
    createdAt: (d.createdAt ?? d.timestamp) as Timestamp | undefined,
    updatedAt: (d.updatedAt ?? d.timestamp ?? d.createdAt) as Timestamp | undefined
  };
}

function mapRewardDoc(id: string, d: Record<string, unknown>): RewardItem {
  return {
    id,
    title: String(d.title ?? ''),
    description: String(d.description ?? ''),
    requiredPoints: Number.isFinite(Number(d.requiredPoints)) ? Number(d.requiredPoints) : 100,
    type: d.type === 'promo_code' ? 'promo_code' : 'free_item',
    discountPercent: Number.isFinite(Number(d.discountPercent)) ? Number(d.discountPercent) : 0,
    isActive: d.isActive !== false,
    updatedAt: d.updatedAt as Timestamp | undefined
  };
}

function mapRedemptionDoc(
  id: string,
  d: Record<string, unknown>,
  sourceDb: 'primary' | 'default' = 'primary'
): RedemptionRequest {
  return {
    id,
    userId: String(d.userId ?? ''),
    userName: String(d.userName ?? ''),
    userEmail: String(d.userEmail ?? ''),
    userPhone: d.userPhone ? String(d.userPhone) : null,
    rewardId: d.rewardId ? String(d.rewardId) : null,
    rewardTitle: String(d.rewardTitle ?? ''),
    rewardType: d.rewardType === 'promo_code' ? 'promo_code' : 'free_item',
    discountPercent: Number.isFinite(Number(d.discountPercent)) ? Number(d.discountPercent) : 0,
    pointsDeducted: Number.isFinite(Number(d.pointsDeducted)) ? Number(d.pointsDeducted) : 0,
    generatedPromoCode: d.generatedPromoCode ? String(d.generatedPromoCode) : null,
    status: String(d.status ?? RedemptionStatus.PENDING),
    sourceDb,
    timestamp: (d.timestamp ?? d.createdAt) as Timestamp | undefined
  };
}

function mapTicketDoc(
  id: string,
  d: Record<string, unknown>,
  sourceDb: 'primary' | 'default' = 'primary'
): SupportTicket {
  return {
    id,
    userId: String(d.userId ?? ''),
    orderId: String(d.orderId ?? ''),
    orderNumber: String(d.orderNumber ?? ''),
    orderTotal: Number.isFinite(Number(d.orderTotal)) ? Number(d.orderTotal) : 0,
    paymentMethod: String(d.paymentMethod ?? PaymentMethod.VODAFONE_CASH),
    subject: String(d.subject ?? ''),
    status: String(d.status ?? TicketStatus.OPEN),
    lastMessage: String(d.lastMessage ?? ''),
    customerEmail: d.customerEmail ? String(d.customerEmail) : null,
    customerName: d.customerName ? String(d.customerName) : null,
    unreadForAdmin: Boolean(d.unreadForAdmin),
    unreadForCustomer: Boolean(d.unreadForCustomer),
    sourceDb,
    createdAt: (d.createdAt ?? d.timestamp) as Timestamp | undefined,
    updatedAt: (d.updatedAt ?? d.timestamp ?? d.createdAt) as Timestamp | undefined
  };
}

function mapWarrantyDoc(id: string, d: Record<string, unknown>): WarrantyReplacementRequest {
  return {
    id,
    userId: String(d.userId ?? ''),
    orderId: d.orderId ? String(d.orderId) : null,
    orderNumber: String(d.orderNumber ?? ''),
    purchaseTimestampMillis: Number.isFinite(Number(d.purchaseTimestampMillis))
      ? Number(d.purchaseTimestampMillis)
      : null,
    productId: String(d.productId ?? ''),
    productTitle: String(d.productTitle ?? ''),
    customerEmail: d.customerEmail ? String(d.customerEmail) : null,
    customerPhone: String(d.customerPhone ?? ''),
    issueDescription: String(d.issueDescription ?? ''),
    noCutConfirmed: Boolean(d.noCutConfirmed),
    noBreakConfirmed: Boolean(d.noBreakConfirmed),
    hasOriginalBoxConfirmed: Boolean(d.hasOriginalBoxConfirmed),
    status: String(d.status ?? 'pending'),
    adminNote: d.adminNote ? String(d.adminNote) : null,
    createdAt: (d.createdAt ?? d.timestamp) as Timestamp | undefined,
    updatedAt: (d.updatedAt ?? d.timestamp) as Timestamp | undefined
  };
}
