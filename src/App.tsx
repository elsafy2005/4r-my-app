import React from 'react';
import { Gamepad2, ShoppingCart, Store, User } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreAnnouncementsModal } from './components/StoreAnnouncementsModal';
import {
  GuestSignInPromptModal,
  OfflineReconnectingBanner,
  StoreToast
} from './components/StoreUiComponents';
import { TicketChatModal } from './components/TicketModals';
import { MainTab, StoreProvider, useStore } from './context/StoreContext';
import { STORE_ASSET_IMAGES } from './data/storeCatalog';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useSecretAdminTrigger } from './hooks/useSecretAdminTrigger';
import { CartCheckoutScreen } from './screens/CartCheckoutScreen';
import { DeveloperStudioScreen } from './screens/developer/DeveloperStudioScreen';
import { GameTopUpScreen } from './screens/GameTopUpScreen';
import { HomeStoreScreen } from './screens/HomeStoreScreen';
import { OrdersProfileScreen } from './screens/OrdersProfileScreen';
import { storeRepository } from './services/storeRepository';
import { OrderStatus, StoreUiSlots } from './types/store';

const AppShell: React.FC = () => {
  const { isOnline, recheckOnline } = useOnlineStatus();
  const {
    activeTab,
    setActiveTab,
    cartTotalUnits,
    announcementsSheetOpen,
    setAnnouncementsSheetOpen,
    activeAnnouncements,
    markAllAnnouncementsSeen,
    applyPromoCode,
    setSelectedGameId,
    guestSignInReason,
    dismissGuestSignIn,
    handleGoogleSignIn,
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
    isAdminUser,
    openDeveloperStudio
  } = useStore();

  const sidebarSecretProps = useSecretAdminTrigger(isAdminUser, openDeveloperStudio);

  const navItems: Array<{
    id: MainTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'store', label: 'المتجر', icon: Store },
    { id: 'topup', label: 'شحن الألعاب', icon: Gamepad2 },
    { id: 'cart', label: 'السلة', icon: ShoppingCart, badge: cartTotalUnits },
    { id: 'orders', label: 'طلباتي', icon: User }
  ];

  const storeLogoSlot = uiSlots[StoreUiSlots.STORE_LOGO];
  const storeLogoSrc = storeLogoSlot?.imageData || STORE_ASSET_IMAGES.appLogo;
  const storeBrandTitle = storeLogoSlot?.titleAr?.trim() || '4R Store';
  const storeBrandSub = storeLogoSlot?.subtitleAr?.trim() || 'متجر 4R الرسمي';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-main)]">
      <OfflineReconnectingBanner isOnline={isOnline} onRetry={recheckOnline} />

      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto">
        {/* Desktop Navigation Rail */}
        <aside className="hidden md:flex flex-col w-60 shrink-0 border-l border-[var(--border-color)] bg-[var(--bg-surface)]/80 p-4 gap-2 sticky top-0 h-screen">
          <div
            {...sidebarSecretProps}
            className={`flex items-center gap-3 px-2 py-3 mb-2 ${
              isAdminUser ? 'cursor-pointer select-none [-webkit-touch-callout:none]' : ''
            }`}
          >
            <img
              src={storeLogoSrc}
              alt={storeBrandTitle}
              draggable={false}
              className="w-10 h-10 rounded-xl object-cover border border-cyan-400/30"
            />
            <div>
              <p className="text-base font-black">{storeBrandTitle}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{storeBrandSub}</p>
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
          {activeTab === 'store' && <HomeStoreScreen />}
          {activeTab === 'topup' && <GameTopUpScreen />}
          {activeTab === 'cart' && <CartCheckoutScreen />}
          {activeTab === 'orders' && <OrdersProfileScreen />}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-[var(--bg-surface)]/95 backdrop-blur-lg border-t border-[var(--border-color)]">
        <div className="grid grid-cols-4 h-16 px-2">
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
      <StoreAnnouncementsModal
        open={announcementsSheetOpen}
        announcements={activeAnnouncements}
        onClose={() => setAnnouncementsSheetOpen(false)}
        onMarkAllSeen={markAllAnnouncementsSeen}
        onApplyPromo={(code) => {
          applyPromoCode(code);
          setActiveTab('cart');
        }}
        onNavigateGame={(gameId) => {
          setSelectedGameId(gameId);
          setActiveTab('topup');
        }}
      />

      <TicketChatModal
        ticket={activeTicketForChat}
        messages={activeTicketMessages}
        isAdminMode={activeTicketIsAdminMode}
        onClose={closeTicketChat}
        onSendMessage={sendChatMessage}
        onToggleStatus={updateTicketStatus}
        onConfirmOrderPaymentAdmin={
          activeTicketIsAdminMode
            ? async (t) => {
                await storeRepository.updateOrderStatusAdmin(
                  t.userId,
                  t.orderId,
                  OrderStatus.PROCESSING,
                  true
                );
                showMessage(`تم تأكيد دفع الطلب ${t.orderNumber}`);
              }
            : undefined
        }
      />

      <GuestSignInPromptModal
        reasonMessage={guestSignInReason}
        onDismiss={dismissGuestSignIn}
        onSignIn={handleGoogleSignIn}
      />

      <DeveloperStudioScreen />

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
