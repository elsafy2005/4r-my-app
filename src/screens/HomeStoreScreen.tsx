import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  Download,
  Flame,
  Gamepad2,
  Heart,
  Megaphone,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Wrench,
  X
} from 'lucide-react';
import { formatEgp } from '../config/storeConfig';
import { useStore } from '../context/StoreContext';
import { STORE_ASSET_IMAGES } from '../data/storeCatalog';
import {
  allStoreFilterEntries,
  calcDiscountPercent,
  FlashOfferDeal,
  normalizeAndroidAppUrl,
  ProductItem,
  productHasOneYearWarranty,
  StoreCategory,
  StoreUiSlots
} from '../types/store';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { categoryIconForKey, StoreCatalogImage } from '../components/StoreUiComponents';
import { CreateWarrantyReplacementModal } from '../components/WarrantyReplacementModal';

export const HomeStoreScreen: React.FC = () => {
  const {
    currentUser,
    isSignedIn,
    isAdminUser,
    isDarkTheme,
    toggleTheme,
    storeSettings,
    activeAnnouncements,
    unreadAnnouncementsCount,
    setAnnouncementsSheetOpen,
    openDeveloperStudio,
    selectedCategoryKey,
    setSelectedCategoryKey,
    searchQuery,
    setSearchQuery,
    accessories,
    filteredAccessories,
    productReviews,
    games,
    flashOffers,
    uiSlots,
    favoriteIds,
    orders,
    setActiveTab,
    setSelectedGameId,
    addAccessoryToCart,
    addFlashOfferToCart,
    toggleFavorite,
    submitWarrantyRequest,
    submitProductReview,
    removeProductReviewCommentAdmin,
    deleteProductReview,
    promptGuestSignIn,
    showMessage
  } = useStore();

  const [detailProduct, setDetailProduct] = useState<ProductItem | null>(null);
  const [warrantyModalProduct, setWarrantyModalProduct] = useState<ProductItem | null>(null);
  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);

  const handleTitleSecretTap = () => {
    if (!isAdminUser) return;
    const now = Date.now();
    if (now - lastTapRef.current > 1500) {
      tapCountRef.current = 0;
    }
    lastTapRef.current = now;
    tapCountRef.current += 1;
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      openDeveloperStudio();
    }
  };

  const filterEntries = useMemo(() => allStoreFilterEntries(storeSettings), [storeSettings]);
  const topAnnouncement = activeAnnouncements[0] ?? null;

  const storeLogoSrc = uiSlots[StoreUiSlots.STORE_LOGO]?.imageData || STORE_ASSET_IMAGES.appLogo;
  const heroBannerSrc = uiSlots[StoreUiSlots.HERO_BANNER]?.imageData || STORE_ASSET_IMAGES.heroBanner;
  const accessoriesBannerSrc =
    uiSlots[StoreUiSlots.ACCESSORIES_BANNER]?.imageData || STORE_ASSET_IMAGES.accessoriesBanner;
  const gamingBannerSrc =
    uiSlots[StoreUiSlots.GAMING_BANNER]?.imageData || STORE_ASSET_IMAGES.gamingBanner;

  const androidAppUrl = useMemo(
    () => normalizeAndroidAppUrl(storeSettings.androidAppUrl),
    [storeSettings.androidAppUrl]
  );

  const activeDetailProduct = useMemo(() => {
    if (!detailProduct) return null;
    return accessories.find((a) => a.id === detailProduct.id) ?? detailProduct;
  }, [accessories, detailProduct]);

  const detailProductReviews = useMemo(() => {
    if (!activeDetailProduct) return [];
    return productReviews.filter((r) => r.productId === activeDetailProduct.id);
  }, [activeDetailProduct, productReviews]);

  const handleFlashOfferClick = (offer: FlashOfferDeal) => {
    if (!offer.isFromFlashCatalog) {
      const matched = accessories.find((a) => a.id === offer.id);
      if (matched) {
        setDetailProduct(matched);
        return;
      }
    }
    void addFlashOfferToCart(offer);
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div
          onClick={handleTitleSecretTap}
          className={`flex items-center gap-3 ${isAdminUser ? 'cursor-pointer select-none' : ''}`}
        >
          <img
            src={storeLogoSrc}
            alt="4R"
            decoding="async"
            className="w-11 h-11 rounded-2xl object-cover border border-cyan-400/30 shadow-md"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-tight">4R ONLINE</h1>
              {isAdminUser && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDeveloperStudio();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-indigo-400 text-[10px] font-bold hover:bg-indigo-500/25 cursor-pointer"
                >
                  <Wrench className="w-3 h-3" />
                  المطور
                </button>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)]">إكسسوارات الموبايل وشحن الألعاب الفوري</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {androidAppUrl ? (
            <a
              href={androidAppUrl}
              target={androidAppUrl.startsWith('/') ? undefined : '_blank'}
              rel="noopener noreferrer"
              download="4R.ONLINE.apk"
              onClick={() => showMessage('جاري بدء تنزيل ملف البرنامج (APK)...')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-700 dark:text-emerald-300 font-bold px-3 py-1.5 text-xs hover:bg-emerald-500/25 transition"
              title="تحميل برنامج 4R للأندرويد (APK)"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>تحميل البرنامج (APK)</span>
            </a>
          ) : isAdminUser ? (
            <button
              type="button"
              onClick={() => openDeveloperStudio('settings')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 border border-dashed border-emerald-400/50 text-emerald-400 font-bold px-2.5 py-1.5 text-xs hover:bg-emerald-500/20 transition cursor-pointer"
              title="إضافة رابط تحميل ملف APK للعملاء"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>ربط ملف APK</span>
            </button>
          ) : null}
          <PWAInstallButton compact />

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-main)] hover:border-[var(--primary)] transition cursor-pointer"
            title={isDarkTheme ? 'الوضع النهاري' : 'الوضع الليلي'}
          >
            {isDarkTheme ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          </button>

          <button
            type="button"
            onClick={() => setAnnouncementsSheetOpen(true)}
            className="relative p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-main)] hover:border-[var(--primary)] transition cursor-pointer"
            title="الإشعارات والعروض"
          >
            <Bell className="w-4 h-4" />
            {unreadAnnouncementsCount > 0 && (
              <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                {unreadAnnouncementsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('topup')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-400 text-xs font-extrabold hover:bg-amber-500/25 transition cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" />
            شحن الألعاب
          </button>
        </div>
      </header>

      {/* Live Store Notice Banner */}
      {storeSettings.storeNoticeBanner && storeSettings.storeNoticeBanner.trim().length > 0 && (
        <div className="rounded-2xl bg-cyan-500/12 border border-cyan-400/35 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-cyan-300">
          <Megaphone className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{storeSettings.storeNoticeBanner}</span>
        </div>
      )}

      {/* Top Announcement Strip */}
      {topAnnouncement && (
        <button
          type="button"
          onClick={() => setAnnouncementsSheetOpen(true)}
          className="w-full text-right rounded-2xl bg-gradient-to-l from-amber-500/15 via-[var(--bg-card)] to-cyan-500/15 border border-amber-400/30 p-3.5 flex items-center justify-between gap-3 hover:border-amber-400/60 transition cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">{topAnnouncement.titleAr}</p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">{topAnnouncement.bodyAr}</p>
            </div>
          </div>
          <span className="shrink-0 text-[11px] font-bold text-[var(--primary)]">عرض الكل</span>
        </button>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث عن شاحن سريع، سماعة، مبرد، أو جراب..."
          className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-10 py-3 text-sm focus:outline-none focus:border-[var(--primary)] transition"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute left-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Hero + Split Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 relative h-48 sm:h-56 rounded-3xl overflow-hidden border border-[var(--border-color)] shadow-lg">
          <img
            src={heroBannerSrc}
            alt="متجر 4R"
            decoding="async"
            fetchPriority="high"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#0A101F]/95 via-[#0A101F]/70 to-transparent p-5 flex flex-col justify-between">
            <span className="self-start px-3 py-1 rounded-xl bg-cyan-400/20 border border-cyan-400/40 text-cyan-300 text-[11px] font-extrabold">
              تشكيلة 4R الأصلية
            </span>
            <div className="space-y-1.5 max-w-md">
              <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
                أقوى إكسسوارات الموبايل وشحن الألعاب في مصر
              </h2>
              <p className="text-xs text-slate-300">
                شحن فوري للألعاب • توصيل سريع • كود خصم <strong className="text-amber-400">4R10</strong>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
          <button
            type="button"
            onClick={() => setSelectedCategoryKey(StoreCategory.CHARGERS)}
            className="relative h-28 lg:h-[106px] rounded-2xl overflow-hidden border border-[var(--border-color)] text-right group cursor-pointer"
          >
            <img
              src={accessoriesBannerSrc}
              alt="إكسسوارات الموبايل"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 flex flex-col justify-end">
              <span className="text-xs font-extrabold text-white">إكسسوارات الموبايل</span>
              <span className="text-[10px] text-cyan-300">شواحن • سماعات • حماية</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('topup')}
            className="relative h-28 lg:h-[106px] rounded-2xl overflow-hidden border border-[var(--border-color)] text-right group cursor-pointer"
          >
            <img
              src={gamingBannerSrc}
              alt="شحن الألعاب"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 flex flex-col justify-end">
              <span className="text-xs font-extrabold text-white">شحن الألعاب الفوري</span>
              <span className="text-[10px] text-amber-300">ببجي • فري فاير • فالورانت</span>
            </div>
          </button>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {filterEntries.map(([key, label]) => {
          const Icon = categoryIconForKey(key);
          const selected = selectedCategoryKey === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                if (key === StoreCategory.GAME_TOPUP) {
                  setActiveTab('topup');
                } else {
                  setSelectedCategoryKey(key);
                }
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                selected
                  ? 'bg-[var(--primary)] text-slate-950 border-transparent shadow-sm'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Warranty Banner when Warranty category selected */}
      {selectedCategoryKey === StoreCategory.WARRANTY && (
        <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-emerald-400">قسم الاستبدال والضمان — سنة كاملة</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                منتجات هذا القسم مشمولة بضمان استبدال لمدة 12 شهراً بشرط عدم القطع أو الكسر وتوفر العلبة الأصلية.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWarrantyModalProduct(filteredAccessories[0] ?? accessories[0] ?? null)}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 transition cursor-pointer"
          >
            تقديم طلب استبدال
          </button>
        </div>
      )}

      {/* Flash Offers Carousel */}
      {flashOffers.length > 0 && selectedCategoryKey === StoreCategory.ALL && !searchQuery.trim() && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400" />
              <h2 className="text-base sm:text-lg font-extrabold">أقوى العروض والخصومات</h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">لفترة محدودة</span>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {flashOffers.map((offer) => {
              const discPct = calcDiscountPercent(offer.priceEgp, offer.originalPriceEgp);
              return (
                <div
                  key={offer.id}
                  onClick={() => handleFlashOfferClick(offer)}
                  className="shrink-0 w-60 rounded-2xl bg-[var(--bg-card)] border border-amber-400/30 p-3 flex flex-col justify-between gap-2.5 hover:border-amber-400 transition cursor-pointer"
                >
                  <div className="relative">
                    <StoreCatalogImage
                      imageData={offer.imageData}
                      imageUrl={offer.imageUrl}
                      categoryKey={offer.categoryKey}
                      accentColor={offer.accentColor}
                      alt={offer.titleAr}
                      className="w-full h-28 rounded-xl"
                    />
                    {discPct > 0 && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold">
                        -{discPct}%
                      </span>
                    )}
                    {offer.badgeAr && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-lg bg-black/75 text-amber-300 text-[10px] font-bold">
                        {offer.badgeAr}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xs font-extrabold line-clamp-1">{offer.titleAr}</h3>
                    <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">{offer.subtitleAr}</p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-sm font-black text-amber-400">{formatEgp(offer.priceEgp)}</span>
                      {offer.originalPriceEgp && (
                        <span className="text-[10px] text-[var(--text-muted)] line-through mr-1.5">
                          {formatEgp(offer.originalPriceEgp)}
                        </span>
                      )}
                    </div>
                    <span className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center">
                      <Plus className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Quick Games Carousel */}
      {games.length > 0 && selectedCategoryKey === StoreCategory.ALL && !searchQuery.trim() && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-[var(--primary)]" />
              <h2 className="text-base sm:text-lg font-extrabold">اشحن لعبتك في ثوانٍ</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('topup')}
              className="text-xs font-bold text-[var(--primary)] hover:underline cursor-pointer"
            >
              كل الألعاب
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {games.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => {
                  setSelectedGameId(game.id);
                  setActiveTab('topup');
                }}
                className="shrink-0 w-36 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden text-right hover:border-[var(--primary)] transition cursor-pointer"
              >
                <StoreCatalogImage
                  imageData={game.imageData}
                  imageUrl={game.imageUrl}
                  categoryKey={StoreCategory.GAME_TOPUP}
                  accentColor={game.accentColor}
                  alt={game.nameAr}
                  className="w-full h-24"
                />
                <div className="p-2.5">
                  <p className="text-xs font-extrabold truncate">{game.nameAr}</p>
                  <p className="text-[10px] text-[var(--text-muted)] truncate">{game.currencyNameAr}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Accessories Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold">إكسسوارات الموبايل المختارة</h2>
          <span className="text-xs text-[var(--text-muted)]">{filteredAccessories.length} منتج</span>
        </div>

        {filteredAccessories.length === 0 ? (
          <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] p-10 text-center space-y-2">
            <Search className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <p className="font-bold text-sm">لا توجد منتجات مطابقة لبحثك</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryKey(StoreCategory.ALL);
              }}
              className="text-xs font-bold text-[var(--primary)] hover:underline cursor-pointer"
            >
              عرض جميع المنتجات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredAccessories.map((product) => {
              const isFav = favoriteIds.has(product.id);
              const hasWarranty = productHasOneYearWarranty(product);
              return (
                <div
                  key={product.id}
                  onClick={() => setDetailProduct(product)}
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 flex flex-col justify-between gap-2.5 hover:border-[var(--primary)] transition cursor-pointer group"
                >
                  <div className="space-y-2.5">
                    <div className="relative">
                      <StoreCatalogImage
                        imageData={product.imageData}
                        imageUrl={product.imageUrl}
                        categoryKey={product.categoryKey}
                        accentColor={product.accentColor}
                        alt={product.titleAr}
                        className="w-full h-32 sm:h-36 rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleFavorite(product.id);
                        }}
                        className="absolute top-2 left-2 w-8 h-8 rounded-xl bg-black/65 flex items-center justify-center hover:bg-black/80 transition cursor-pointer"
                        title="المفضلة"
                      >
                        <Heart
                          className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-white'}`}
                        />
                      </button>

                      {product.badgeAr && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-black/70 text-amber-300 text-[10px] font-bold">
                          {product.badgeAr}
                        </span>
                      )}

                      {hasWarranty && (
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/90 text-slate-950 text-[10px] font-extrabold">
                          <ShieldCheck className="w-3 h-3" />
                          ضمان سنة
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-xs sm:text-sm font-extrabold line-clamp-2 leading-snug">
                        {product.titleAr}
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                        {product.subtitleAr}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-color)]/60">
                    <div>
                      <div className="text-sm sm:text-base font-black text-[var(--primary)]">
                        {formatEgp(product.priceEgp)}
                      </div>
                      <div className="flex items-center gap-2">
                        {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp && (
                          <span className="text-[10px] text-[var(--text-muted)] line-through">
                            {formatEgp(product.originalPriceEgp)}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-400">
                          <Star className="w-3 h-3 fill-amber-400" />
                          {product.rating.toFixed(1)}
                          {product.reviewCount && product.reviewCount > 0
                            ? ` (${product.reviewCount})`
                            : ''}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void addAccessoryToCart(product, 1);
                      }}
                      className="w-9 h-9 rounded-xl bg-[var(--primary)] text-slate-950 flex items-center justify-center hover:opacity-90 active:scale-95 transition shrink-0 cursor-pointer"
                      title="إضافة للسلة"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ProductDetailModal
        product={activeDetailProduct}
        isFavorite={activeDetailProduct ? favoriteIds.has(activeDetailProduct.id) : false}
        reviews={detailProductReviews}
        currentUserId={currentUser?.uid ?? null}
        isAdminUser={isAdminUser}
        isSignedIn={isSignedIn}
        onClose={() => setDetailProduct(null)}
        onToggleFavorite={() => activeDetailProduct && void toggleFavorite(activeDetailProduct.id)}
        onAddToCart={async (qty) => {
          if (activeDetailProduct) await addAccessoryToCart(activeDetailProduct, qty);
        }}
        onRequestWarranty={() => setWarrantyModalProduct(activeDetailProduct)}
        onSubmitReview={submitProductReview}
        onRemoveReviewComment={removeProductReviewCommentAdmin}
        onDeleteReview={deleteProductReview}
        onPromptSignIn={() =>
          promptGuestSignIn('سجّل دخولك بحساب Google لتقييم المنتج وإضافة تعليقك.')
        }
      />

      <CreateWarrantyReplacementModal
        open={Boolean(warrantyModalProduct)}
        preselectedProduct={warrantyModalProduct}
        accessories={accessories}
        orders={orders}
        onClose={() => setWarrantyModalProduct(null)}
        onSubmit={submitWarrantyRequest}
      />
    </div>
  );
};
