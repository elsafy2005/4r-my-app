import React, { Suspense, lazy } from 'react';
import { Gamepad2, Gift, ShoppingCart, Store, User } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  GuestSignInPromptModal,
  OfflineReconnectingBanner,
  StoreToast
} from './components/StoreUiComponents';
import { MainTab, StoreProvider, useStore } from './context/StoreContext';
import { STORE_ASSET_IMAGES } from './data/storeCatalog';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { HomeStoreScreen } from './screens/HomeStoreScreen';
import { storeRepository } from './services/storeRepository';
import { OrderStatus, StoreUiSlots } from './types/store';

const GameTopUpScreen = lazy(() =>
  import('./screens/GameTopUpScreen').then((m) => ({ default: m.GameTopUpScreen }))
);
const RewardsScreen = lazy(() =>
  import('./screens/RewardsScreen').then((m) => ({ default: m.RewardsScreen }))
);
const CartCheckoutScreen = lazy(() =>
  import('./screens/CartCheckoutScreen').then((m) => ({ default: m.CartCheckoutScreen }))
);
const OrdersProfileScreen = lazy(() =>
  import('./screens/OrdersProfileScreen').then((m) => ({ default: m.OrdersProfileScreen }))
);
const DeveloperStudioScreen = lazy(() =>
  import('./screens/developer/DeveloperStudioScreen').then((m) => ({
    default: m.DeveloperStudioScreen
  }))
);
const StoreAnnouncementsModal = lazy(() =>
  import('./components/StoreAnnouncementsModal').then((m) => ({
    default: m.StoreAnnouncementsModal
  }))
);
const TicketChatModal = lazy(() =>
  import('./components/TicketModals').then((m) => ({ default: m.TicketChatModal }))
);

const TabLoadingFallback: React.FC = () => (
  <div className="py-16 flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-[var(--primary)] border-t-transparent animate-spin" />
  </div>
);

const AppShell: React.FC = () => {
  const { isOnline, recheckOnline } = useOnlineStatus();
  const {
    activeTab,
    setActiveTab,
    setSelectedCategoryKey,
    cartTotalUnits,
    announcementsSheetOpen,
    setAnnouncementsSheetOpen,
    activeAnnouncements,
    userNotifications,
    markAllAnnouncementsSeen,
    markUserNotificationRead,
    applyPromoCode,
    setSelectedGameId,
    storeSettings,
    orders,
    adminOrders,
    guestSignInReason,
    dismissGuestSignIn,
    handleGoogleSignIn,
    authError,
    activeTicketForChat,
    activeTicketIsAdminMode,
    activeTicketMessages,
    closeTicketChat,
    sendChatMessage,
    updateTicketStatus,
    snackbarMessage,
    clearMessage,
    uiSlots,
    showMessage,
    developerStudioOpen,
    isAdminUser,
    availablePoints,
    isSignedIn
  } = useStore();

  const navItems: Array<{
    id: MainTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'store', label: 'المتجر', icon: Store },
    { id: 'topup', label: 'شحن الألعاب', icon: Gamepad2 },
    { id: 'rewards', label: 'المكافآت', icon: Gift, badge: isSignedIn && availablePoints > 0 ? availablePoints : undefined },
    { id: 'cart', label: 'السلة', icon: ShoppingCart, badge: cartTotalUnits },
    { id: 'orders', label: 'حسابي', icon: User }
  ];

  const customStoreLogo = uiSlots[StoreUiSlots.STORE_LOGO]?.imageData;
  const storeLogoSrc = customStoreLogo || STORE_ASSET_IMAGES.appLogo;

  React.useEffect(() => {
    const iconLinks = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]');
    iconLinks.forEach((link) => {
      if (!link.dataset.defaultHref) {
        link.dataset.defaultHref = link.getAttribute('href') || '';
      }
      link.href = customStoreLogo || link.dataset.defaultHref;
    });
  }, [customStoreLogo]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-main)]">
      <OfflineReconnectingBanner isOnline={isOnline} onRetry={recheckOnline} />

      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto">
        {/* Desktop Navigation Rail */}
        <aside className="hidden md:flex flex-col w-60 shrink-0 border-l border-[var(--border-color)] bg-[var(--bg-surface)]/80 p-4 gap-2 sticky top-0 h-screen">
          <div className="flex items-center gap-3 px-2 py-3 mb-2">
            <img
              src={storeLogoSrc}
              alt="4R ONLINE"
              className="w-10 h-10 rounded-xl object-cover border border-cyan-400/30"
            />
            <div>
              <p className="text-base font-black">4R ONLINE</p>
              <p className="text-[11px] text-[var(--text-muted)]">متجر 4R الرسمي</p>
            </div>
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between px-3.5 py-3 rounded-2xl text-sm font-extrabold transition cursor-pointer ${
                  active
                    ? 'bg-[var(--primary)] text-slate-950 shadow-md'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-main)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </div>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                      active ? 'bg-slate-950 text-white' : 'bg-cyan-500 text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </aside>

        {/* Main Screen Content */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 pt-safe pt-4 pb-24 md:pb-8">
          <Suspense fallback={<TabLoadingFallback />}>
            {activeTab === 'store' && <HomeStoreScreen />}
            {activeTab === 'topup' && <GameTopUpScreen />}
            {activeTab === 'rewards' && <RewardsScreen />}
            {activeTab === 'cart' && <CartCheckoutScreen />}
            {activeTab === 'orders' && <OrdersProfileScreen />}
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-[var(--bg-surface)]/95 backdrop-blur-lg border-t border-[var(--border-color)]">
        <div className="grid grid-cols-5 h-16 px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -left-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] font-extrabold">{item.label}</span>
                {active && (
                  <span className="absolute top-0 w-8 h-1 rounded-b-full bg-[var(--primary)]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Sheets & Modals */}
      {announcementsSheetOpen && (
        <Suspense fallback={null}>
          <StoreAnnouncementsModal
            open={announcementsSheetOpen}
            announcements={activeAnnouncements}
            userNotifications={userNotifications}
            storeSettings={storeSettings}
            onClose={() => setAnnouncementsSheetOpen(false)}
            onMarkAllSeen={markAllAnnouncementsSeen}
            onMarkUserNotificationRead={markUserNotificationRead}
            onApplyPromo={(code) => {
              applyPromoCode(code);
              setActiveTab('cart');
            }}
            onNavigateGame={(gameId) => {
              setSelectedGameId(gameId);
              setActiveTab('topup');
            }}
            onNavigateCategory={(catKey) => {
              setSelectedCategoryKey(catKey);
              setActiveTab('store');
            }}
          />
        </Suspense>
      )}

      {activeTicketForChat && (
        <Suspense fallback={null}>
          <TicketChatModal
            ticket={activeTicketForChat}
            linkedOrder={
              (activeTicketIsAdminMode ? adminOrders : orders).find(
                (o) => o.id === activeTicketForChat.orderId
              ) ?? null
            }
            messages={activeTicketMessages}
            isAdminMode={activeTicketIsAdminMode}
            onClose={closeTicketChat}
            onSendMessage={sendChatMessage}
            onToggleStatus={updateTicketStatus}
            onConfirmOrderPaymentAdmin={
              activeTicketIsAdminMode
                ? async (t) => {
                    const matched = adminOrders.find((o) => o.id === t.orderId);
                    if (
                      matched &&
                      (matched.status === OrderStatus.COMPLETED ||
                        matched.status === OrderStatus.CANCELLED)
                    ) {
                      showMessage('لا يمكن تعديل طلب مكتمل أو ملغي');
                      return;
                    }
                    try {
                      await storeRepository.updateOrderStatusAdmin(
                        t.userId,
                        t.orderId,
                        OrderStatus.PROCESSING,
                        true,
                        Boolean(matched?.isTopLevelOrder)
                      );
                      showMessage(`تم تأكيد دفع الطلب ${t.orderNumber}`);
                    } catch {
                      showMessage('تعذر تأكيد دفع الطلب، تحقق من الاتصال وصلاحيات الإدارة');
                    }
                  }
                : undefined
            }
          />
        </Suspense>
      )}

      <GuestSignInPromptModal
        reasonMessage={guestSignInReason}
        errorMessage={authError}
        onDismiss={dismissGuestSignIn}
        onSignIn={handleGoogleSignIn}
      />

      {developerStudioOpen && isAdminUser && (
        <Suspense fallback={null}>
          <DeveloperStudioScreen />
        </Suspense>
      )}

      <StoreToast message={snackbarMessage} onClose={clearMessage} />
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}

export default App;
