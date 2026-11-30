import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CartItem,
  CartItemType,
  DEFAULT_LIVE_STORE_SETTINGS,
  DeveloperAuthRecord,
  LiveStoreSettings,
  OrderStatus,
  PaymentMethod,
  RemoteCatalogItem,
  SavedGameAccount,
  StoreAnnouncement,
  StoreOrder,
  StorePromoCode,
  SupportTicket,
  TicketMessage,
  TicketSenderRole,
  TicketStatus,
  WarrantyReplacementRequest
} from '../types/store';

function nonEmptyOrUndefined(val: string | null | undefined, maxLen: number): string | undefined {
  const clean = val?.trim();
  if (!clean) return undefined;
  return clean.slice(0, maxLen);
}

function safeTimestampMs(ts?: Timestamp | null): number {
  return ts ? ts.toMillis() : 0;
}

export const storeRepository = {
  // --- Public Store Listeners ---
  observeStoreSettings(onData: (settings: LiveStoreSettings) => void): Unsubscribe {
    const path = 'store_settings/main';
    return onSnapshot(
      doc(db, 'store_settings', 'main'),
      (snap) => {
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
              ? d.androidAppUrl
              : DEFAULT_LIVE_STORE_SETTINGS.androidAppUrl,
          categoryLabels:
            d.categoryLabels && typeof d.categoryLabels === 'object' ? (d.categoryLabels as Record<string, string>) : {},
          customCategories:
            d.customCategories && typeof d.customCategories === 'object' ? (d.customCategories as Record<string, string>) : {},
          updatedAt: d.updatedAt as Timestamp | undefined
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, path)
    );
  },

  observeRemoteCatalog(onData: (items: RemoteCatalogItem[]) => void): Unsubscribe {
    const path = 'store_catalog_items';
    return onSnapshot(
      collection(db, path),
      (snap) => {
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
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeStorePromos(onData: (promos: StorePromoCode[]) => void): Unsubscribe {
    const path = 'store_promos';
    return onSnapshot(
      collection(db, path),
      (snap) => {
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
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeStoreAnnouncements(onData: (items: StoreAnnouncement[]) => void): Unsubscribe {
    const path = 'store_announcements';
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const list: StoreAnnouncement[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            titleAr: String(d.titleAr ?? ''),
            bodyAr: String(d.bodyAr ?? ''),
            kind: String(d.kind ?? 'offer'),
            promoCode: d.promoCode ? String(d.promoCode) : null,
            targetGameId: d.targetGameId ? String(d.targetGameId) : null,
            targetCategoryKey: d.targetCategoryKey ? String(d.targetCategoryKey) : null,
            imageData: d.imageData ? String(d.imageData) : null,
            pinned: Boolean(d.pinned),
            active: d.active !== false,
            createdAt: d.createdAt as Timestamp | undefined,
            updatedAt: d.updatedAt as Timestamp | undefined
          };
        });
        list.sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return safeTimestampMs(b.updatedAt ?? b.createdAt) - safeTimestampMs(a.updatedAt ?? a.createdAt);
        });
        onData(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  // --- User-Scoped Listeners ---
  observeCartItems(uid: string, onData: (items: CartItem[]) => void): Unsubscribe {
    const path = `users/${uid}/cart_items`;
    const q = query(collection(db, 'users', uid, 'cart_items'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const items: CartItem[] = snap.docs.map((docSnap) => {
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
        });
        onData(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeOrders(uid: string, onData: (orders: StoreOrder[]) => void): Unsubscribe {
    const path = `users/${uid}/orders`;
    const q = query(collection(db, 'users', uid, 'orders'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const list: StoreOrder[] = snap.docs.map((docSnap) => mapOrderDoc(docSnap.id, docSnap.data()));
        onData(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeSavedAccounts(uid: string, onData: (accounts: SavedGameAccount[]) => void): Unsubscribe {
    const path = `users/${uid}/saved_accounts`;
    const q = query(collection(db, 'users', uid, 'saved_accounts'), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const list: SavedGameAccount[] = snap.docs.map((docSnap) => {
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
        });
        onData(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeFavoriteIds(uid: string, onData: (ids: Set<string>) => void): Unsubscribe {
    const path = `users/${uid}/favorites`;
    return onSnapshot(
      collection(db, 'users', uid, 'favorites'),
      (snap) => {
        const ids = new Set<string>();
        snap.docs.forEach((docSnap) => {
          const pid = String(docSnap.data().productId ?? docSnap.id);
          if (pid) ids.add(pid);
        });
        onData(ids);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeTickets(uid: string, onData: (tickets: SupportTicket[]) => void): Unsubscribe {
    const path = `users/${uid}/tickets`;
    const q = query(collection(db, 'users', uid, 'tickets'), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((docSnap) => mapTicketDoc(docSnap.id, docSnap.data()));
        onData(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeTicketMessages(
    customerUid: string,
    ticketId: string,
    onData: (messages: TicketMessage[]) => void
  ): Unsubscribe {
    const path = `users/${customerUid}/tickets/${ticketId}/messages`;
    const q = query(
      collection(db, 'users', customerUid, 'tickets', ticketId, 'messages'),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: TicketMessage[] = snap.docs.map((docSnap) => {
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
        onData(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeWarrantyRequests(
    uid: string,
    onData: (items: WarrantyReplacementRequest[]) => void
  ): Unsubscribe {
    const path = `users/${uid}/warranty_requests`;
    const q = query(collection(db, 'users', uid, 'warranty_requests'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        onData(snap.docs.map((docSnap) => mapWarrantyDoc(docSnap.id, docSnap.data())));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  // --- Admin Listeners ---
  observeDeveloperAuth(onData: (record: DeveloperAuthRecord | null) => void): Unsubscribe {
    const path = 'store_settings/developer_auth';
    return onSnapshot(
      doc(db, 'store_settings', 'developer_auth'),
      (snap) => {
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
      (err) => handleFirestoreError(err, OperationType.GET, path)
    );
  },

  observeAllOrdersForAdmin(onData: (orders: StoreOrder[]) => void): Unsubscribe {
    const path = 'collectionGroup:orders';
    return onSnapshot(
      collectionGroup(db, 'orders'),
      (snap) => {
        const list = snap.docs.map((docSnap) => mapOrderDoc(docSnap.id, docSnap.data()));
        list.sort((a, b) => safeTimestampMs(b.createdAt) - safeTimestampMs(a.createdAt));
        onData(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeAllTicketsForAdmin(onData: (tickets: SupportTicket[]) => void): Unsubscribe {
    const path = 'collectionGroup:tickets';
    return onSnapshot(
      collectionGroup(db, 'tickets'),
      (snap) => {
        const list = snap.docs.map((docSnap) => mapTicketDoc(docSnap.id, docSnap.data()));
        list.sort(
          (a, b) =>
            safeTimestampMs(b.updatedAt ?? b.createdAt) - safeTimestampMs(a.updatedAt ?? a.createdAt)
        );
        onData(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  },

  observeAllWarrantyRequestsForAdmin(
    onData: (items: WarrantyReplacementRequest[]) => void
  ): Unsubscribe {
    const path = 'collectionGroup:warranty_requests';
    return onSnapshot(
      collectionGroup(db, 'warranty_requests'),
      (snap) => {
        const list = snap.docs.map((docSnap) => mapWarrantyDoc(docSnap.id, docSnap.data()));
        list.sort(
          (a, b) =>
            safeTimestampMs(b.createdAt ?? b.updatedAt) - safeTimestampMs(a.createdAt ?? a.updatedAt)
        );
        onData(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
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
    recipientName?: string | null;
    phone?: string | null;
    shippingAddress?: string | null;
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
      recipientName,
      phone,
      shippingAddress
    } = params;

    const orderNumber = `4R-${100000 + Math.floor(Math.random() * 900000)}`;
    const hasPhysicalItems = cartItems.some((c) => c.itemType === CartItemType.ACCESSORY);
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
      itemsSummary: itemsSummary || 'طلب من متجر 4R',
      itemsCount: Math.max(1, itemsCount),
      subtotal,
      discount,
      shippingFee,
      totalAmount,
      hasPhysicalItems,
      paymentVerified: false,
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
    const optRecipient = nonEmptyOrUndefined(recipientName, 80);
    if (optRecipient) orderPayload.recipientName = optRecipient;
    const optPhone = nonEmptyOrUndefined(phone, 25);
    if (optPhone) orderPayload.phone = optPhone;
    const optAddr = nonEmptyOrUndefined(shippingAddress, 250);
    if (optAddr) orderPayload.shippingAddress = optAddr;
    const optTopUp = nonEmptyOrUndefined(topUpDetailsRaw, 200);
    if (optTopUp) orderPayload.topUpDetails = optTopUp;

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
  }): Promise<void> {
    const { customerUid, ticketId, senderUid, senderRole, senderName, body } = params;
    const cleanBody = body.trim().slice(0, 1000);
    const ticketRef = doc(db, 'users', customerUid, 'tickets', ticketId);
    const msgRef = doc(collection(db, 'users', customerUid, 'tickets', ticketId, 'messages'));
    const isAdminSender = senderRole === TicketSenderRole.ADMIN;

    try {
      const batch = writeBatch(db);
      batch.set(msgRef, {
        ticketId,
        senderId: senderUid,
        senderRole,
        senderName: (senderName.trim() || (isAdminSender ? 'مطور 4R' : 'عميل 4R')).slice(0, 80),
        body: cleanBody,
        createdAt: serverTimestamp()
      });
      batch.update(ticketRef, {
        status: isAdminSender ? TicketStatus.ANSWERED : TicketStatus.OPEN,
        lastMessage: cleanBody.slice(0, 500),
        unreadForAdmin: !isAdminSender,
        unreadForCustomer: isAdminSender,
        updatedAt: serverTimestamp()
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${customerUid}/tickets/${ticketId}`);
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
        lastMessage: ticket.lastMessage.slice(0, 500),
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
    paymentVerified: boolean
  ): Promise<void> {
    const path = `users/${customerUid}/orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'users', customerUid, 'orders', orderId), {
        status: newStatus,
        paymentVerified,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deleteOrderAdmin(customerUid: string, orderId: string): Promise<void> {
    const path = `users/${customerUid}/orders/${orderId}`;
    try {
      await deleteDoc(doc(db, 'users', customerUid, 'orders', orderId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async deleteAllOrdersAdmin(orders: StoreOrder[]): Promise<void> {
    try {
      const chunkSize = 400;
      for (let i = 0; i < orders.length; i += chunkSize) {
        const batch = writeBatch(db);
        const slice = orders.slice(i, i + chunkSize);
        slice.forEach((o) => {
          if (o.userId && o.id) {
            batch.delete(doc(db, 'users', o.userId, 'orders', o.id));
          }
        });
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'collectionGroup:orders');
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
    try {
      await setDoc(doc(db, 'store_settings', 'main'), payload);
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
    const path = `store_promos/${promoId}`;
    const desc =
      promo.descriptionAr.trim().length >= 2
        ? promo.descriptionAr.trim().slice(0, 160)
        : promo.discountType === 'fixed'
          ? `خصم ${Math.round(promo.discountValue)} ج.م`
          : `خصم ${Math.round(promo.discountValue)}%`;
    try {
      await setDoc(doc(db, 'store_promos', promoId), {
        code: promo.code.trim().toUpperCase().slice(0, 24),
        discountType: promo.discountType,
        discountValue: promo.discountValue,
        minOrderEgp: Math.max(0, promo.minOrderEgp),
        maxDiscountEgp: Math.max(0, promo.maxDiscountEgp),
        descriptionAr: desc,
        active: promo.active !== false,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deletePromoCode(promoId: string): Promise<void> {
    const path = `store_promos/${promoId}`;
    try {
      await deleteDoc(doc(db, 'store_promos', promoId));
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
    const payload: Record<string, unknown> = {
      titleAr: ann.titleAr.trim().slice(0, 120),
      bodyAr: ann.bodyAr.trim().slice(0, 1000),
      kind: ann.kind,
      pinned: Boolean(ann.pinned),
      active: ann.active !== false,
      createdAt: isEdit && ann.createdAt ? ann.createdAt : serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const optPromo = nonEmptyOrUndefined(ann.promoCode, 24);
    if (optPromo) payload.promoCode = optPromo;
    const optGame = nonEmptyOrUndefined(ann.targetGameId, 64);
    if (optGame) payload.targetGameId = optGame;
    const optCat = nonEmptyOrUndefined(ann.targetCategoryKey, 64);
    if (optCat) payload.targetCategoryKey = optCat;
    const optImg = nonEmptyOrUndefined(ann.imageData, 350000);
    if (optImg) payload.imageData = optImg;

    try {
      await setDoc(doc(db, 'store_announcements', docId), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteAnnouncement(docId: string): Promise<void> {
    const path = `store_announcements/${docId}`;
    try {
      await deleteDoc(doc(db, 'store_announcements', docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
};

function mapOrderDoc(id: string, d: Record<string, unknown>): StoreOrder {
  return {
    id,
    userId: String(d.userId ?? ''),
    orderNumber: String(d.orderNumber ?? ''),
    status: String(d.status ?? OrderStatus.AWAITING_PAYMENT_REVIEW),
    paymentMethod: String(d.paymentMethod ?? PaymentMethod.VODAFONE_CASH),
    itemsSummary: String(d.itemsSummary ?? ''),
    itemsCount: typeof d.itemsCount === 'number' ? d.itemsCount : 1,
    subtotal: typeof d.subtotal === 'number' ? d.subtotal : 0,
    discount: typeof d.discount === 'number' ? d.discount : 0,
    shippingFee: typeof d.shippingFee === 'number' ? d.shippingFee : 0,
    totalAmount: typeof d.totalAmount === 'number' ? d.totalAmount : 0,
    hasPhysicalItems: Boolean(d.hasPhysicalItems),
    paymentVerified: Boolean(d.paymentVerified),
    payerPhone: d.payerPhone ? String(d.payerPhone) : null,
    transferredAmount: typeof d.transferredAmount === 'number' ? d.transferredAmount : null,
    customerEmail: d.customerEmail ? String(d.customerEmail) : null,
    recipientName: d.recipientName ? String(d.recipientName) : null,
    phone: d.phone ? String(d.phone) : null,
    shippingAddress: d.shippingAddress ? String(d.shippingAddress) : null,
    topUpDetails: d.topUpDetails ? String(d.topUpDetails) : null,
    createdAt: d.createdAt as Timestamp | undefined,
    updatedAt: d.updatedAt as Timestamp | undefined
  };
}

function mapTicketDoc(id: string, d: Record<string, unknown>): SupportTicket {
  return {
    id,
    userId: String(d.userId ?? ''),
    orderId: String(d.orderId ?? ''),
    orderNumber: String(d.orderNumber ?? ''),
    orderTotal: typeof d.orderTotal === 'number' ? d.orderTotal : 0,
    paymentMethod: String(d.paymentMethod ?? PaymentMethod.VODAFONE_CASH),
    subject: String(d.subject ?? ''),
    status: String(d.status ?? TicketStatus.OPEN),
    lastMessage: String(d.lastMessage ?? ''),
    customerEmail: d.customerEmail ? String(d.customerEmail) : null,
    customerName: d.customerName ? String(d.customerName) : null,
    unreadForAdmin: Boolean(d.unreadForAdmin),
    unreadForCustomer: Boolean(d.unreadForCustomer),
    createdAt: d.createdAt as Timestamp | undefined,
    updatedAt: d.updatedAt as Timestamp | undefined
  };
}

function mapWarrantyDoc(id: string, d: Record<string, unknown>): WarrantyReplacementRequest {
  return {
    id,
    userId: String(d.userId ?? ''),
    orderId: d.orderId ? String(d.orderId) : null,
    orderNumber: String(d.orderNumber ?? ''),
    purchaseTimestampMillis:
      typeof d.purchaseTimestampMillis === 'number' ? d.purchaseTimestampMillis : null,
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
    createdAt: d.createdAt as Timestamp | undefined,
    updatedAt: d.updatedAt as Timestamp | undefined
  };
}
