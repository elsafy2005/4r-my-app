import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  CheckCircle2,
  Edit3,
  Gamepad2,
  KeyRound,
  Lock,
  MessageSquare,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Wrench,
  X
} from 'lucide-react';
import { formatEgp } from '../../config/storeConfig';
import { useStore } from '../../context/StoreContext';
import { storeRepository } from '../../services/storeRepository';
import {
  isGeneralSupportTicket,
  OrderStatus,
  orderStatusFromKey,
  paymentMethodDisplayLabel,
  ReplacementStatus,
  replacementStatusFromKey,
  StoreCategory,
  StoreOrder
} from '../../types/store';
import {
  OrderStatusChip,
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
  | 'tickets'
  | 'orders'
  | 'warranty'
  | 'catalog'
  | 'marketing'
  | 'ui_images'
  | 'settings';

export const DeveloperStudioScreen: React.FC = () => {
  const {
    developerStudioOpen,
    developerStudioTab: activeDevTab,
    setDeveloperStudioTab: setActiveDevTab,
    closeDeveloperStudio,
    isAdminUser,
    developerAuthRecord,
    isDeveloperUnlocked,
    unlockDeveloperStudio,
    setupOrChangeDeveloperAuth,
    lockDeveloperStudio,
    adminOrders,
    adminTickets,
    adminWarrantyRequests,
    accessories,
    games,
    remoteCatalogItems,
    storeSettings,
    storePromos,
    storeAnnouncements,
    uiSlots,
    openTicketChat,
    showMessage
  } = useStore();

  if (!developerStudioOpen || !isAdminUser) return null;

  const tabs: Array<{ id: DevTab; label: string; badge?: number }> = [
    {
      id: 'tickets',
      label: 'التذاكر',
      badge: adminTickets.filter((t) => t.unreadForAdmin).length
    },
    {
      id: 'orders',
      label: 'الطلبات',
      badge: adminOrders.filter(
        (o) =>
          o.status === OrderStatus.AWAITING_PAYMENT_REVIEW || o.status === OrderStatus.PENDING
      ).length
    },
    {
      id: 'warranty',
      label: 'طلبات الضمان',
      badge: adminWarrantyRequests.filter((w) => w.status === ReplacementStatus.PENDING).length
    },
    { id: 'catalog', label: 'المنتجات' },
    { id: 'marketing', label: 'العروض والرسائل' },
    { id: 'ui_images', label: 'صور الواجهة' },
    { id: 'settings', label: 'الشحن والأصناف' }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-app)] flex flex-col overflow-hidden">
      {/* Studio Top Bar */}
      <header className="pt-safe border-b border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black">استوديو المطور — 4R</h2>
            <p className="text-[11px] text-[var(--text-muted)]">إدارة المتجر، الطلبات، والكتالوج المباشر</p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeDeveloperStudio}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-bold hover:border-[var(--primary)] cursor-pointer"
        >
          <X className="w-4 h-4" />
          العودة للمتجر
        </button>
      </header>

      {!isDeveloperUnlocked ? (
        <DeveloperAuthGate
          isFirstSetup={!developerAuthRecord}
          onUnlock={unlockDeveloperStudio}
          onSetup={setupOrChangeDeveloperAuth}
        />
      ) : (
        <>
          {/* Tabs Bar */}
          <nav className="border-b border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2 flex gap-2 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const active = activeDevTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveDevTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    active
                      ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge && tab.badge > 0 ? (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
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
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl w-full mx-auto">
            {activeDevTab === 'tickets' && (
              <DeveloperTicketsTab
                tickets={adminTickets}
                onOpenTicket={(t) => openTicketChat(t, true)}
              />
            )}

            {activeDevTab === 'orders' && (
              <DeveloperOrdersTab
                orders={adminOrders}
                onConfirmPayment={async (o) => {
                  await storeRepository.updateOrderStatusAdmin(
                    o.userId,
                    o.id,
                    OrderStatus.PROCESSING,
                    true
                  );
                  showMessage(`تم تأكيد دفع الطلب ${o.orderNumber}`);
                }}
                onCompleteOrder={async (o) => {
                  await storeRepository.updateOrderStatusAdmin(
                    o.userId,
                    o.id,
                    OrderStatus.COMPLETED,
                    true
                  );
                  showMessage(`تم إكمال الطلب ${o.orderNumber}`);
                }}
                onCancelOrder={async (o) => {
                  await storeRepository.updateOrderStatusAdmin(
                    o.userId,
                    o.id,
                    OrderStatus.CANCELLED,
                    o.paymentVerified
                  );
                  showMessage(`تم إلغاء الطلب ${o.orderNumber}`);
                }}
                onDeleteOrder={async (o) => {
                  await storeRepository.deleteOrderAdmin(o.userId, o.id);
                  showMessage('تم حذف الطلب');
                }}
                onDeleteAllOrders={async (list) => {
                  await storeRepository.deleteAllOrdersAdmin(list);
                  showMessage('تم حذف جميع الطلبات');
                }}
              />
            )}

            {activeDevTab === 'warranty' && (
              <DeveloperWarrantyTab
                requests={adminWarrantyRequests}
                onUpdateStatus={async (req, status, note) => {
                  await storeRepository.updateWarrantyStatusAdmin(req.userId, req.id, status, note);
                  showMessage('تم تحديث حالة طلب الضمان');
                }}
              />
            )}

            {activeDevTab === 'catalog' && (
              <DeveloperCatalogTab
                accessories={accessories}
                games={games}
                remoteCatalogItems={remoteCatalogItems}
                storeSettings={storeSettings}
                onSaveCatalogItem={async (id, item) => {
                  await storeRepository.saveCatalogItem(id, item);
                  showMessage('تم حفظ العنصر في الكتالوج');
                }}
                onDeleteCatalogItem={async (id) => {
                  await storeRepository.deleteCatalogItem(id);
                  showMessage('تم حذف التعديل');
                }}
              />
            )}

            {activeDevTab === 'marketing' && (
              <DeveloperMarketingTab
                orders={adminOrders}
                remoteCatalogItems={remoteCatalogItems}
                promos={storePromos}
                announcements={storeAnnouncements}
                games={games}
                onSaveFlashOffer={async (id, item) => {
                  await storeRepository.saveCatalogItem(id, item);
                  showMessage('تم حفظ العرض بنجاح');
                }}
                onDeleteCatalogItem={async (id) => {
                  await storeRepository.deleteCatalogItem(id);
                  showMessage('تم حذف العرض');
                }}
                onSavePromo={async (id, promo) => {
                  await storeRepository.savePromoCode(id, promo);
                  showMessage('تم حفظ البرومو كود');
                }}
                onDeletePromo={async (id) => {
                  await storeRepository.deletePromoCode(id);
                  showMessage('تم حذف البرومو كود');
                }}
                onSaveAnnouncement={async (id, ann, isEdit) => {
                  await storeRepository.saveAnnouncement(id, ann, isEdit);
                  showMessage('تم إرسال الإشعار للعملاء');
                }}
                onDeleteAnnouncement={async (id) => {
                  await storeRepository.deleteAnnouncement(id);
                  showMessage('تم حذف الإشعار');
                }}
              />
            )}

            {activeDevTab === 'ui_images' && (
              <DeveloperUiImagesTab
                uiSlots={uiSlots}
                onSaveSlot={async (slotId, item) => {
                  await storeRepository.saveCatalogItem(slotId, item);
                  showMessage('تم تحديث صورة الواجهة');
                }}
                onResetSlot={async (slotId) => {
                  await storeRepository.deleteCatalogItem(slotId);
                  showMessage('تمت استعادة الصورة الافتراضية');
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
        </>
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
    <div className="flex-1 flex items-center justify-center p-4">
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

const DeveloperTicketsTab: React.FC<{
  tickets: ReturnType<typeof useStore>['adminTickets'];
  onOpenTicket: (ticket: ReturnType<typeof useStore>['adminTickets'][number]) => void;
}> = ({ tickets, onOpenTicket }) => {
  if (tickets.length === 0) {
    return (
      <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
        لا توجد تذاكر دعم حالياً.
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {tickets.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onOpenTicket(t)}
          className="w-full text-right rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2 hover:border-[var(--primary)] transition cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[var(--primary)]" />
              <span className="text-sm font-black">
                {isGeneralSupportTicket(t) ? 'خدمة العملاء' : t.orderNumber}
              </span>
              {!isGeneralSupportTicket(t) && (
                <span className="text-xs text-[var(--text-muted)]">• {formatEgp(t.orderTotal)}</span>
              )}
            </div>
            <TicketStatusChip statusKey={t.status} />
          </div>
          <p className="text-xs font-extrabold">{t.subject}</p>
          <p className="text-xs text-[var(--text-muted)] line-clamp-1">{t.lastMessage}</p>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>{t.customerEmail || t.customerName || t.userId}</span>
            {t.unreadForAdmin && (
              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold">
                بانتظار ردك
              </span>
            )}
          </div>
        </button>
      ))}
    </div>
  );
};

const DeveloperOrdersTab: React.FC<{
  orders: StoreOrder[];
  onConfirmPayment: (o: StoreOrder) => Promise<void>;
  onCompleteOrder: (o: StoreOrder) => Promise<void>;
  onCancelOrder: (o: StoreOrder) => Promise<void>;
  onDeleteOrder: (o: StoreOrder) => Promise<void>;
  onDeleteAllOrders: (list: StoreOrder[]) => Promise<void>;
}> = ({
  orders,
  onConfirmPayment,
  onCompleteOrder,
  onCancelOrder,
  onDeleteOrder,
  onDeleteAllOrders
}) => {
  const [filter, setFilter] = useState<'awaiting' | 'processing' | 'all'>('awaiting');
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'awaiting') {
      return orders.filter(
        (o) =>
          o.status === OrderStatus.AWAITING_PAYMENT_REVIEW || o.status === OrderStatus.PENDING
      );
    }
    if (filter === 'processing') {
      return orders.filter((o) => o.status === OrderStatus.PROCESSING);
    }
    return orders;
  }, [orders, filter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {[
            { id: 'awaiting', label: 'بانتظار المراجعة' },
            { id: 'processing', label: 'قيد التنفيذ' },
            { id: 'all', label: `الكل (${orders.length})` }
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id as 'awaiting' | 'processing' | 'all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                filter === item.id
                  ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {orders.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmDeleteAll(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            حذف كل الطلبات
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد طلبات في هذا القسم.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const status = orderStatusFromKey(order.status);
            return (
              <div
                key={order.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[var(--primary)]" />
                    <span className="text-sm font-black">{order.orderNumber}</span>
                    <span className="text-xs font-extrabold text-[var(--primary)]">
                      {formatEgp(order.totalAmount)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <OrderStatusChip statusKey={order.status} />
                    <button
                      type="button"
                      onClick={() => void onDeleteOrder(order)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {order.customerEmail && (
                  <p className="text-xs text-[var(--primary)] font-bold">العميل: {order.customerEmail}</p>
                )}
                <p className="text-xs font-bold">{order.itemsSummary}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  الدفع: {paymentMethodDisplayLabel(order.paymentMethod)}
                  {order.payerPhone ? ` • المحوّل منه: ${order.payerPhone}` : ''}
                  {order.transferredAmount ? ` • المبلغ المحوّل: ${formatEgp(order.transferredAmount)}` : ''}
                </p>
                {order.topUpDetails && (
                  <p className="text-xs text-amber-400 font-bold">بيانات الشحن: {order.topUpDetails}</p>
                )}
                {order.shippingAddress && (
                  <p className="text-xs text-[var(--text-muted)]">
                    التوصيل: {order.recipientName} ({order.phone}) - {order.shippingAddress}
                  </p>
                )}

                {status !== OrderStatus.COMPLETED && status !== OrderStatus.CANCELLED && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(status === OrderStatus.AWAITING_PAYMENT_REVIEW ||
                      status === OrderStatus.PENDING) && (
                      <button
                        type="button"
                        onClick={() => void onConfirmPayment(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        تأكيد الدفع والتنفيذ
                      </button>
                    )}
                    {status === OrderStatus.PROCESSING && (
                      <button
                        type="button"
                        onClick={() => void onCompleteOrder(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        <CheckCheck className="w-4 h-4" />
                        تحديث إلى مكتمل
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onCancelOrder(order)}
                      className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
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

const DeveloperWarrantyTab: React.FC<{
  requests: ReturnType<typeof useStore>['adminWarrantyRequests'];
  onUpdateStatus: (
    req: ReturnType<typeof useStore>['adminWarrantyRequests'][number],
    status: ReplacementStatus,
    note: string
  ) => Promise<void>;
}> = ({ requests, onUpdateStatus }) => {
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  if (requests.length === 0) {
    return (
      <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
        لا توجد طلبات ضمان استبدال حالياً.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((w) => {
        const status = replacementStatusFromKey(w.status);
        const noteVal = notesMap[w.id] ?? w.adminNote ?? '';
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
                  onClick={() => void onUpdateStatus(w, ReplacementStatus.APPROVED, noteVal)}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-400 text-xs font-bold cursor-pointer"
                >
                  موافقة على الاستبدال
                </button>
              )}
              {status !== ReplacementStatus.COMPLETED && (
                <button
                  type="button"
                  onClick={() => void onUpdateStatus(w, ReplacementStatus.COMPLETED, noteVal)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 text-xs font-bold cursor-pointer"
                >
                  تم الاستبدال
                </button>
              )}
              {status !== ReplacementStatus.REJECTED && (
                <button
                  type="button"
                  onClick={() => void onUpdateStatus(w, ReplacementStatus.REJECTED, noteVal)}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold cursor-pointer"
                >
                  رفض
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const DeveloperCatalogTab: React.FC<{
  accessories: ReturnType<typeof useStore>['accessories'];
  games: ReturnType<typeof useStore>['games'];
  remoteCatalogItems: ReturnType<typeof useStore>['remoteCatalogItems'];
  storeSettings: ReturnType<typeof useStore>['storeSettings'];
  onSaveCatalogItem: (id: string, item: ReturnType<typeof useStore>['remoteCatalogItems'][number]) => Promise<void>;
  onDeleteCatalogItem: (id: string) => Promise<void>;
}> = ({ accessories, games, remoteCatalogItems, storeSettings, onSaveCatalogItem, onDeleteCatalogItem }) => {
  const [subTab, setSubTab] = useState<'accessories' | 'packages' | 'games'>('accessories');
  const [itemDraft, setItemDraft] = useState<CatalogEditDraft | null>(null);
  const [gameDraft, setGameDraft] = useState<GameEditDraft | null>(null);

  const remoteMap = useMemo(() => {
    const m = new Map<string, (typeof remoteCatalogItems)[number]>();
    remoteCatalogItems.forEach((i) => m.set(i.id, i));
    return m;
  }, [remoteCatalogItems]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {[
            { id: 'accessories', label: `الإكسسوارات (${accessories.length})` },
            { id: 'packages', label: 'باقات الألعاب' },
            { id: 'games', label: `الألعاب (${games.length})` }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'accessories' | 'packages' | 'games')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                subTab === t.id
                  ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)]'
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
          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {subTab === 'accessories'
            ? 'إضافة منتج'
            : subTab === 'packages'
              ? 'إضافة باقة شحن'
              : 'إضافة لعبة'}
        </button>
      </div>

      {subTab === 'accessories' && (
        <div className="space-y-2">
          {accessories.map((p) => {
            const hasRemote = remoteMap.has(p.id);
            return (
              <div
                key={p.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-[var(--primary)] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{p.titleAr}</p>
                    <p className="text-[11px] text-[var(--primary)] font-bold">
                      {formatEgp(p.priceEgp)}
                      {p.warrantyMonths > 0 ? ' • ضمان سنة' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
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
                        gameId: 'pubg',
                        amountText: '',
                        priceText: String(Math.round(p.priceEgp)),
                        originalPriceText: p.originalPriceEgp
                          ? String(Math.round(p.originalPriceEgp))
                          : '',
                        badgeAr: p.badgeAr ?? '',
                        imageData: p.imageData ?? '',
                        featuredDeal: p.featuredDeal,
                        warrantyMonths: p.warrantyMonths,
                        active: true
                      })
                    }
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {hasRemote && (
                    <button
                      type="button"
                      onClick={() => void onDeleteCatalogItem(p.id)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'packages' && (
        <div className="space-y-4">
          {games.map((g) => (
            <div key={g.id} className="space-y-2">
              <h4 className="text-xs font-extrabold text-amber-400">{g.nameAr}</h4>
              {g.packages.map((pkg) => {
                const hasRemote = remoteMap.has(pkg.id);
                return (
                  <div
                    key={pkg.id}
                    className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-extrabold">{pkg.label}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {pkg.amountText} • <strong className="text-amber-400">{formatEgp(pkg.priceEgp)}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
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
                            active: true
                          })
                        }
                        className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {hasRemote && (
                        <button
                          type="button"
                          onClick={() => void onDeleteCatalogItem(pkg.id)}
                          className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {subTab === 'games' && (
        <div className="space-y-2">
          {games.map((g) => {
            const hasRemote = remoteMap.has(g.id);
            return (
              <div
                key={g.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                    <Gamepad2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold">{g.nameAr}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {g.currencyNameAr} • {g.packages.length} باقات
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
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
                        active: true
                      })
                    }
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {hasRemote && (
                    <button
                      type="button"
                      onClick={() => void onDeleteCatalogItem(g.id)}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CatalogItemEditorModal
        key={itemDraft?.id ?? (itemDraft ? `new-${itemDraft.itemKind}` : 'closed-item')}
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
