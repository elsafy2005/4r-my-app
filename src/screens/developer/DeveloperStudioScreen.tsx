import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageSquare,
  Package,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingUp,
  Wrench,
  X
} from 'lucide-react';
import { formatEgp } from '../../config/storeConfig';
import type {
  AdminAccessoryItem,
  AdminGameItem,
  AdminTopUpPackage
} from '../../context/StoreContext';
import { useStore } from '../../context/StoreContext';
import { storeRepository } from '../../services/storeRepository';
import {
  DELETED_PROMO_MARKER,
  labelForCategoryKey,
  LiveStoreSettings,
  OrderStatus,
  orderStatusFromKey,
  paymentMethodDisplayLabel,
  RemoteCatalogItem,
  ReplacementStatus,
  replacementStatusFromKey,
  StoreCategory,
  StoreOrder,
  SupportTicket,
  TicketStatus,
  ticketStatusFromKey
} from '../../types/store';
import { encodePickedImageFileToDataUri } from '../../utils/imageUtils';
import {
  OrderStatusChip,
  StoreCatalogImage,
  TicketStatusChip,
  WarrantyStatusChip
} from '../../components/StoreUiComponents';
import {
  CatalogEditDraft,
  CatalogItemEditorModal,
  GameEditDraft,
  GameTitleEditorModal
} from './DeveloperDialogs';
import {
  DeveloperMarketingTab,
  DeveloperSettingsTab,
  DeveloperUiImagesTab
} from './DeveloperMarketingAndUiTabs';

type DevTab =
  | 'orders'
  | 'tickets'
  | 'warranty'
  | 'catalog'
  | 'marketing'
  | 'ui_images'
  | 'settings';

export const DeveloperStudioScreen: React.FC = () => {
  const {
    developerStudioOpen,
    closeDeveloperStudio,
    isAdminUser,
    developerAuthRecord,
    isDeveloperUnlocked,
    adminSyncError,
    unlockDeveloperStudio,
    setupOrChangeDeveloperAuth,
    lockDeveloperStudio,
    adminOrders,
    adminTickets,
    adminWarrantyRequests,
    allCatalogAccessories,
    allCatalogGames,
    games,
    remoteCatalogItems,
    storeSettings,
    storePromos,
    storeAnnouncements,
    uiSlots,
    openTicketChat,
    updateTicketStatus,
    showMessage
  } = useStore();

  const [activeDevTab, setActiveDevTab] = useState<DevTab>('orders');

  if (!developerStudioOpen || !isAdminUser) return null;

  const pendingOrdersCount = adminOrders.filter(
    (o) => o.status === OrderStatus.AWAITING_PAYMENT_REVIEW || o.status === OrderStatus.PENDING
  ).length;
  const unreadTicketsCount = adminTickets.filter((t) => t.unreadForAdmin).length;
  const pendingWarrantyCount = adminWarrantyRequests.filter(
    (w) => w.status === ReplacementStatus.PENDING
  ).length;
  const confirmedRevenue = adminOrders
    .filter(
      (o) =>
        o.status === OrderStatus.COMPLETED ||
        o.status === OrderStatus.PROCESSING ||
        o.paymentVerified
    )
    .reduce((acc, o) => acc + o.totalAmount, 0);

  const tabs: Array<{
    id: DevTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      id: 'orders',
      label: 'الطلبات',
      icon: Package,
      badge: pendingOrdersCount
    },
    {
      id: 'tickets',
      label: 'التذاكر',
      icon: MessageSquare,
      badge: unreadTicketsCount
    },
    {
      id: 'warranty',
      label: 'طلبات الضمان',
      icon: ShieldCheck,
      badge: pendingWarrantyCount
    },
    { id: 'catalog', label: 'المنتجات والألعاب', icon: ShoppingBag },
    { id: 'marketing', label: 'العروض والرسائل', icon: Tag },
    { id: 'ui_images', label: 'الصور والنصوص', icon: ImageIcon },
    { id: 'settings', label: 'الشحن والأصناف', icon: Settings }
  ];

  const runAdminAction = async (fn: () => Promise<void>, errorFallback: string) => {
    try {
      await fn();
    } catch {
      showMessage(errorFallback);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-app)] flex flex-col overflow-hidden">
      {/* Studio Top Bar */}
      <header className="pt-safe border-b border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black truncate">استوديو المطور — 4R</h2>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              تحكم كامل بالمتجر، الطلبات، المنتجات، الصور والنصوص
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeDeveloperStudio}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-bold hover:border-[var(--primary)] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
          العودة للمتجر
        </button>
      </header>

      {!isDeveloperUnlocked ? (
        <div className="flex-1 flex flex-col overflow-y-auto p-4">
          {adminSyncError && (
            <div className="max-w-md w-full mx-auto mb-3 rounded-2xl bg-rose-500/15 border border-rose-500/35 px-4 py-3 flex items-start gap-2 text-xs font-bold text-rose-400">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{adminSyncError}</span>
            </div>
          )}
          <DeveloperAuthGate
            isFirstSetup={!developerAuthRecord}
            onUnlock={unlockDeveloperStudio}
            onSetup={setupOrChangeDeveloperAuth}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-5">
            {adminSyncError && (
              <div className="rounded-2xl bg-rose-500/15 border border-rose-500/35 px-4 py-3 flex items-start gap-2.5 text-xs font-bold text-rose-400">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{adminSyncError}</span>
              </div>
            )}

            {/* 4 Clickable KPI Summary Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setActiveDevTab('orders')}
                className="text-right rounded-2xl bg-[var(--bg-card)] border border-emerald-500/30 p-3.5 hover:border-emerald-400 transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">
                    المبيعات المؤكدة
                  </span>
                  <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>
                <p className="text-lg sm:text-xl font-black text-emerald-400 mt-1 tabular-nums">
                  {formatEgp(confirmedRevenue)}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveDevTab('orders')}
                className="text-right rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 hover:border-[var(--primary)] transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">
                    طلبات بانتظار المراجعة
                  </span>
                  <Package className="w-4 h-4 text-amber-400 shrink-0" />
                </div>
                <p className="text-lg sm:text-xl font-black mt-1 tabular-nums">
                  {pendingOrdersCount}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveDevTab('tickets')}
                className="text-right rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 hover:border-[var(--primary)] transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">
                    تذاكر بانتظار الرد
                  </span>
                  <Bell className="w-4 h-4 text-rose-400 shrink-0" />
                </div>
                <p className="text-lg sm:text-xl font-black mt-1 tabular-nums">
                  {unreadTicketsCount}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveDevTab('warranty')}
                className="text-right rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 hover:border-[var(--primary)] transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">
                    طلبات الضمان المعلقة
                  </span>
                  <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                </div>
                <p className="text-lg sm:text-xl font-black mt-1 tabular-nums">
                  {pendingWarrantyCount}
                </p>
              </button>
            </section>

            {/* Full Visible Multi-Row Control Bar (All 7 tabs always visible) */}
            <nav className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeDevTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveDevTab(tab.id)}
                    className={`min-h-[44px] flex items-center justify-between gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                      active
                        ? 'bg-[var(--primary)] text-slate-950 border-transparent shadow-sm'
                        : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-main)] hover:border-[var(--primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </span>
                    {tab.badge && tab.badge > 0 ? (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-black shrink-0 tabular-nums ${
                          active ? 'bg-slate-950 text-white' : 'bg-rose-500 text-white'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {/* Tab Content */}
            <main className="pb-10">
              {activeDevTab === 'orders' && (
                <DeveloperOrdersTab
                  orders={adminOrders}
                  tickets={adminTickets}
                  onOpenTicket={(t) => openTicketChat(t, true)}
                  onCopyText={(label, val) => {
                    if (navigator.clipboard) {
                      void navigator.clipboard.writeText(val);
                    }
                    showMessage(`تم نسخ ${label}`);
                  }}
                  onUpdateStatus={async (o, status, paymentVerified, toastText) => {
                    await runAdminAction(async () => {
                      await storeRepository.updateOrderStatusAdmin(
                        o.userId,
                        o.id,
                        status,
                        paymentVerified
                      );
                      showMessage(toastText);
                    }, 'تعذر تحديث حالة الطلب — تحقق من الصلاحيات');
                  }}
                  onDeleteOrder={async (o) => {
                    await runAdminAction(async () => {
                      await storeRepository.deleteOrderAdmin(o.userId, o.id);
                      showMessage('تم حذف الطلب');
                    }, 'تعذر حذف الطلب');
                  }}
                  onDeleteAllOrders={async (list) => {
                    await runAdminAction(async () => {
                      await storeRepository.deleteAllOrdersAdmin(list);
                      showMessage('تم حذف جميع الطلبات');
                    }, 'تعذر حذف الطلبات');
                  }}
                />
              )}

              {activeDevTab === 'tickets' && (
                <DeveloperTicketsTab
                  tickets={adminTickets}
                  onOpenTicket={(t) => openTicketChat(t, true)}
                  onUpdateTicketStatus={async (t, nextStatus) => {
                    await runAdminAction(async () => {
                      await updateTicketStatus(t, nextStatus);
                    }, 'تعذر تحديث حالة التذكرة');
                  }}
                />
              )}

              {activeDevTab === 'warranty' && (
                <DeveloperWarrantyTab
                  requests={adminWarrantyRequests}
                  onUpdateStatus={async (req, status, note) => {
                    await runAdminAction(async () => {
                      await storeRepository.updateWarrantyStatusAdmin(
                        req.userId,
                        req.id,
                        status,
                        note
                      );
                      showMessage('تم تحديث حالة طلب الضمان');
                    }, 'تعذر تحديث طلب الضمان');
                  }}
                />
              )}

              {activeDevTab === 'catalog' && (
                <DeveloperCatalogTab
                  accessories={allCatalogAccessories}
                  games={allCatalogGames}
                  storeSettings={storeSettings}
                  onSaveCatalogItem={async (id, item) => {
                    await storeRepository.saveCatalogItem(id, item);
                    showMessage('تم حفظ العنصر في الكتالوج');
                  }}
                  onDeleteCatalogItem={async (id) => {
                    await storeRepository.deleteCatalogItem(id);
                    showMessage('تم حذف العنصر / استعادة الافتراضي');
                  }}
                  onErrorMessage={showMessage}
                />
              )}

              {activeDevTab === 'marketing' && (
                <DeveloperMarketingTab
                  orders={adminOrders}
                  remoteCatalogItems={remoteCatalogItems}
                  promos={storePromos}
                  announcements={storeAnnouncements}
                  games={games}
                  storeSettings={storeSettings}
                  onSaveFlashOffer={async (id, item) => {
                    await storeRepository.saveCatalogItem(id, item);
                    showMessage('تم حفظ العرض بنجاح');
                  }}
                  onDeleteCatalogItem={async (id) => {
                    await runAdminAction(async () => {
                      await storeRepository.deleteCatalogItem(id);
                      showMessage('تم حذف العرض');
                    }, 'تعذر حذف العرض');
                  }}
                  onSavePromo={async (id, promo) => {
                    await storeRepository.savePromoCode(id, promo);
                    showMessage(
                      promo.descriptionAr === DELETED_PROMO_MARKER
                        ? 'تم حذف البرومو كود'
                        : 'تم حفظ البرومو كود'
                    );
                  }}
                  onDeletePromo={async (id) => {
                    await storeRepository.deletePromoCode(id);
                    showMessage('تم حذف البرومو كود');
                  }}
                  onSaveAnnouncement={async (id, ann, isEdit) => {
                    await storeRepository.saveAnnouncement(id, ann, isEdit);
                    showMessage(isEdit ? 'تم تحديث الإشعار' : 'تم إرسال الإشعار للعملاء');
                  }}
                  onDeleteAnnouncement={async (id) => {
                    await runAdminAction(async () => {
                      await storeRepository.deleteAnnouncement(id);
                      showMessage('تم حذف الإشعار');
                    }, 'تعذر حذف الإشعار');
                  }}
                />
              )}

              {activeDevTab === 'ui_images' && (
                <DeveloperUiImagesTab
                  uiSlots={uiSlots}
                  allGames={allCatalogGames}
                  allAccessories={allCatalogAccessories}
                  onSaveSlot={async (slotId, item) => {
                    await storeRepository.saveCatalogItem(slotId, item);
                    showMessage('تم الحفظ بنجاح');
                  }}
                  onResetSlot={async (slotId) => {
                    await storeRepository.deleteCatalogItem(slotId);
                    showMessage('تمت استعادة الإعداد الافتراضي');
                  }}
                />
              )}

              {activeDevTab === 'settings' && (
                <DeveloperSettingsTab
                  settings={storeSettings}
                  currentUsername={developerAuthRecord?.username ?? 'admin'}
                  onSaveSettings={async (next) => {
                    await storeRepository.saveStoreSettings(next);
                    showMessage('تم حفظ إعدادات المتجر بنجاح');
                  }}
                  onChangeAuth={setupOrChangeDeveloperAuth}
                  onLockStudio={lockDeveloperStudio}
                />
              )}
            </main>
          </div>
        </div>
      )}
    </div>
  );
};

const DeveloperAuthGate: React.FC<{
  isFirstSetup: boolean;
  onUnlock: (u: string, p: string) => Promise<{ ok: boolean; error?: string }>;
  onSetup: (u: string, p: string) => Promise<{ ok: boolean; error?: string }>;
}> = ({ isFirstSetup, onUnlock, onSetup }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (isFirstSetup && password !== confirm) {
      setErrorMsg('كلمتا المرور غير متطابقتين');
      return;
    }
    setBusy(true);
    const res = isFirstSetup
      ? await onSetup(username, password)
      : await onUnlock(username, password);
    setBusy(false);
    if (!res.ok) setErrorMsg(res.error ?? 'تعذر التحقق');
  };

  return (
    <div className="flex-1 flex items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="max-w-md w-full rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-6 space-y-4 shadow-2xl"
      >
        <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
          {isFirstSetup ? <KeyRound className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
        </div>

        <div className="text-center space-y-1">
          <h3 className="text-lg font-black">
            {isFirstSetup ? 'إعداد كلمة مرور استوديو المطور' : 'تسجيل دخول المطور'}
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {isFirstSetup
              ? 'أنشئ اسم مستخدم وكلمة مرور لحماية لوحة تحكم 4R.'
              : 'أدخل اسم المستخدم وكلمة المرور لفتح لوحة التحكم.'}
          </p>
        </div>

        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="اسم المستخدم"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-3 text-sm"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="كلمة المرور"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-3 text-sm"
        />
        {isFirstSetup && (
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="تأكيد كلمة المرور"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-3 text-sm"
          />
        )}

        {errorMsg && <p className="text-xs font-bold text-rose-400 text-center">{errorMsg}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-2xl bg-indigo-500 text-white font-extrabold py-3 text-sm hover:bg-indigo-400 transition cursor-pointer"
        >
          {busy ? 'جاري التحقق...' : isFirstSetup ? 'حفظ وفتح الاستوديو' : 'دخول للاستوديو'}
        </button>
      </form>
    </div>
  );
};

const DeveloperOrdersTab: React.FC<{
  orders: StoreOrder[];
  tickets: SupportTicket[];
  onOpenTicket: (t: SupportTicket) => void;
  onCopyText: (label: string, val: string) => void;
  onUpdateStatus: (
    o: StoreOrder,
    status: OrderStatus,
    paymentVerified: boolean,
    toastText: string
  ) => Promise<void>;
  onDeleteOrder: (o: StoreOrder) => Promise<void>;
  onDeleteAllOrders: (list: StoreOrder[]) => Promise<void>;
}> = ({
  orders,
  tickets,
  onOpenTicket,
  onCopyText,
  onUpdateStatus,
  onDeleteOrder,
  onDeleteAllOrders
}) => {
  const [filter, setFilter] = useState<'awaiting' | 'processing' | 'completed' | 'cancelled' | 'all'>(
    'awaiting'
  );
  const [query, setQuery] = useState('');
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const counts = useMemo(
    () => ({
      awaiting: orders.filter(
        (o) => o.status === OrderStatus.AWAITING_PAYMENT_REVIEW || o.status === OrderStatus.PENDING
      ).length,
      processing: orders.filter((o) => o.status === OrderStatus.PROCESSING).length,
      completed: orders.filter((o) => o.status === OrderStatus.COMPLETED).length,
      cancelled: orders.filter((o) => o.status === OrderStatus.CANCELLED).length,
      all: orders.length
    }),
    [orders]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const statusMatch =
        filter === 'all'
          ? true
          : filter === 'awaiting'
            ? o.status === OrderStatus.AWAITING_PAYMENT_REVIEW || o.status === OrderStatus.PENDING
            : filter === 'processing'
              ? o.status === OrderStatus.PROCESSING
              : filter === 'completed'
                ? o.status === OrderStatus.COMPLETED
                : o.status === OrderStatus.CANCELLED;
      if (!statusMatch) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        (o.customerEmail ?? '').toLowerCase().includes(q) ||
        (o.payerPhone ?? '').toLowerCase().includes(q) ||
        (o.phone ?? '').toLowerCase().includes(q) ||
        (o.recipientName ?? '').toLowerCase().includes(q) ||
        (o.topUpDetails ?? '').toLowerCase().includes(q) ||
        o.itemsSummary.toLowerCase().includes(q)
      );
    });
  }, [orders, filter, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث برقم الطلب، الإيميل، رقم التحويل، أو ID اللاعب..."
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2.5 text-xs"
          />
        </div>

        {orders.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmDeleteAll(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            حذف كل الطلبات
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'awaiting', label: `بانتظار المراجعة (${counts.awaiting})` },
          { id: 'processing', label: `قيد التنفيذ (${counts.processing})` },
          { id: 'completed', label: `مكتمل (${counts.completed})` },
          { id: 'cancelled', label: `ملغي (${counts.cancelled})` },
          { id: 'all', label: `الكل (${counts.all})` }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id as typeof filter)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer tabular-nums ${
              filter === item.id
                ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد طلبات مطابقة في هذا القسم.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const status = orderStatusFromKey(order.status);
            const linkedTicket = tickets.find(
              (t) => t.orderId === order.id || t.orderNumber === order.orderNumber
            );
            const askingDelete = confirmDeleteOrderId === order.id;

            return (
              <div
                key={order.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[var(--primary)]" />
                    <span className="text-sm font-black">{order.orderNumber}</span>
                    <span className="text-xs font-extrabold text-[var(--primary)] tabular-nums">
                      {formatEgp(order.totalAmount)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <OrderStatusChip statusKey={order.status} />
                    {askingDelete ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            setConfirmDeleteOrderId(null);
                            await onDeleteOrder(order);
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOrderId(null)}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOrderId(order.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                        title="حذف الطلب"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {order.customerEmail && (
                  <p className="text-xs text-[var(--primary)] font-bold">
                    العميل: {order.customerEmail}
                  </p>
                )}

                <p className="text-xs font-bold leading-relaxed">{order.itemsSummary}</p>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span>المجموع: {formatEgp(order.subtotal)}</span>
                  {order.discount > 0 && <span>الخصم: -{formatEgp(order.discount)}</span>}
                  {order.shippingFee > 0 && <span>الشحن: {formatEgp(order.shippingFee)}</span>}
                  <span>الدفع: {paymentMethodDisplayLabel(order.paymentMethod)}</span>
                  {order.transferredAmount ? (
                    <span className="text-emerald-400 font-bold">
                      المحوّل: {formatEgp(order.transferredAmount)}
                    </span>
                  ) : null}
                </div>

                {order.payerPhone && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[var(--text-muted)]">
                      الرقم المحوّل منه: <strong className="text-[var(--text-main)]">{order.payerPhone}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopyText('رقم التحويل', order.payerPhone!)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold text-[var(--primary)] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      نسخ
                    </button>
                  </div>
                )}

                {order.topUpDetails && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 flex items-center justify-between gap-2">
                    <p className="text-xs text-amber-400 font-bold">{order.topUpDetails}</p>
                    <button
                      type="button"
                      onClick={() => onCopyText('بيانات الشحن', order.topUpDetails!)}
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[10px] font-bold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      نسخ
                    </button>
                  </div>
                )}

                {order.shippingAddress && (
                  <p className="text-xs text-[var(--text-muted)]">
                    التوصيل: {order.recipientName} ({order.phone}) - {order.shippingAddress}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {(status === OrderStatus.AWAITING_PAYMENT_REVIEW ||
                    status === OrderStatus.PENDING) && (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateStatus(
                          order,
                          OrderStatus.PROCESSING,
                          true,
                          `تم تأكيد دفع الطلب ${order.orderNumber}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      تأكيد الدفع والتنفيذ
                    </button>
                  )}

                  {status === OrderStatus.PROCESSING && (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateStatus(
                          order,
                          OrderStatus.COMPLETED,
                          true,
                          `تم إكمال الطلب ${order.orderNumber}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      <CheckCheck className="w-4 h-4" />
                      تحديث إلى مكتمل
                    </button>
                  )}

                  {(status === OrderStatus.COMPLETED || status === OrderStatus.CANCELLED) && (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateStatus(
                          order,
                          OrderStatus.PROCESSING,
                          true,
                          `تمت إعادة الطلب ${order.orderNumber} لقيد التنفيذ`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-xs font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      إرجاع لقيد التنفيذ
                    </button>
                  )}

                  {status !== OrderStatus.CANCELLED && (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateStatus(
                          order,
                          OrderStatus.CANCELLED,
                          order.paymentVerified,
                          `تم إلغاء الطلب ${order.orderNumber}`
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  )}

                  {linkedTicket && (
                    <button
                      type="button"
                      onClick={() => onOpenTicket(linkedTicket)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 text-cyan-400 text-xs font-bold cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      تذكرة العميل
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmDeleteAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="max-w-sm w-full rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-4">
            <h3 className="text-base font-black">تأكيد حذف جميع الطلبات</h3>
            <p className="text-xs text-[var(--text-muted)]">
              سيتم حذف جميع الطلبات من قاعدة البيانات نهائياً، هل أنت متأكد؟
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(false)}
                className="flex-1 py-2.5 rounded-xl bg-[var(--bg-card)] text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmDeleteAll(false);
                  await onDeleteAllOrders(orders);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
              >
                حذف الكل
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DeveloperTicketsTab: React.FC<{
  tickets: SupportTicket[];
  onOpenTicket: (ticket: SupportTicket) => void;
  onUpdateTicketStatus: (ticket: SupportTicket, nextStatus: TicketStatus) => Promise<void>;
}> = ({ tickets, onOpenTicket, onUpdateTicketStatus }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'answered' | 'closed'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      const st = ticketStatusFromKey(t.status);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        t.orderNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.customerEmail ?? '').toLowerCase().includes(q) ||
        (t.customerName ?? '').toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, query]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="بحث برقم الطلب، إيميل العميل، أو موضوع التذكرة..."
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2.5 text-xs"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `الكل (${tickets.length})` },
          {
            id: 'open',
            label: `مفتوحة (${tickets.filter((t) => ticketStatusFromKey(t.status) === TicketStatus.OPEN).length})`
          },
          {
            id: 'answered',
            label: `تم الرد (${tickets.filter((t) => ticketStatusFromKey(t.status) === TicketStatus.ANSWERED).length})`
          },
          {
            id: 'closed',
            label: `مغلقة (${tickets.filter((t) => ticketStatusFromKey(t.status) === TicketStatus.CLOSED).length})`
          }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setStatusFilter(item.id as typeof statusFilter)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer tabular-nums ${
              statusFilter === item.id
                ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد تذاكر دعم مطابقة.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const st = ticketStatusFromKey(t.status);
            return (
              <div
                key={t.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[var(--primary)]" />
                    <span className="text-sm font-black">{t.orderNumber}</span>
                    <span className="text-xs text-[var(--text-muted)] tabular-nums">
                      • {formatEgp(t.orderTotal)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TicketStatusChip statusKey={t.status} />
                    {t.unreadForAdmin && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 text-[10px] font-bold">
                        بانتظار ردك
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs font-extrabold">{t.subject}</p>
                <p className="text-xs text-[var(--text-muted)] line-clamp-2">{t.lastMessage}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  العميل: {t.customerEmail || t.customerName || t.userId}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenTicket(t)}
                    className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    فتح المحادثة والرد
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateTicketStatus(
                        t,
                        st === TicketStatus.CLOSED ? TicketStatus.OPEN : TicketStatus.CLOSED
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-xs font-bold cursor-pointer"
                  >
                    {st === TicketStatus.CLOSED ? 'إعادة فتح التذكرة' : 'إغلاق التذكرة'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const DeveloperWarrantyTab: React.FC<{
  requests: ReturnType<typeof useStore>['adminWarrantyRequests'];
  onUpdateStatus: (
    req: ReturnType<typeof useStore>['adminWarrantyRequests'][number],
    status: ReplacementStatus,
    note: string
  ) => Promise<void>;
}> = ({ requests, onUpdateStatus }) => {
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<'all' | ReplacementStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return requests;
    return requests.filter((r) => replacementStatusFromKey(r.status) === filter);
  }, [requests, filter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `الكل (${requests.length})` },
          {
            id: ReplacementStatus.PENDING,
            label: `معلقة (${requests.filter((r) => replacementStatusFromKey(r.status) === ReplacementStatus.PENDING).length})`
          },
          {
            id: ReplacementStatus.APPROVED,
            label: `موافق عليها (${requests.filter((r) => replacementStatusFromKey(r.status) === ReplacementStatus.APPROVED).length})`
          },
          {
            id: ReplacementStatus.COMPLETED,
            label: `مكتملة (${requests.filter((r) => replacementStatusFromKey(r.status) === ReplacementStatus.COMPLETED).length})`
          },
          {
            id: ReplacementStatus.REJECTED,
            label: `مرفوضة (${requests.filter((r) => replacementStatusFromKey(r.status) === ReplacementStatus.REJECTED).length})`
          }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id as typeof filter)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer tabular-nums ${
              filter === item.id
                ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد طلبات ضمان استبدال في هذا القسم.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((w) => {
            const status = replacementStatusFromKey(w.status);
            const noteVal = notesMap[w.id] ?? w.adminNote ?? '';
            const busy = busyId === w.id;
            return (
              <div
                key={w.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm font-black">{w.productTitle}</span>
                  </div>
                  <WarrantyStatusChip statusKey={w.status} />
                </div>

                <p className="text-xs text-[var(--text-muted)]">
                  طلب: {w.orderNumber} • هاتف: {w.customerPhone}
                  {w.customerEmail ? ` • ${w.customerEmail}` : ''}
                </p>
                <p className="text-xs font-semibold">الوصف: {w.issueDescription}</p>

                <input
                  type="text"
                  value={noteVal}
                  onChange={(e) => setNotesMap((prev) => ({ ...prev, [w.id]: e.target.value }))}
                  placeholder="ملاحظة الإدارة للعميل (اختياري)"
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                />

                <div className="flex flex-wrap gap-2">
                  {status !== ReplacementStatus.APPROVED && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusyId(w.id);
                        try {
                          await onUpdateStatus(w, ReplacementStatus.APPROVED, noteVal);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-cyan-500/20 text-cyan-400 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      موافقة على الاستبدال
                    </button>
                  )}
                  {status !== ReplacementStatus.COMPLETED && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusyId(w.id);
                        try {
                          await onUpdateStatus(w, ReplacementStatus.COMPLETED, noteVal);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-400 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      تم الاستبدال
                    </button>
                  )}
                  {status !== ReplacementStatus.REJECTED && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusyId(w.id);
                        try {
                          await onUpdateStatus(w, ReplacementStatus.REJECTED, noteVal);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      رفض
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const DeveloperCatalogTab: React.FC<{
  accessories: AdminAccessoryItem[];
  games: AdminGameItem[];
  storeSettings: LiveStoreSettings;
  onSaveCatalogItem: (id: string, item: RemoteCatalogItem) => Promise<void>;
  onDeleteCatalogItem: (id: string) => Promise<void>;
  onErrorMessage: (msg: string) => void;
}> = ({
  accessories,
  games,
  storeSettings,
  onSaveCatalogItem,
  onDeleteCatalogItem,
  onErrorMessage
}) => {
  const [subTab, setSubTab] = useState<'accessories' | 'packages' | 'games'>('accessories');
  const [query, setQuery] = useState('');
  const [itemDraft, setItemDraft] = useState<CatalogEditDraft | null>(null);
  const [gameDraft, setGameDraft] = useState<GameEditDraft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();

  const filteredAccessories = useMemo(() => {
    if (!q) return accessories;
    return accessories.filter(
      (p) =>
        p.titleAr.toLowerCase().includes(q) ||
        p.subtitleAr.toLowerCase().includes(q) ||
        labelForCategoryKey(storeSettings, p.categoryKey).toLowerCase().includes(q)
    );
  }, [accessories, q, storeSettings]);

  const filteredGames = useMemo(() => {
    if (!q) return games;
    return games.filter(
      (g) =>
        g.nameAr.toLowerCase().includes(q) ||
        g.nameEn.toLowerCase().includes(q) ||
        g.currencyNameAr.toLowerCase().includes(q)
    );
  }, [games, q]);

  const totalPackagesCount = useMemo(
    () => games.reduce((acc, g) => acc + g.packages.length, 0),
    [games]
  );

  const safeCatalogCall = async (id: string, fn: () => Promise<void>, errText: string) => {
    setBusyId(id);
    try {
      await fn();
    } catch {
      onErrorMessage(errText);
    } finally {
      setBusyId(null);
    }
  };

  const toggleAccessoryActive = (p: AdminAccessoryItem) =>
    safeCatalogCall(
      p.id,
      () =>
        onSaveCatalogItem(p.id, {
          id: p.id,
          itemKind: 'accessory',
          titleAr: p.titleAr,
          subtitleAr: p.subtitleAr,
          descriptionAr: p.descriptionAr,
          categoryKey: p.categoryKey,
          priceEgp: p.priceEgp,
          originalPriceEgp: p.originalPriceEgp ?? null,
          badgeAr: p.badgeAr ?? null,
          imageData: p.imageData ?? null,
          featuredDeal: p.featuredDeal,
          warrantyMonths: p.warrantyMonths,
          requiresServerZone: false,
          active: !p.isActive
        }),
      'تعذر تغيير حالة ظهور المنتج'
    );

  const saveQuickAccessoryImage = (p: AdminAccessoryItem, encoded: string) =>
    safeCatalogCall(
      p.id,
      () =>
        onSaveCatalogItem(p.id, {
          id: p.id,
          itemKind: 'accessory',
          titleAr: p.titleAr,
          subtitleAr: p.subtitleAr,
          descriptionAr: p.descriptionAr,
          categoryKey: p.categoryKey,
          priceEgp: p.priceEgp,
          originalPriceEgp: p.originalPriceEgp ?? null,
          badgeAr: p.badgeAr ?? null,
          imageData: encoded,
          featuredDeal: p.featuredDeal,
          warrantyMonths: p.warrantyMonths,
          requiresServerZone: false,
          active: p.isActive
        }),
      'تعذر تحديث صورة المنتج'
    );

  const togglePackageActive = (gameId: string, pkg: AdminTopUpPackage) =>
    safeCatalogCall(
      pkg.id,
      () =>
        onSaveCatalogItem(pkg.id, {
          id: pkg.id,
          itemKind: 'topup_package',
          titleAr: pkg.label,
          gameId,
          amountText: pkg.amountText,
          priceEgp: pkg.priceEgp,
          badgeAr: pkg.bonusText ?? null,
          featuredDeal: Boolean(pkg.popular),
          warrantyMonths: 0,
          requiresServerZone: false,
          active: !pkg.isActive
        }),
      'تعذر تغيير حالة ظهور الباقة'
    );

  const toggleGameActive = (g: AdminGameItem) =>
    safeCatalogCall(
      g.id,
      () =>
        onSaveCatalogItem(g.id, {
          id: g.id,
          itemKind: 'game_title',
          titleAr: g.nameAr,
          nameEn: g.nameEn,
          currencyNameAr: g.currencyNameAr,
          deliveryTimeAr: g.deliveryTimeAr,
          idPlaceholderAr: g.idPlaceholderAr,
          zonePlaceholderAr: g.zonePlaceholderAr,
          requiresServerZone: g.requiresServerZone,
          imageData: g.imageData ?? null,
          priceEgp: 0,
          featuredDeal: false,
          warrantyMonths: 0,
          active: !g.isActive
        }),
      'تعذر تغيير حالة ظهور اللعبة'
    );

  const saveQuickGameImage = (g: AdminGameItem, encoded: string) =>
    safeCatalogCall(
      g.id,
      () =>
        onSaveCatalogItem(g.id, {
          id: g.id,
          itemKind: 'game_title',
          titleAr: g.nameAr,
          nameEn: g.nameEn,
          currencyNameAr: g.currencyNameAr,
          deliveryTimeAr: g.deliveryTimeAr,
          idPlaceholderAr: g.idPlaceholderAr,
          zonePlaceholderAr: g.zonePlaceholderAr,
          requiresServerZone: g.requiresServerZone,
          imageData: encoded,
          priceEgp: 0,
          featuredDeal: false,
          warrantyMonths: 0,
          active: g.isActive
        }),
      'تعذر تحديث صورة اللعبة'
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'accessories', label: `الإكسسوارات (${accessories.length})` },
            { id: 'packages', label: `باقات الألعاب (${totalPackagesCount})` },
            { id: 'games', label: `الألعاب (${games.length})` }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'accessories' | 'packages' | 'games')}
              className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer tabular-nums ${
                subTab === t.id
                  ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (subTab === 'games') {
              setGameDraft({
                id: null,
                nameAr: '',
                nameEn: '',
                currencyNameAr: '',
                deliveryTimeAr: 'شحن فوري عبر ID',
                idPlaceholderAr: 'أدخل معرّف اللاعب (Player ID)',
                zonePlaceholderAr: 'معرف السيرفر (Zone ID)',
                requiresServerZone: false,
                imageData: '',
                defaultImageUrl: null,
                active: true
              });
            } else {
              setItemDraft({
                id: null,
                itemKind: subTab === 'accessories' ? 'accessory' : 'topup_package',
                titleAr: '',
                subtitleAr: '',
                descriptionAr: '',
                categoryKey: StoreCategory.CHARGERS,
                gameId: games[0]?.id ?? 'pubg',
                amountText: '',
                priceText: '',
                originalPriceText: '',
                badgeAr: '',
                imageData: '',
                featuredDeal: false,
                warrantyMonths: 0,
                active: true
              });
            }
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {subTab === 'accessories'
            ? 'إضافة منتج جديد'
            : subTab === 'packages'
              ? 'إضافة باقة شحن'
              : 'إضافة لعبة جديدة'}
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث في الكتالوج بالاسم أو الصنف أو اللعبة..."
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2.5 text-xs"
        />
      </div>

      {subTab === 'accessories' && (
        <div className="space-y-2.5">
          {filteredAccessories.map((p) => (
            <div
              key={p.id}
              className={`rounded-2xl bg-[var(--bg-card)] border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                p.isActive ? 'border-[var(--border-color)]' : 'border-rose-500/35 opacity-80'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <StoreCatalogImage
                  imageData={p.imageData}
                  imageUrl={p.imageUrl}
                  categoryKey={p.categoryKey}
                  accentColor={p.accentColor}
                  alt={p.titleAr}
                  className="w-14 h-14 rounded-xl shrink-0"
                  iconSizeClass="w-5 h-5"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-extrabold truncate">{p.titleAr}</p>
                    {!p.isActive && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-400 text-[10px] font-bold">
                        مخفي
                      </span>
                    )}
                    {p.hasRemoteOverride && (
                      <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-400 text-[10px] font-bold">
                        معدّل
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--primary)] font-bold tabular-nums">
                    {formatEgp(p.priceEgp)}
                    {p.originalPriceEgp ? ` (بدلاً من ${formatEgp(p.originalPriceEgp)})` : ''}
                    {' • '}
                    {labelForCategoryKey(storeSettings, p.categoryKey)}
                    {p.warrantyMonths > 0 ? ' • ضمان سنة' : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <label className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-[11px] font-bold cursor-pointer hover:border-[var(--primary)]">
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{busyId === p.id ? 'حفظ...' : 'تغيير صورة'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const encoded = await encodePickedImageFileToDataUri(f);
                      if (encoded) {
                        await saveQuickAccessoryImage(p, encoded);
                      } else {
                        onErrorMessage('تعذر ضغط الصورة');
                      }
                    }}
                  />
                </label>

                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() => void toggleAccessoryActive(p)}
                  title={p.isActive ? 'إخفاء عن العملاء' : 'تفعيل للعملاء'}
                  className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] cursor-pointer"
                >
                  {p.isActive ? (
                    <Eye className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-rose-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setItemDraft({
                      id: p.id,
                      itemKind: 'accessory',
                      titleAr: p.titleAr,
                      subtitleAr: p.subtitleAr,
                      descriptionAr: p.descriptionAr,
                      categoryKey: p.categoryKey,
                      gameId: games[0]?.id ?? 'pubg',
                      amountText: '',
                      priceText: String(Math.round(p.priceEgp)),
                      originalPriceText: p.originalPriceEgp
                        ? String(Math.round(p.originalPriceEgp))
                        : '',
                      badgeAr: p.badgeAr ?? '',
                      imageData: p.imageData ?? '',
                      featuredDeal: p.featuredDeal,
                      warrantyMonths: p.warrantyMonths,
                      active: p.isActive
                    })
                  }
                  title="تعديل المنتج"
                  className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                {p.hasRemoteOverride && (
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() =>
                      void safeCatalogCall(
                        p.id,
                        () => onDeleteCatalogItem(p.id),
                        'تعذر حذف تعديل المنتج'
                      )
                    }
                    title={p.isBuiltIn ? 'استعادة بيانات المنتج الافتراضية' : 'حذف المنتج نهائياً'}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                  >
                    {p.isBuiltIn ? (
                      <RotateCcw className="w-4 h-4" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'packages' && (
        <div className="space-y-5">
          {games.map((g) => {
            const matchingPkgs = g.packages.filter(
              (pkg) =>
                !q ||
                pkg.label.toLowerCase().includes(q) ||
                pkg.amountText.toLowerCase().includes(q) ||
                g.nameAr.toLowerCase().includes(q)
            );
            if (q && matchingPkgs.length === 0) return null;

            return (
              <div key={g.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StoreCatalogImage
                      imageData={g.imageData}
                      imageUrl={g.imageUrl}
                      categoryKey={StoreCategory.GAME_TOPUP}
                      accentColor={g.accentColor}
                      alt={g.nameAr}
                      className="w-8 h-8 rounded-lg shrink-0"
                      iconSizeClass="w-4 h-4"
                    />
                    <h4 className="text-xs font-extrabold text-amber-400">
                      {g.nameAr} ({matchingPkgs.length})
                      {!g.isActive ? ' · اللعبة مخفية' : ''}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setItemDraft({
                        id: null,
                        itemKind: 'topup_package',
                        titleAr: '',
                        subtitleAr: '',
                        descriptionAr: '',
                        categoryKey: StoreCategory.CHARGERS,
                        gameId: g.id,
                        amountText: '',
                        priceText: '',
                        originalPriceText: '',
                        badgeAr: '',
                        imageData: '',
                        featuredDeal: false,
                        warrantyMonths: 0,
                        active: true
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-400 text-[11px] font-extrabold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    إضافة باقة
                  </button>
                </div>

                {matchingPkgs.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`rounded-2xl bg-[var(--bg-card)] border p-3 flex items-center justify-between gap-3 ${
                      pkg.isActive ? 'border-[var(--border-color)]' : 'border-rose-500/35 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-extrabold truncate">{pkg.label}</p>
                        {!pkg.isActive && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 text-[10px] font-bold">
                            مخفية
                          </span>
                        )}
                        {pkg.popular && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold">
                            الأكثر طلباً
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {pkg.amountText} •{' '}
                        <strong className="text-amber-400">{formatEgp(pkg.priceEgp)}</strong>
                        {pkg.bonusText ? ` • ${pkg.bonusText}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === pkg.id}
                        onClick={() => void togglePackageActive(g.id, pkg)}
                        title={pkg.isActive ? 'إخفاء الباقة' : 'تفعيل الباقة'}
                        className="p-2 rounded-xl bg-[var(--bg-surface)] cursor-pointer"
                      >
                        {pkg.isActive ? (
                          <Eye className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-rose-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setItemDraft({
                            id: pkg.id,
                            itemKind: 'topup_package',
                            titleAr: pkg.label,
                            subtitleAr: '',
                            descriptionAr: '',
                            categoryKey: StoreCategory.CHARGERS,
                            gameId: g.id,
                            amountText: pkg.amountText,
                            priceText: String(Math.round(pkg.priceEgp)),
                            originalPriceText: '',
                            badgeAr: pkg.bonusText ?? '',
                            imageData: '',
                            featuredDeal: Boolean(pkg.popular),
                            warrantyMonths: 0,
                            active: pkg.isActive
                          })
                        }
                        className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {pkg.hasRemoteOverride && (
                        <button
                          type="button"
                          disabled={busyId === pkg.id}
                          onClick={() =>
                            void safeCatalogCall(
                              pkg.id,
                              () => onDeleteCatalogItem(pkg.id),
                              'تعذر حذف الباقة'
                            )
                          }
                          title={pkg.isBuiltIn ? 'استعادة السعر الافتراضي' : 'حذف الباقة نهائياً'}
                          className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                        >
                          {pkg.isBuiltIn ? (
                            <RotateCcw className="w-4 h-4" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'games' && (
        <div className="space-y-2.5">
          {filteredGames.map((g) => (
            <div
              key={g.id}
              className={`rounded-2xl bg-[var(--bg-card)] border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                g.isActive ? 'border-[var(--border-color)]' : 'border-rose-500/35 opacity-80'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <StoreCatalogImage
                  imageData={g.imageData}
                  imageUrl={g.imageUrl}
                  categoryKey={StoreCategory.GAME_TOPUP}
                  accentColor={g.accentColor}
                  alt={g.nameAr}
                  className="w-14 h-14 rounded-xl shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-extrabold truncate">{g.nameAr}</p>
                    {!g.isActive && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-400 text-[10px] font-bold">
                        مخفية
                      </span>
                    )}
                    {g.hasRemoteOverride && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                        معدّلة
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {g.currencyNameAr} • {g.packages.length} باقات
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <label className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 text-[11px] font-extrabold cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{busyId === g.id ? 'حفظ...' : 'تغيير الصورة'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const encoded = await encodePickedImageFileToDataUri(f);
                      if (encoded) {
                        await saveQuickGameImage(g, encoded);
                      } else {
                        onErrorMessage('تعذر ضغط صورة اللعبة');
                      }
                    }}
                  />
                </label>

                <button
                  type="button"
                  disabled={busyId === g.id}
                  onClick={() => void toggleGameActive(g)}
                  title={g.isActive ? 'إخفاء اللعبة' : 'تفعيل اللعبة'}
                  className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] cursor-pointer"
                >
                  {g.isActive ? (
                    <Eye className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-rose-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setGameDraft({
                      id: g.id,
                      nameAr: g.nameAr,
                      nameEn: g.nameEn,
                      currencyNameAr: g.currencyNameAr,
                      deliveryTimeAr: g.deliveryTimeAr,
                      idPlaceholderAr: g.idPlaceholderAr,
                      zonePlaceholderAr: g.zonePlaceholderAr,
                      requiresServerZone: g.requiresServerZone,
                      imageData: g.imageData ?? '',
                      defaultImageUrl: g.imageUrl ?? null,
                      active: g.isActive
                    })
                  }
                  title="تعديل بيانات وصورة اللعبة"
                  className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                {g.hasRemoteOverride && (
                  <button
                    type="button"
                    disabled={busyId === g.id}
                    onClick={() =>
                      void safeCatalogCall(
                        g.id,
                        () => onDeleteCatalogItem(g.id),
                        'تعذر حذف تعديل اللعبة'
                      )
                    }
                    title={g.isBuiltIn ? 'استعادة بيانات اللعبة الافتراضية' : 'حذف اللعبة'}
                    className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                  >
                    {g.isBuiltIn ? (
                      <RotateCcw className="w-4 h-4" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <CatalogItemEditorModal
        key={itemDraft?.id ?? (itemDraft ? `new-${itemDraft.itemKind}-${itemDraft.gameId}` : 'closed-item')}
        draft={itemDraft}
        games={games}
        storeSettings={storeSettings}
        onClose={() => setItemDraft(null)}
        onSave={onSaveCatalogItem}
      />

      <GameTitleEditorModal
        key={gameDraft?.id ?? (gameDraft ? 'new-game' : 'closed-game')}
        draft={gameDraft}
        onClose={() => setGameDraft(null)}
        onSave={onSaveCatalogItem}
      />
    </div>
  );
};
