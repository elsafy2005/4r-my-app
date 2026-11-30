const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_store_123";
const BOB_UID = "bob_store_456";
const ADMIN_UID = "admin_4r_001";
const ADMIN_EMAIL = "zezosoly015@gmail.com";

const [emulatorHost, emulatorPortStr] = (
  process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085"
).split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Unauthenticated user: cannot read or write any 4R store subcollection", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(
    unauthDb.collection("users").doc(ALICE_UID).collection("cart_items").get()
  );
  await assertFails(
    unauthDb.collection("users").doc(ALICE_UID).collection("orders").get()
  );
  await assertFails(unauthDb.collectionGroup("orders").get());
});

test("Vodafone Cash & InstaPay Order: requires payerPhone, full transferredAmount, starts awaiting_payment_review, and blocks client verification", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID, {
    email: "bob@example.com",
    email_verified: true,
  }).firestore();
  const ts = new Date(Date.now() - 5000);

  // Valid Vodafone Cash order starts in awaiting_payment_review with paymentVerified = false
  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_vfc_1")
      .set({
        userId: ALICE_UID,
        orderNumber: "4R-100245",
        status: "awaiting_payment_review",
        paymentMethod: "vodafone_cash",
        itemsSummary: "شحن ببجي موبايل (660 UC) ×1",
        itemsCount: 1,
        subtotal: 480,
        discount: 0,
        shippingFee: 0,
        totalAmount: 480,
        hasPhysicalItems: false,
        paymentVerified: false,
        payerPhone: "01099887766",
        transferredAmount: 480,
        customerEmail: "alice@example.com",
        topUpDetails: "660 UC: ID 5123456789",
        createdAt: ts,
        updatedAt: ts,
      })
  );

  // Valid InstaPay order
  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_ip_1")
      .set({
        userId: ALICE_UID,
        orderNumber: "4R-100246",
        status: "awaiting_payment_review",
        paymentMethod: "instapay",
        itemsSummary: "شاحن GaN سريع 65W ×1",
        itemsCount: 1,
        subtotal: 749,
        discount: 0,
        shippingFee: 50,
        totalAmount: 799,
        hasPhysicalItems: true,
        paymentVerified: false,
        payerPhone: "01011223344",
        transferredAmount: 799,
        recipientName: "أحمد علي",
        phone: "01011223344",
        shippingAddress: "مدينة نصر، القاهرة",
        createdAt: ts,
        updatedAt: ts,
      })
  );

  // Reject underpaid transfer
  await assertFails(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_short")
      .set({
        userId: ALICE_UID,
        orderNumber: "4R-100247",
        status: "awaiting_payment_review",
        paymentMethod: "vodafone_cash",
        itemsSummary: "شحن ببجي (660 UC) ×1",
        itemsCount: 1,
        subtotal: 480,
        discount: 0,
        shippingFee: 0,
        totalAmount: 480,
        hasPhysicalItems: false,
        paymentVerified: false,
        payerPhone: "01099887766",
        transferredAmount: 300,
        createdAt: ts,
        updatedAt: ts,
      })
  );

  // Reject self-verifying paymentVerified: true or status: completed on create
  await assertFails(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_forged")
      .set({
        userId: ALICE_UID,
        orderNumber: "4R-100248",
        status: "processing",
        paymentMethod: "vodafone_cash",
        itemsSummary: "شحن ببجي (660 UC) ×1",
        itemsCount: 1,
        subtotal: 480,
        discount: 0,
        shippingFee: 0,
        totalAmount: 480,
        hasPhysicalItems: false,
        paymentVerified: true,
        payerPhone: "01099887766",
        transferredAmount: 480,
        createdAt: ts,
        updatedAt: ts,
      })
  );

  // Reject owner trying to self-approve paymentVerified
  await assertFails(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_vfc_1")
      .update({
        status: "processing",
        paymentVerified: true,
        updatedAt: new Date(Date.now() - 1000),
      })
  );

  // Owner can cancel while awaiting_payment_review
  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_ip_1")
      .update({
        status: "cancelled",
        updatedAt: new Date(Date.now() - 1000),
      })
  );

  // Cross-user isolation
  await assertFails(
    bobDb.collection("users").doc(ALICE_UID).collection("orders").get()
  );
  await assertFails(bobDb.collectionGroup("orders").get());
});

test("Admin: verified admin can list all orders via collectionGroup and confirm payment; unverified email spoofing fails", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const spoofedAdminDb = testEnv.authenticatedContext("spoof_uid", {
    email: ADMIN_EMAIL,
    email_verified: false,
  }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();

  const ts = new Date(Date.now() - 5000);
  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_admin_test")
      .set({
        userId: ALICE_UID,
        orderNumber: "4R-555111",
        status: "awaiting_payment_review",
        paymentMethod: "instapay",
        itemsSummary: "شحن فري فاير ×1",
        itemsCount: 1,
        subtotal: 265,
        discount: 0,
        shippingFee: 0,
        totalAmount: 265,
        hasPhysicalItems: false,
        paymentVerified: false,
        payerPhone: "01012345678",
        transferredAmount: 265,
        createdAt: ts,
        updatedAt: ts,
      })
  );

  // Spoofed admin with email_verified = false must fail
  await assertFails(spoofedAdminDb.collectionGroup("orders").get());
  await assertFails(
    spoofedAdminDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_admin_test")
      .update({
        status: "processing",
        paymentVerified: true,
        updatedAt: new Date(Date.now() - 1000),
      })
  );

  // Verified admin can list collectionGroup("orders") and confirm payment
  await assertSucceeds(adminDb.collectionGroup("orders").get());
  await assertSucceeds(
    adminDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_admin_test")
      .update({
        status: "processing",
        paymentVerified: true,
        updatedAt: new Date(Date.now() - 1000),
      })
  );

  // Verified admin can complete order, after which terminal lock blocks changes
  await assertSucceeds(
    adminDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_admin_test")
      .update({
        status: "completed",
        paymentVerified: true,
        updatedAt: new Date(Date.now() - 500),
      })
  );
  await assertFails(
    adminDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("ord_admin_test")
      .update({
        status: "cancelled",
        paymentVerified: false,
        updatedAt: new Date(Date.now() - 200),
      })
  );
});

test("Legacy pre-update orders ('card' without paymentVerified): admin can confirm/complete and owner can cancel, while client self-verify fails", async () => {
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const ts = new Date(Date.now() - 60000);

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("legacy_card_1")
      .set({
        userId: ALICE_UID,
        orderNumber: "TZ-401200",
        status: "pending",
        paymentMethod: "card",
        itemsSummary: "شاحن سريع ×1",
        itemsCount: 1,
        subtotal: 749,
        discount: 0,
        shippingFee: 50,
        totalAmount: 799,
        hasPhysicalItems: true,
        createdAt: ts,
        updatedAt: ts,
      });
    await db
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("legacy_card_2")
      .set({
        userId: ALICE_UID,
        orderNumber: "TZ-401201",
        status: "pending",
        paymentMethod: "card",
        itemsSummary: "شحن ببجي ×1",
        itemsCount: 1,
        subtotal: 480,
        discount: 0,
        shippingFee: 0,
        totalAmount: 480,
        hasPhysicalItems: false,
        createdAt: ts,
        updatedAt: ts,
      });
  });

  // Owner cannot self-verify a legacy order
  await assertFails(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("legacy_card_1")
      .update({
        status: "processing",
        paymentVerified: true,
        updatedAt: new Date(Date.now() - 1000),
      })
  );

  // Admin can confirm payment on legacy 'card' order
  await assertSucceeds(
    adminDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("legacy_card_1")
      .update({
        status: "processing",
        paymentVerified: true,
        updatedAt: new Date(Date.now() - 1000),
      })
  );

  // Owner can cancel legacy 'card' order that lacks paymentVerified
  await assertSucceeds(
    aliceDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("orders")
      .doc("legacy_card_2")
      .update({
        status: "cancelled",
        updatedAt: new Date(Date.now() - 1000),
      })
  );
});

test("Support Tickets: customer opens ticket for order, admin lists via collectionGroup and replies, role spoofing & cross-user blocked", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID, {
    email: "bob@example.com",
    email_verified: true,
  }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();
  const ts = new Date(Date.now() - 5000);

  const ticketRef = aliceDb
    .collection("users")
    .doc(ALICE_UID)
    .collection("tickets")
    .doc("tkt_order_1");

  // Customer creates ticket + initial customer message
  await assertSucceeds(
    ticketRef.set({
      userId: ALICE_UID,
      orderId: "ord_vfc_1",
      orderNumber: "4R-100245",
      orderTotal: 480,
      paymentMethod: "vodafone_cash",
      subject: "تأكيد تحويل فودافون كاش",
      status: "open",
      lastMessage: "تم التحويل من رقم 01099887766",
      customerEmail: "alice@example.com",
      customerName: "Alice",
      unreadForAdmin: true,
      unreadForCustomer: false,
      createdAt: ts,
      updatedAt: ts,
    })
  );

  await assertSucceeds(
    ticketRef.collection("messages").doc("msg_1").set({
      ticketId: "tkt_order_1",
      senderId: ALICE_UID,
      senderRole: "customer",
      senderName: "Alice",
      body: "تم التحويل من رقم 01099887766",
      createdAt: ts,
    })
  );

  // Customer cannot spoof admin role in ticket message
  await assertFails(
    ticketRef.collection("messages").doc("msg_spoof").set({
      ticketId: "tkt_order_1",
      senderId: ALICE_UID,
      senderRole: "admin",
      senderName: "المطور",
      body: "تم التاكيد",
      createdAt: ts,
    })
  );

  // Another user (Bob) cannot read Alice's tickets or messages
  await assertFails(bobDb.collectionGroup("tickets").get());
  await assertFails(
    bobDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("tickets")
      .doc("tkt_order_1")
      .collection("messages")
      .get()
  );

  // Admin can list all tickets via collectionGroup, reply as admin, and update status to answered
  await assertSucceeds(adminDb.collectionGroup("tickets").get());
  await assertSucceeds(
    adminDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("tickets")
      .doc("tkt_order_1")
      .collection("messages")
      .doc("msg_2")
      .set({
        ticketId: "tkt_order_1",
        senderId: ADMIN_UID,
        senderRole: "admin",
        senderName: "مطور 4R",
        body: "تم استلام التحويل وجاري الشحن الآن",
        createdAt: new Date(Date.now() - 1000),
      })
  );
  await assertSucceeds(
    adminDb
      .collection("users")
      .doc(ALICE_UID)
      .collection("tickets")
      .doc("tkt_order_1")
      .update({
        status: "answered",
        lastMessage: "تم استلام التحويل وجاري الشحن الآن",
        unreadForAdmin: false,
        unreadForCustomer: true,
        updatedAt: new Date(Date.now() - 1000),
      })
  );
});

test("Developer Program: admin manages live catalog, shipping settings, and developer_auth; customers can read catalog/main settings but cannot write or read developer_auth", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();
  const ts = new Date(Date.now() - 5000);

  // Admin writes live store settings (with customCategories) and developer_auth
  await assertSucceeds(
    adminDb.collection("store_settings").doc("main").set({
      shippingFeeEgp: 65,
      freeShippingThresholdEgp: 1200,
      vodafoneCashNumber: "01060842931",
      instapayNumber: "01014796589",
      categoryLabels: { chargers: "شواحن أصلية" },
      customCategories: { smart_watches: "ساعات ذكية" },
      updatedAt: ts,
    })
  );

  await assertSucceeds(
    adminDb.collection("store_settings").doc("developer_auth").set({
      username: "dev4r",
      passwordHash: "a".repeat(64),
      salt: "salt_value_123",
      updatedAt: ts,
    })
  );

  await assertSucceeds(
    adminDb.collection("store_catalog_items").doc("custom_acc_1").set({
      itemKind: "accessory",
      titleAr: "كابل آيفون أصلي",
      subtitleAr: "PD 30W",
      descriptionAr: "كابل أصلي للشحن السريع",
      categoryKey: "smart_watches",
      imageData: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      priceEgp: 350,
      active: true,
      updatedAt: ts,
    })
  );

  await assertSucceeds(
    adminDb.collection("store_catalog_items").doc("game_codm").set({
      itemKind: "game_title",
      titleAr: "كول أوف ديوتي موبايل",
      nameEn: "COD Mobile",
      currencyNameAr: "نقاط CP",
      deliveryTimeAr: "شحن فوري",
      idPlaceholderAr: "أدخل UID اللاعب",
      requiresServerZone: false,
      imageData: "https://example.com/codm.jpg",
      priceEgp: 0,
      active: true,
      updatedAt: ts,
    })
  );

  // Customer can read main settings & catalog and save custom game ID, cannot read developer_auth or write catalog
  await assertSucceeds(aliceDb.collection("store_settings").doc("main").get());
  await assertSucceeds(aliceDb.collection("store_catalog_items").get());
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("saved_accounts").doc("codm_1").set({
      userId: ALICE_UID,
      gameId: "game_codm",
      gameName: "كول أوف ديوتي موبايل",
      playerId: "6891234567",
      createdAt: ts,
      updatedAt: ts,
    })
  );
  await assertFails(aliceDb.collection("store_settings").doc("developer_auth").get());
  await assertFails(
    aliceDb.collection("store_settings").doc("main").update({
      shippingFeeEgp: 0,
      updatedAt: ts,
    })
  );
  await assertFails(
    aliceDb.collection("store_catalog_items").doc("custom_acc_1").update({
      priceEgp: 1,
      updatedAt: ts,
    })
  );
});

test("Marketing & UI Banners: admin manages promo codes, broadcast announcements, flash offers, and UI banners; customers read-only", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();
  const ts = new Date(Date.now() - 5000);

  // Admin creates promo code, announcement, UI banner slot, flash offer, and settings with notice banner
  await assertSucceeds(
    adminDb.collection("store_promos").doc("VIP20").set({
      code: "VIP20",
      discountType: "percent",
      discountValue: 20,
      minOrderEgp: 200,
      maxDiscountEgp: 400,
      descriptionAr: "خصم 20% بمناسبة العروض",
      active: true,
      updatedAt: ts,
    })
  );

  await assertSucceeds(
    adminDb.collection("store_announcements").doc("ann_1").set({
      titleAr: "عرض الأسبوع على شحن ببجي",
      bodyAr: "استخدم كود VIP20 واحصل على خصم 20% فوري على الشحن!",
      kind: "offer",
      promoCode: "VIP20",
      targetGameId: "pubg",
      pinned: true,
      active: true,
      createdAt: ts,
      updatedAt: ts,
    })
  );

  await assertSucceeds(
    adminDb.collection("store_catalog_items").doc("ui_hero_banner").set({
      itemKind: "ui_banner",
      titleAr: "عروض الصيف القوية من 4R",
      subtitleAr: "خصومات حتى 30% وشحن فوري",
      badgeAr: "عرض حصري • VIP20",
      imageData: "https://example.com/hero.jpg",
      priceEgp: 0,
      active: true,
      updatedAt: ts,
    })
  );

  await assertSucceeds(
    adminDb.collection("store_catalog_items").doc("offer_bundle_1").set({
      itemKind: "flash_offer",
      titleAr: "عرض السماعة + شاحن سريع",
      subtitleAr: "وفر 250 جنيه لفترة محدودة",
      descriptionAr: "سماعة جيمنج + شاحن PD 65W بسعر خاص",
      categoryKey: "gaming_gear",
      priceEgp: 950,
      originalPriceEgp: 1200,
      badgeAr: "وفر 21%",
      featuredDeal: true,
      active: true,
      updatedAt: ts,
    })
  );

  await assertSucceeds(
    adminDb.collection("store_settings").doc("main").set({
      shippingFeeEgp: 50,
      freeShippingThresholdEgp: 1000,
      vodafoneCashNumber: "01060842931",
      instapayNumber: "01014796589",
      storeNoticeBanner: "متاح الشحن الفوري طوال اليوم ⚡",
      categoryLabels: {},
      customCategories: {},
      updatedAt: ts,
    })
  );

  // Customers and unauthenticated guests can read public promos, announcements, catalog & main settings
  await assertSucceeds(aliceDb.collection("store_promos").get());
  await assertSucceeds(aliceDb.collection("store_announcements").get());
  await assertSucceeds(unauthDb.collection("store_promos").get());
  await assertSucceeds(unauthDb.collection("store_announcements").get());
  await assertSucceeds(unauthDb.collection("store_catalog_items").get());
  await assertSucceeds(unauthDb.collection("store_settings").doc("main").get());

  // Unauthenticated guests cannot read developer_auth or write/place orders
  await assertFails(unauthDb.collection("store_settings").doc("developer_auth").get());
  await assertFails(unauthDb.collection("store_settings").get());
  await assertFails(
    unauthDb.collection("users").doc("guest").collection("orders").doc("ord_g1").set({
      userId: "guest",
      orderNumber: "4R-000111",
      status: "pending",
      paymentMethod: "cash",
      itemsSummary: "شاحن ×1",
      itemsCount: 1,
      subtotal: 100,
      discount: 0,
      shippingFee: 50,
      totalAmount: 150,
      hasPhysicalItems: true,
      paymentVerified: false,
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Customers cannot create/modify promos or announcements
  await assertFails(
    aliceDb.collection("store_promos").doc("HACK99").set({
      code: "HACK99",
      discountType: "percent",
      discountValue: 90,
      minOrderEgp: 0,
      maxDiscountEgp: 5000,
      descriptionAr: "خصم غير مصرح",
      active: true,
      updatedAt: ts,
    })
  );
  await assertFails(
    aliceDb.collection("store_announcements").doc("ann_1").update({
      titleAr: "اختراق",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Reject invalid promo (>95% discount)
  await assertFails(
    adminDb.collection("store_promos").doc("BAD100").set({
      code: "BAD100",
      discountType: "percent",
      discountValue: 100,
      minOrderEgp: 0,
      maxDiscountEgp: 500,
      descriptionAr: "نسبة غير صالحة",
      active: true,
      updatedAt: ts,
    })
  );
});

test("Admin deletes test orders; Warranty products & 1-year replacement enforce no-cut, no-break, original-box conditions", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID, {
    email: "bob@example.com",
    email_verified: true,
  }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();
  const ts = new Date(Date.now() - 5000);

  // 1. Admin creates a warranty product specifically under warranty category
  await assertSucceeds(
    adminDb.collection("store_catalog_items").doc("war_cable_1").set({
      itemKind: "accessory",
      titleAr: "كابل أصلـي بضمان سنة",
      subtitleAr: "ضمان استبدال سنة كاملة",
      descriptionAr: "كابل تايب سي بضمان استبدال خلال سنة بدون قطع أو كسر مع العلبة",
      categoryKey: "warranty",
      priceEgp: 350,
      warrantyMonths: 12,
      featuredDeal: false,
      active: true,
      updatedAt: ts,
    })
  );

  // 2. Customer creates a test order; Bob cannot delete it, Admin CAN delete test orders
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("orders").doc("test_ord_1").set({
      userId: ALICE_UID,
      orderNumber: "4R-TEST01",
      status: "pending",
      paymentMethod: "cash",
      itemsSummary: "كابل أصلـي بضمان سنة ×1",
      itemsCount: 1,
      subtotal: 350,
      discount: 0,
      shippingFee: 50,
      totalAmount: 400,
      hasPhysicalItems: true,
      paymentVerified: false,
      recipientName: "أليس",
      phone: "01012345678",
      shippingAddress: "القاهرة",
      createdAt: ts,
      updatedAt: ts,
    })
  );
  await assertFails(
    bobDb.collection("users").doc(ALICE_UID).collection("orders").doc("test_ord_1").delete()
  );
  await assertSucceeds(
    adminDb.collection("users").doc(ALICE_UID).collection("orders").doc("test_ord_1").delete()
  );

  // 3. Warranty replacement request requires all 3 conditions to be true (noCut, noBreak, hasOriginalBox)
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).collection("warranty_requests").doc("wr_bad_cut").set({
      userId: ALICE_UID,
      orderNumber: "4R-TEST01",
      productId: "war_cable_1",
      productTitle: "كابل أصلـي بضمان سنة",
      customerPhone: "01012345678",
      issueDescription: "الكابل لا يشحن جيداً",
      noCutConfirmed: false,
      noBreakConfirmed: true,
      hasOriginalBoxConfirmed: true,
      status: "pending",
      createdAt: ts,
      updatedAt: ts,
    })
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).collection("warranty_requests").doc("wr_bad_box").set({
      userId: ALICE_UID,
      orderNumber: "4R-TEST01",
      productId: "war_cable_1",
      productTitle: "كابل أصلـي بضمان سنة",
      customerPhone: "01012345678",
      issueDescription: "توقف عن الشحن فجأة",
      noCutConfirmed: true,
      noBreakConfirmed: true,
      hasOriginalBoxConfirmed: false,
      status: "pending",
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Customer cannot self-approve warranty replacement
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).collection("warranty_requests").doc("wr_self_approve").set({
      userId: ALICE_UID,
      orderNumber: "4R-TEST01",
      productId: "war_cable_1",
      productTitle: "كابل أصلـي بضمان سنة",
      customerPhone: "01012345678",
      issueDescription: "توقف عن الشحن فجأة",
      noCutConfirmed: true,
      noBreakConfirmed: true,
      hasOriginalBoxConfirmed: true,
      status: "approved",
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Valid warranty replacement request succeeds
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("warranty_requests").doc("wr_ok_1").set({
      userId: ALICE_UID,
      orderNumber: "4R-TEST01",
      purchaseTimestampMillis: Date.now() - 86400000,
      productId: "war_cable_1",
      productTitle: "كابل أصلـي بضمان سنة",
      customerEmail: "alice@example.com",
      customerPhone: "01012345678",
      issueDescription: "توقف الكابل عن الشحن السريع بعد شهرين بدون أي قطع أو كسر",
      noCutConfirmed: true,
      noBreakConfirmed: true,
      hasOriginalBoxConfirmed: true,
      status: "pending",
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Bob cannot read or update Alice's warranty request
  await assertFails(
    bobDb.collection("users").doc(ALICE_UID).collection("warranty_requests").doc("wr_ok_1").get()
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).collection("warranty_requests").doc("wr_ok_1").update({
      status: "approved",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Admin can list via collectionGroup and update status
  await assertSucceeds(adminDb.collectionGroup("warranty_requests").get());
  await assertSucceeds(
    adminDb.collection("users").doc(ALICE_UID).collection("warranty_requests").doc("wr_ok_1").update({
      status: "approved",
      adminNote: "تمت الموافقة — تواصل معنا لإرسال البديل",
      updatedAt: new Date(Date.now() - 1000),
    })
  );
});

test("Android user profile registration & cross-platform notifications: allows nullable/timestamp-optional Kotlin payloads while locking points & role", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();
  const ts = new Date(Date.now() - 5000);

  // Android user creates profile without createdAt/updatedAt and with nullable fields + fcmToken
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).set({
      uid: ALICE_UID,
      name: "Alice Android",
      email: "alice@example.com",
      phone: null,
      points: 25,
      referralCode: "4R-AL99",
      referredBy: null,
      role: "user",
      fcmToken: "fcm_token_sample_123",
      platform: "android",
    })
  );

  // Client cannot self-escalate role or points
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      points: 9999,
    })
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      role: "admin",
    })
  );

  // Admin can create and update broadcast /notifications without createdAt locking update
  await assertSucceeds(
    adminDb.collection("notifications").doc("notif_1").set({
      title: "عرض خاص",
      message: "خصم 20% على شحن ببجي",
      type: "offer",
      isActive: true,
      timestamp: Date.now(),
    })
  );
  await assertSucceeds(
    adminDb.collection("notifications").doc("notif_1").update({
      isActive: false,
      updatedAt: ts,
    })
  );

  // Admin can send direct notification to user and user can mark read
  await assertSucceeds(
    adminDb.collection("users").doc(ALICE_UID).collection("notifications").doc("direct_1").set({
      userId: ALICE_UID,
      title: "تحديث طلب",
      message: "جاري شحن طلبك الآن",
      type: "order_update",
      senderName: "إدارة 4R ONLINE",
      read: false,
      createdAt: ts,
    })
  );
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("notifications").doc("direct_1").update({
      read: true,
    })
  );
});

test("Unified Web & Android dual-write orders: same payload succeeds in both users/{uid}/orders/{id} and /orders/{id}, customer can cancel, admin can confirm", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();
  const ts = new Date(Date.now() - 5000);

  const unifiedOrder = {
    userId: ALICE_UID,
    orderNumber: "4R-909111",
    status: "awaiting_payment_review",
    paymentMethod: "vodafone_cash",
    itemsSummary: "شحن ببجي (660 UC) ×1",
    itemsDetails: "شحن ببجي (660 UC) ×1",
    itemsCount: 1,
    subtotal: 480,
    totalPrice: 480,
    discount: 0,
    discountAmount: 0,
    shippingFee: 0,
    totalAmount: 480,
    finalPrice: 480,
    hasPhysicalItems: false,
    paymentVerified: false,
    payerPhone: "01099887766",
    transferredAmount: 480,
    userEmail: "alice@example.com",
    customerEmail: "alice@example.com",
    orderType: "topup",
    timestamp: ts,
    createdAt: ts,
    updatedAt: ts,
  };

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("orders").doc("unified_ord_1").set(unifiedOrder)
  );
  await assertSucceeds(
    aliceDb.collection("orders").doc("unified_ord_1").set(unifiedOrder)
  );

  // Admin confirms payment on both docs
  await assertSucceeds(
    adminDb.collection("users").doc(ALICE_UID).collection("orders").doc("unified_ord_1").update({
      status: "processing",
      paymentVerified: true,
      updatedAt: new Date(Date.now() - 1000),
      timestamp: new Date(Date.now() - 1000),
    })
  );
  await assertSucceeds(
    adminDb.collection("orders").doc("unified_ord_1").update({
      status: "processing",
      paymentVerified: true,
      updatedAt: new Date(Date.now() - 1000),
      timestamp: new Date(Date.now() - 1000),
    })
  );

  // Customer cancels a pending cash order on top-level /orders
  await assertSucceeds(
    aliceDb.collection("orders").doc("unified_ord_cash").set({
      ...unifiedOrder,
      paymentMethod: "cash",
      status: "pending",
      payerPhone: null,
      transferredAmount: null,
    })
  );
  await assertSucceeds(
    aliceDb.collection("orders").doc("unified_ord_cash").update({
      status: "cancelled",
      updatedAt: new Date(Date.now() - 500),
      timestamp: new Date(Date.now() - 500),
    })
  );
});

