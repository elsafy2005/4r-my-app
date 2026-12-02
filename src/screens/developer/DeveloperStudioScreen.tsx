import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  CheckCircle2,
  Coins,
  Copy,
  Edit3,
  Eraser,
  Eye,
  EyeOff,
  Gamepad2,
  Gift,
  KeyRound,
  Lock,
  MessageSquare,
  Package,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Users,
  Wrench,
  X,
  XCircle
} from 'lucide-react';
import { formatEgp, StoreConfig } from '../../config/storeConfig';
import { DeveloperTab, useStore } from '../../context/StoreContext';
import { DEFAULT_ACCESSORIES, DEFAULT_GAMES } from '../../data/storeCatalog';
import { storeRepository } from '../../services/storeRepository';
import {
  AdminSyncStatus,
  allAccessoryCategoryEntries,
  FirestoreLikeTimestamp,
  isCredentialTopUpGame,
  isGeneralSupportTicket,
  labelForCategoryKey,
  OrderStatus,
  orderStatusFromKey,
  parseProductSpecsText,
  PaymentMethod,
  paymentMethodDisplayLabel,
  ProductReview,
  RedemptionRequest,
  RedemptionStatus,
  redemptionStatusFromKey,
  RemoteCatalogItem,
  ReplacementStatus,
  replacementStatusFromKey,
  SEED_REWARDS_CATALOG,
  StoreCategory,
  StoreOrder,
  SupportTicket,
  TicketStatus,
  ticketStatusFromKey,
  toTimestampDate,
  UserProfile,
  WarrantyReplacementRequest
} from '../../types/store';
import {
  OrderStatusChip,
  RedemptionStatusChip,
  StoreCatalogImage,
  TicketStatusChip,
  WarrantyStatusChip
} from '../../components/StoreUiComponents';
import {
  CatalogEditDraft,
  CatalogItemEditorModal,
  formatDevErrorAr,
  GameEditDraft,
  GameTitleEditorModal,
  SendCustomerMessageModal
} from './DeveloperDialogs';
import {
  DeveloperMarketingTab,
  DeveloperSettingsTab,
  DeveloperUiImagesTab
} from './DeveloperMarketingAndUiTabs';

function formatDevTimestamp(ts?: FirestoreLikeTimestamp | null): string {
  const d = toTimestampDate(ts);
  if (!d) return '';
  try {
    return d.toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
}

function formatDevMillis(ms?: number | null): string {
  if (!ms || ms <= 0) return '';
  try {
    return new Date(ms).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '';
  }
}

export const DeveloperStudioScreen: React.FC = () => {
  const {
    currentUser,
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
    adminUsers,
    adminRedemptionRequests,
    adminSyncStatus,
    games,
    remoteCatalogItems,
    storeSettings,
    storePromos,
    promoCodesV2,
    rewards,
    storeAnnouncements,
    productReviews,
    uiSlots,
    openTicketChat,
    removeProductReviewCommentAdmin,
    deleteProductReview,
    showMessage
  } = useStore();

  const [directMessageTarget, setDirectMessageTarget] = useState<UserProfile | null>(null);

  if (!developerStudioOpen || !isAdminUser) return null;

  const tabs: Array<{ id: DeveloperTab; label: string; badge?: number }> = [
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
      id: 'users',
      label: 'المستخدمون والنقاط',
      badge: adminUsers.filter((u) => Boolean(u.referredBy?.trim()) && !u.referralRewarded).length
    },
    {
      id: 'redemptions',
      label: 'طلبات الاسترداد',
      badge: adminRedemptionRequests.filter((r) => r.status === RedemptionStatus.PENDING).length
    },
    {
      id: 'warranty',
      label: 'طلبات الضمان',
      badge: adminWarrantyRequests.filter((w) => w.status === ReplacementStatus.PENDING).length
    },
    { id: 'catalog', label: 'المنتجات والألعاب' },
    { id: 'marketing', label: 'العروض والمكافآت' },
    { id: 'ui_images', label: 'صور الواجهة' },
    { id: 'settings', label: 'الإعدادات والأقسام' }
  ];

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      showMessage(`تم نسخ ${label}`);
    } catch {
      showMessage('تعذر النسخ التلقائي');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-app)] flex flex-col overflow-hidden">
      {/* Studio Top Bar */}
      <header className="pt-safe border-b border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black">استوديو المطور — 4R ONLINE</h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              إدارة الطلبات، المستخدمين والنقاط، المكافآت، التذاكر، الكتالوج، وإعدادات المتجر
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isDeveloperUnlocked && (
            <button
              type="button"
              onClick={lockDeveloperStudio}
              title="قفل الاستوديو"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold hover:bg-rose-500/25 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">قفل</span>
            </button>
          )}
          <button
            type="button"
            onClick={closeDeveloperStudio}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-bold hover:border-[var(--primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
            العودة للمتجر
          </button>
        </div>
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
                tickets={adminTickets}
                onOpenTicket={(t) => openTicketChat(t, true)}
                onCopyText={handleCopyText}
                onNotifyError={showMessage}
                onMessageOrderCustomer={(order) =>
                  setDirectMessageTarget(
                    adminUsers.find((u) => u.uid === order.userId) ?? {
                      uid: order.userId,
                      name: order.userName || order.recipientName || 'عميل 4R ONLINE',
                      email: order.customerEmail || '',
                      phone: order.phone || '',
                      points: 0,
                      referralCode: '',
                      role: 'user'
                    }
                  )
                }
                onUpdateOrderStatus={async (o, nextStatus, verified, msg) => {
                  await storeRepository.updateOrderStatusAdmin(
                    o.userId,
                    o.id,
                    nextStatus,
                    verified,
                    Boolean(o.isTopLevelOrder),
                    o.orderNumber
                  );
                  showMessage(msg);
                }}
                onDeleteOrder={async (o) => {
                  await storeRepository.deleteOrderAdmin(
                    o.userId,
                    o.id,
                    Boolean(o.isTopLevelOrder)
                  );
                  showMessage(`تم حذف الطلب ${o.orderNumber}`);
                }}
                onDeleteAllOrders={async (list) => {
                  await storeRepository.deleteAllOrdersAdmin(list);
                  showMessage('تم حذف جميع الطلبات');
                }}
              />
            )}

            {activeDevTab === 'users' && (
              <DeveloperUsersTab
                users={adminUsers}
                syncStatus={adminSyncStatus}
                onCopyText={handleCopyText}
                onNotifyError={showMessage}
                onMessageUser={(user) => setDirectMessageTarget(user)}
                onAdjustPointsDelta={async (user, delta) => {
                  await storeRepository.adjustUserPointsDeltaAdmin(user.uid, delta);
                  showMessage(
                    delta >= 0
                      ? `تمت إضافة ${delta} نقطة إلى ${user.name}`
                      : `تم خصم ${Math.abs(delta)} نقطة من ${user.name}`
                  );
                }}
                onSetExactPoints={async (user, nextPoints) => {
                  await storeRepository.adjustUserPointsAdmin(user.uid, nextPoints);
                  showMessage(`تم تحديث رصيد ${user.name} إلى ${Math.max(0, nextPoints)} نقطة`);
                }}
                onGrantReferralReward={async (invited, inviter) => {
                  await storeRepository.grantReferralRewardAdmin(invited, inviter);
                  showMessage(
                    `تم تفعيل مكافأة الدعوة! +30 لـ ${inviter.name} و +20 لـ ${invited.name}`
                  );
                }}
              />
            )}

            {activeDevTab === 'redemptions' && (
              <DeveloperRedemptionsTab
                requests={adminRedemptionRequests}
                onCopyText={handleCopyText}
                onNotifyError={showMessage}
                onConfirmDelivery={async (req) => {
                  const issuedCode = await storeRepository.updateRedemptionRequestAdmin(
                    req,
                    RedemptionStatus.COMPLETED
                  );
                  showMessage(
                    issuedCode
                      ? `تم تسليم المكافأة وإنشاء كود الخصم ${issuedCode}`
                      : `تم تأكيد تسليم مكافأة ${req.userName} وخصم ${req.pointsDeducted} نقطة`
                  );
                }}
                onReject={async (req) => {
                  await storeRepository.updateRedemptionRequestAdmin(
                    req,
                    RedemptionStatus.REJECTED
                  );
                  showMessage('تم رفض طلب الاسترداد وإبلاغ العميل');
                }}
                onDelete={async (req) => {
                  await storeRepository.deleteRedemptionRequestAdmin(req.id);
                  showMessage('تم حذف سجل الاسترداد');
                }}
              />
            )}

            {activeDevTab === 'warranty' && (
              <DeveloperWarrantyTab
                requests={adminWarrantyRequests}
                onNotifyError={showMessage}
                onUpdateStatus={async (req, status, note) => {
                  await storeRepository.updateWarrantyStatusAdmin(req.userId, req.id, status, note);
                  showMessage('تم تحديث حالة طلب الضمان');
                }}
                onDeleteRequest={async (req) => {
                  await storeRepository.deleteWarrantyRequestAdmin(req.userId, req.id);
                  showMessage('تم حذف طلب الضمان');
                }}
              />
            )}

            {activeDevTab === 'catalog' && (
              <DeveloperCatalogTab
                remoteCatalogItems={remoteCatalogItems}
                productReviews={productReviews}
                storeSettings={storeSettings}
                onNotifyError={showMessage}
                onSaveCatalogItem={async (id, item) => {
                  await storeRepository.saveCatalogItem(id, item);
                  showMessage('تم حفظ العنصر في الكتالوج');
                }}
                onDeleteCatalogItem={async (id) => {
                  await storeRepository.deleteCatalogItem(id);
                  showMessage('تم حذف التعديل / العنصر');
                }}
                onRemoveReviewComment={removeProductReviewCommentAdmin}
                onDeleteReview={deleteProductReview}
              />
            )}

            {activeDevTab === 'marketing' && (
              <DeveloperMarketingTab
                orders={adminOrders}
                tickets={adminTickets}
                warrantyRequests={adminWarrantyRequests}
                remoteCatalogItems={remoteCatalogItems}
                promos={storePromos}
                promoCodesV2={promoCodesV2}
                rewards={rewards}
                announcements={storeAnnouncements}
                games={games}
                storeSettings={storeSettings}
                onNotifyError={showMessage}
                adminSyncStatus={adminSyncStatus}
                onCopyText={handleCopyText}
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
                onDeletePromo={async (id, code) => {
                  await storeRepository.deletePromoCode(id, code);
                  showMessage(`تم حذف البرومو كود ${code ?? id}`);
                }}
                onSavePromoV2={async (promo) => {
                  await storeRepository.savePromoCodeV2Admin(promo);
                  showMessage(`تم حفظ الكود ${promo.code}`);
                }}
                onDeletePromoV2={async (docId, code) => {
                  await storeRepository.deletePromoCodeV2Admin(docId, code);
                  showMessage(`تم حذف الكود ${code}`);
                }}
                onRestoreDefaultPromos={async () => {
                  await storeRepository.saveStoreSettings({
                    ...storeSettings,
                    disabledDefaultPromos: []
                  });
                  showMessage('تمت استعادة الأكواد الافتراضية');
                }}
                onSaveReward={async (id, reward) => {
                  await storeRepository.saveRewardAdmin(id, reward);
                  showMessage('تم حفظ المكافأة بنجاح');
                }}
                onDeleteReward={async (id) => {
                  const isSeed = SEED_REWARDS_CATALOG.some((s) => s.id === id.trim());
                  await storeRepository.deleteRewardAdmin(id);
                  showMessage(
                    isSeed
                      ? 'تم إخفاء المكافأة الافتراضية من الويب والتطبيق (يمكنك إعادة تفعيلها بزر العين)'
                      : 'تم حذف المكافأة نهائياً'
                  );
                }}
                onSeedDefaultRewards={async () => {
                  await storeRepository.seedDefaultRewardsAdmin();
                  showMessage('تمت إضافة باقة المكافآت المقترحة بنجاح');
                }}
                onSaveAnnouncement={async (id, ann, isEdit) => {
                  await storeRepository.saveAnnouncement(id, ann, isEdit);
                  showMessage(isEdit ? 'تم تحديث الإشعار' : 'تم إرسال الإشعار للويب والتطبيق');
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
                onNotifyError={showMessage}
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
                onNotifyError={showMessage}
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

      <SendCustomerMessageModal
        targetUser={directMessageTarget}
        onClose={() => setDirectMessageTarget(null)}
        onSend={async (params) => {
          await storeRepository.sendDirectMessageToCustomerAdmin({
            ...params,
            senderUid: currentUser?.uid ?? 'admin',
            senderName: 'إدارة 4R ONLINE'
          });
          showMessage(`تم إرسال الرسالة إلى ${params.customerName || 'العميل'} (الويب والتطبيق)`);
        }}
      />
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
  tickets: SupportTicket[];
  onOpenTicket: (ticket: SupportTicket) => void;
}> = ({ tickets, onOpenTicket }) => {
  const [filter, setFilter] = useState<
    'all' | 'unread' | 'open' | 'answered' | 'closed' | 'support'
  >('all');
  const [search, setSearch] = useState('');

  const counts = useMemo(
    () => ({
      all: tickets.length,
      unread: tickets.filter((t) => t.unreadForAdmin).length,
      open: tickets.filter((t) => ticketStatusFromKey(t.status) === TicketStatus.OPEN).length,
      answered: tickets.filter((t) => ticketStatusFromKey(t.status) === TicketStatus.ANSWERED)
        .length,
      closed: tickets.filter((t) => ticketStatusFromKey(t.status) === TicketStatus.CLOSED).length,
      support: tickets.filter((t) => isGeneralSupportTicket(t)).length
    }),
    [tickets]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      const status = ticketStatusFromKey(t.status);
      if (filter === 'unread' && !t.unreadForAdmin) return false;
      if (filter === 'open' && status !== TicketStatus.OPEN) return false;
      if (filter === 'answered' && status !== TicketStatus.ANSWERED) return false;
      if (filter === 'closed' && status !== TicketStatus.CLOSED) return false;
      if (filter === 'support' && !isGeneralSupportTicket(t)) return false;
      if (!q) return true;
      return (
        t.orderNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q) ||
        (t.customerEmail ?? '').toLowerCase().includes(q) ||
        (t.customerName ?? '').toLowerCase().includes(q)
      );
    });
  }, [tickets, filter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `الكل (${counts.all})` },
          { id: 'unread', label: `بانتظار ردك (${counts.unread})` },
          { id: 'open', label: `مفتوحة (${counts.open})` },
          { id: 'answered', label: `تم الرد (${counts.answered})` },
          { id: 'closed', label: `مغلقة (${counts.closed})` },
          { id: 'support', label: `خدمة العملاء (${counts.support})` }
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id as typeof filter)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              filter === chip.id
                ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)]'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث برقم الطلب، الإيميل، الاسم، أو الموضوع..."
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2 text-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد تذاكر مطابقة حالياً.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const updatedLabel = formatDevTimestamp(t.updatedAt ?? t.createdAt);
            const isSupport = isGeneralSupportTicket(t);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onOpenTicket(t)}
                className="w-full text-right rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2 hover:border-[var(--primary)] transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[var(--primary)]" />
                    <span className="text-sm font-black">
                      {isSupport ? 'خدمة العملاء' : t.orderNumber}
                    </span>
                    {!isSupport && (
                      <span className="text-xs text-[var(--text-muted)]">
                        • {formatEgp(t.orderTotal)} • {paymentMethodDisplayLabel(t.paymentMethod)}
                      </span>
                    )}
                  </div>
                  <TicketStatusChip statusKey={t.status} />
                </div>
                <p className="text-xs font-extrabold">{t.subject}</p>
                <p className="text-xs text-[var(--text-muted)] line-clamp-1">{t.lastMessage}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                  <span>
                    {t.customerName || t.customerEmail || t.userId}
                    {t.customerName && t.customerEmail ? ` (${t.customerEmail})` : ''}
                    {updatedLabel ? ` • ${updatedLabel}` : ''}
                  </span>
                  {t.unreadForAdmin && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold">
                      بانتظار ردك
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const DeveloperOrdersTab: React.FC<{
  orders: StoreOrder[];
  tickets: SupportTicket[];
  onOpenTicket: (t: SupportTicket) => void;
  onMessageOrderCustomer: (order: StoreOrder) => void;
  onCopyText: (text: string, label: string) => Promise<void>;
  onUpdateOrderStatus: (
    o: StoreOrder,
    nextStatus: OrderStatus,
    verified: boolean,
    msg: string
  ) => Promise<void>;
  onDeleteOrder: (o: StoreOrder) => Promise<void>;
  onDeleteAllOrders: (list: StoreOrder[]) => Promise<void>;
  onNotifyError: (msg: string) => void;
}> = ({
  orders,
  tickets,
  onOpenTicket,
  onMessageOrderCustomer,
  onCopyText,
  onUpdateOrderStatus,
  onDeleteOrder,
  onDeleteAllOrders,
  onNotifyError
}) => {
  const [filter, setFilter] = useState<'awaiting' | 'processing' | 'completed' | 'cancelled' | 'all'>(
    'awaiting'
  );
  const [search, setSearch] = useState('');
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [pendingDeleteOrderId, setPendingDeleteOrderId] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const runOrderAction = async (orderId: string, fn: () => Promise<void>) => {
    if (busyOrderId) return;
    setBusyOrderId(orderId);
    try {
      await fn();
    } catch (err) {
      onNotifyError(formatDevErrorAr(err));
    } finally {
      setBusyOrderId(null);
    }
  };

  const counts = useMemo(
    () => ({
      awaiting: orders.filter(
        (o) =>
          o.status === OrderStatus.AWAITING_PAYMENT_REVIEW || o.status === OrderStatus.PENDING
      ).length,
      processing: orders.filter((o) => o.status === OrderStatus.PROCESSING).length,
      completed: orders.filter((o) => o.status === OrderStatus.COMPLETED).length,
      cancelled: orders.filter((o) => o.status === OrderStatus.CANCELLED).length,
      all: orders.length
    }),
    [orders]
  );

  const ticketsByOrderId = useMemo(() => {
    const map = new Map<string, SupportTicket>();
    tickets.forEach((t) => {
      if (t.orderId && !map.has(t.orderId)) map.set(t.orderId, t);
    });
    return map;
  }, [tickets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (
        filter === 'awaiting' &&
        o.status !== OrderStatus.AWAITING_PAYMENT_REVIEW &&
        o.status !== OrderStatus.PENDING
      ) {
        return false;
      }
      if (filter === 'processing' && o.status !== OrderStatus.PROCESSING) return false;
      if (filter === 'completed' && o.status !== OrderStatus.COMPLETED) return false;
      if (filter === 'cancelled' && o.status !== OrderStatus.CANCELLED) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.itemsSummary.toLowerCase().includes(q) ||
        (o.userName ?? '').toLowerCase().includes(q) ||
        (o.customerEmail ?? '').toLowerCase().includes(q) ||
        (o.payerPhone ?? '').toLowerCase().includes(q) ||
        (o.phone ?? '').toLowerCase().includes(q) ||
        (o.recipientName ?? '').toLowerCase().includes(q) ||
        (o.appliedPromoCode ?? '').toLowerCase().includes(q) ||
        (o.topUpDetails ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, filter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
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

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث برقم الطلب، إيميل العميل، رقم التحويل، أو بيانات الشحن / Player ID..."
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2 text-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد طلبات في هذا القسم.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const status = orderStatusFromKey(order.status);
            const isFinal = status === OrderStatus.COMPLETED || status === OrderStatus.CANCELLED;
            const linkedTicket = ticketsByOrderId.get(order.id);
            const createdLabel = formatDevTimestamp(order.createdAt);
            return (
              <div
                key={order.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Package className="w-4 h-4 text-[var(--primary)]" />
                    <button
                      type="button"
                      onClick={() => void onCopyText(order.orderNumber, 'رقم الطلب')}
                      className="inline-flex items-center gap-1 text-sm font-black hover:text-[var(--primary)] cursor-pointer"
                    >
                      <span>{order.orderNumber}</span>
                      <Copy className="w-3 h-3 text-[var(--text-muted)]" />
                    </button>
                    <span className="text-xs font-extrabold text-[var(--primary)]">
                      {formatEgp(order.totalAmount)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        order.paymentVerified ||
                        (order.isTopLevelOrder &&
                          (status === OrderStatus.PROCESSING || status === OrderStatus.COMPLETED))
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-amber-500/15 text-amber-400'
                      }`}
                    >
                      {order.paymentVerified
                        ? 'تم التحقق من الدفع'
                        : order.isTopLevelOrder &&
                            (status === OrderStatus.PROCESSING || status === OrderStatus.COMPLETED)
                          ? 'طلب تطبيق مؤكد'
                          : 'دفع غير مؤكد'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <OrderStatusChip statusKey={order.status} />
                    {pendingDeleteOrderId === order.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyOrderId !== null}
                          onClick={() => {
                            setPendingDeleteOrderId(null);
                            void runOrderAction(order.id, () => onDeleteOrder(order));
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold disabled:opacity-50 cursor-pointer"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteOrderId(null)}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busyOrderId !== null}
                        onClick={() => setPendingDeleteOrderId(order.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                  {order.userName && (
                    <span className="font-extrabold text-[var(--text-main)]">الاسم: {order.userName}</span>
                  )}
                  {order.customerEmail && (
                    <span className="text-[var(--primary)] font-bold">الإيميل: {order.customerEmail}</span>
                  )}
                  {order.phone && (
                    <button
                      type="button"
                      onClick={() => void onCopyText(order.phone ?? '', 'هاتف العميل')}
                      className="inline-flex items-center gap-1 text-emerald-400 font-bold hover:underline cursor-pointer"
                    >
                      <span>الهاتف: {order.phone}</span>
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                  {order.isTopLevelOrder && (
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                      طلب مباشر / التطبيق
                    </span>
                  )}
                  {createdLabel && <span>التاريخ: {createdLabel}</span>}
                  <span>عدد القطع: {order.itemsCount}</span>
                </div>

                <p className="text-xs font-bold">{order.itemsSummary}</p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                  <span>المجموع: {formatEgp(order.subtotal)}</span>
                  {order.appliedPromoCode && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold">
                      <Tag className="w-3 h-3" />
                      كود: {order.appliedPromoCode}
                    </span>
                  )}
                  {order.discount > 0 && (
                    <span className="text-emerald-400">الخصم: -{formatEgp(order.discount)}</span>
                  )}
                  <span>الشحن: {order.shippingFee > 0 ? formatEgp(order.shippingFee) : 'مجاني'}</span>
                  <span className="font-bold text-[var(--text-main)]">
                    الإجمالي: {formatEgp(order.totalAmount)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span>الدفع: {paymentMethodDisplayLabel(order.paymentMethod)}</span>
                  {order.payerPhone && (
                    <button
                      type="button"
                      onClick={() => void onCopyText(order.payerPhone ?? '', 'رقم التحويل')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-main)] font-bold hover:text-[var(--primary)] cursor-pointer"
                    >
                      <span>المحوّل منه: {order.payerPhone}</span>
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                  {order.transferredAmount ? (
                    <span>المبلغ المحوّل: {formatEgp(order.transferredAmount)}</span>
                  ) : null}
                </div>

                {order.topUpDetails && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 flex items-center justify-between gap-2">
                    <p className="text-xs text-amber-400 font-bold break-all">
                      بيانات الشحن: {order.topUpDetails}
                    </p>
                    <button
                      type="button"
                      onClick={() => void onCopyText(order.topUpDetails ?? '', 'بيانات الشحن')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      نسخ
                    </button>
                  </div>
                )}

                {(order.shippingAddress || order.pickupBranch) && (
                  <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                    <span>
                      {order.paymentMethod === PaymentMethod.BRANCH_PICKUP
                        ? 'الاستلام من الفرع:'
                        : 'التوصيل:'}{' '}
                      <strong className="text-[var(--text-main)]">
                        {order.recipientName || order.userName || 'العميل'}
                      </strong>{' '}
                      {order.phone ? `(${order.phone}) ` : ''}—{' '}
                      {order.pickupBranch || order.shippingAddress}
                    </span>
                    {order.phone && (
                      <button
                        type="button"
                        onClick={() => void onCopyText(order.phone ?? '', 'رقم المستلم')}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-card)] text-[11px] font-bold text-[var(--primary)] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        نسخ الرقم
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {!isFinal && (
                    <>
                      {!order.paymentVerified && status !== OrderStatus.PROCESSING && (
                        <button
                          type="button"
                          disabled={busyOrderId !== null}
                          onClick={() =>
                            void runOrderAction(order.id, () =>
                              onUpdateOrderStatus(
                                order,
                                OrderStatus.PROCESSING,
                                true,
                                `تم تأكيد دفع الطلب ${order.orderNumber}`
                              )
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          تأكيد الدفع والتنفيذ
                        </button>
                      )}
                      {status !== OrderStatus.PROCESSING && order.paymentVerified && (
                        <button
                          type="button"
                          disabled={busyOrderId !== null}
                          onClick={() =>
                            void runOrderAction(order.id, () =>
                              onUpdateOrderStatus(
                                order,
                                OrderStatus.PROCESSING,
                                true,
                                `تم تحويل الطلب ${order.orderNumber} لقيد التنفيذ`
                              )
                            )
                          }
                          className="px-3.5 py-2 rounded-xl bg-cyan-500/20 text-cyan-400 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                        >
                          قيد التنفيذ
                        </button>
                      )}
                      {status !== OrderStatus.PENDING && (
                        <button
                          type="button"
                          disabled={busyOrderId !== null}
                          onClick={() =>
                            void runOrderAction(order.id, () =>
                              onUpdateOrderStatus(
                                order,
                                OrderStatus.PENDING,
                                order.paymentVerified,
                                `تم تحويل الطلب ${order.orderNumber} لقيد التجهيز`
                              )
                            )
                          }
                          className="px-3 py-2 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold disabled:opacity-50 cursor-pointer"
                        >
                          قيد التجهيز
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyOrderId !== null}
                        onClick={() =>
                          void runOrderAction(order.id, () =>
                            onUpdateOrderStatus(
                              order,
                              OrderStatus.COMPLETED,
                              true,
                              `تم إكمال الطلب ${order.orderNumber}`
                            )
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCheck className="w-4 h-4" />
                        تحديث إلى مكتمل
                      </button>
                      <button
                        type="button"
                        disabled={busyOrderId !== null}
                        onClick={() =>
                          void runOrderAction(order.id, () =>
                            onUpdateOrderStatus(
                              order,
                              OrderStatus.CANCELLED,
                              order.paymentVerified,
                              `تم إلغاء الطلب ${order.orderNumber}`
                            )
                          )
                        }
                        className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        إلغاء الطلب
                      </button>
                    </>
                  )}
                  {linkedTicket && (
                    <button
                      type="button"
                      onClick={() => onOpenTicket(linkedTicket)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-500/15 text-indigo-300 text-xs font-bold cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      محادثة تذكرة الطلب
                    </button>
                  )}
                  {order.userId && (
                    <button
                      type="button"
                      onClick={() => onMessageOrderCustomer(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 text-cyan-300 text-xs font-bold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      مراسلة العميل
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
                disabled={busyOrderId !== null}
                onClick={() => {
                  setConfirmDeleteAll(false);
                  void runOrderAction('__all__', () => onDeleteAllOrders(orders));
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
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

const DeveloperUsersTab: React.FC<{
  users: UserProfile[];
  syncStatus: AdminSyncStatus;
  onCopyText: (text: string, label: string) => Promise<void>;
  onMessageUser: (user: UserProfile) => void;
  onAdjustPointsDelta: (user: UserProfile, delta: number) => Promise<void>;
  onSetExactPoints: (user: UserProfile, nextPoints: number) => Promise<void>;
  onGrantReferralReward: (invited: UserProfile, inviter: UserProfile) => Promise<void>;
  onNotifyError: (msg: string) => void;
}> = ({
  users,
  syncStatus,
  onCopyText,
  onMessageUser,
  onAdjustPointsDelta,
  onSetExactPoints,
  onGrantReferralReward,
  onNotifyError
}) => {
  const [search, setSearch] = useState('');
  const [customPointsDraft, setCustomPointsDraft] = useState<Record<string, string>>({});
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const runUserAction = async (uid: string, fn: () => Promise<void>) => {
    if (busyUid) return;
    setBusyUid(uid);
    try {
      await fn();
    } catch (err) {
      onNotifyError(formatDevErrorAr(err));
    } finally {
      setBusyUid(null);
    }
  };

  const usersByRefCode = useMemo(() => {
    const map = new Map<string, UserProfile>();
    users.forEach((u) => {
      if (u.referralCode?.trim()) {
        map.set(u.referralCode.trim().toUpperCase(), u);
      }
    });
    return map;
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.referralCode.toLowerCase().includes(q) ||
        (u.referredBy ?? '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const pendingReferralCount = useMemo(
    () => users.filter((u) => Boolean(u.referredBy?.trim()) && !u.referralRewarded).length,
    [users]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/25 p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span>
            قاعدة البيانات الموحدة (الويب والأندرويد):{' '}
            <code className="text-[var(--text-main)] font-bold">{syncStatus.databaseId}</code>
          </span>
          <button
            type="button"
            onClick={() => void onCopyText(syncStatus.databaseId, 'معرّف قاعدة البيانات')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[var(--primary)] font-bold cursor-pointer"
          >
            <Copy className="w-3 h-3" />
            نسخ Database ID
          </button>
        </div>

        {Object.keys(syncStatus.listenerErrors).length > 0 && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/25 p-2.5 space-y-1 text-[11px] text-rose-300">
            <p className="font-extrabold">تنبيهات قراءة قاعدة البيانات:</p>
            {Object.entries(syncStatus.listenerErrors)
              .slice(0, 3)
              .map(([path, err]) => (
                <p key={path} className="break-words">
                  • {path}: {err}
                </p>
              ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 text-center">
          <p className="text-lg font-black text-[var(--primary)]">{users.length}</p>
          <p className="text-[11px] font-bold text-[var(--text-muted)]">إجمالي المستخدمين</p>
        </div>
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 text-center">
          <p className="text-lg font-black text-amber-400">
            {users.reduce((acc, u) => acc + u.points, 0)}
          </p>
          <p className="text-[11px] font-bold text-[var(--text-muted)]">مجموع النقاط</p>
        </div>
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 text-center">
          <p className="text-lg font-black text-emerald-400">{pendingReferralCount}</p>
          <p className="text-[11px] font-bold text-[var(--text-muted)]">دعوات بانتظار التفعيل</p>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بالاسم، الإيميل، رقم الهاتف، أو كود الدعوة..."
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2.5 text-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا يوجد مستخدمون مطابقون للبحث.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((user) => {
            const refByClean = user.referredBy?.trim().toUpperCase() || '';
            const inviter = refByClean ? usersByRefCode.get(refByClean) : undefined;
            const canGrantReferral =
              Boolean(inviter) &&
              inviter?.uid !== user.uid &&
              !user.referralRewarded;
            const draftStr = (customPointsDraft[user.uid] ?? '').trim();
            const parsedCustomPts = draftStr
              ? Number(StoreConfig.normalizeDigits(draftStr))
              : Number.NaN;
            const isValidCustomPts =
              draftStr.length > 0 &&
              Number.isFinite(parsedCustomPts) &&
              parsedCustomPts >= 0 &&
              parsedCustomPts <= 1000000;
            const isUserBusy = busyUid === user.uid;

            return (
              <div
                key={user.uid}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Users className="w-4 h-4 text-[var(--primary)]" />
                      <span className="text-sm font-black">{user.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          user.role === 'admin'
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'bg-slate-500/20 text-[var(--text-muted)]'
                        }`}
                      >
                        {user.role === 'admin' ? 'أدمن' : 'عميل'}
                      </span>
                      {user.platform && (
                        <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                          {user.platform}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--primary)] break-all">{user.email}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                      {user.phone ? (
                        <button
                          type="button"
                          onClick={() => void onCopyText(user.phone, 'رقم الهاتف')}
                          className="inline-flex items-center gap-1 text-emerald-400 font-bold cursor-pointer"
                        >
                          <span>هاتف: {user.phone}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      ) : (
                        <span>بدون رقم هاتف</span>
                      )}
                      <button
                        type="button"
                        onClick={() => void onCopyText(user.referralCode, 'كود الدعوة')}
                        className="inline-flex items-center gap-1 font-bold text-[var(--text-main)] cursor-pointer"
                      >
                        <span>كود الدعوة: {user.referralCode}</span>
                        <Copy className="w-3 h-3" />
                      </button>
                      {refByClean && (
                        <span className="text-amber-400 font-bold">
                          مدعو بكود: {refByClean}
                          {user.referralRewarded ? ' (تمت المكافأة)' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMessageUser(user)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-extrabold hover:bg-cyan-500/25 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      مراسلة
                    </button>
                    <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-1.5 text-center">
                      <p className="text-base font-black text-amber-400">{user.points}</p>
                      <p className="text-[10px] font-bold text-amber-300">نقطة</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-color)]/60">
                  <button
                    type="button"
                    disabled={isUserBusy}
                    onClick={() =>
                      void runUserAction(user.uid, () => onAdjustPointsDelta(user, 10))
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    +10
                  </button>
                  <button
                    type="button"
                    disabled={isUserBusy}
                    onClick={() =>
                      void runUserAction(user.uid, () => onAdjustPointsDelta(user, 25))
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    +25
                  </button>
                  <button
                    type="button"
                    disabled={isUserBusy}
                    onClick={() =>
                      void runUserAction(user.uid, () => onAdjustPointsDelta(user, -10))
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    -10
                  </button>
                  <button
                    type="button"
                    disabled={isUserBusy}
                    onClick={() =>
                      void runUserAction(user.uid, () => onAdjustPointsDelta(user, -25))
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    -25
                  </button>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      value={customPointsDraft[user.uid] ?? ''}
                      onChange={(e) =>
                        setCustomPointsDraft((prev) => ({ ...prev, [user.uid]: e.target.value }))
                      }
                      placeholder="رصيد مخصص"
                      className="w-24 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={isUserBusy || !isValidCustomPts}
                      onClick={() => {
                        if (!isValidCustomPts) return;
                        void runUserAction(user.uid, async () => {
                          await onSetExactPoints(user, Math.round(parsedCustomPts));
                          setCustomPointsDraft((prev) => ({ ...prev, [user.uid]: '' }));
                        });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    >
                      تعيين
                    </button>
                  </div>

                  {canGrantReferral && inviter && (
                    <button
                      type="button"
                      disabled={isUserBusy}
                      onClick={() =>
                        void runUserAction(user.uid, () => onGrantReferralReward(user, inviter))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      تفعيل مكافأة الدعوة (+30 لـ {inviter.name} / +20 للعميل)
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

const DeveloperRedemptionsTab: React.FC<{
  requests: RedemptionRequest[];
  onCopyText: (text: string, label: string) => Promise<void>;
  onConfirmDelivery: (req: RedemptionRequest) => Promise<void>;
  onReject: (req: RedemptionRequest) => Promise<void>;
  onDelete: (req: RedemptionRequest) => Promise<void>;
  onNotifyError: (msg: string) => void;
}> = ({ requests, onCopyText, onConfirmDelivery, onReject, onDelete, onNotifyError }) => {
  const [filter, setFilter] = useState<'pending' | 'completed' | 'rejected' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const runRedemptionAction = async (id: string, fn: () => Promise<void>) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      onNotifyError(formatDevErrorAr(err));
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(
    () => ({
      pending: requests.filter((r) => redemptionStatusFromKey(r.status) === RedemptionStatus.PENDING).length,
      completed: requests.filter((r) => redemptionStatusFromKey(r.status) === RedemptionStatus.COMPLETED).length,
      rejected: requests.filter((r) => redemptionStatusFromKey(r.status) === RedemptionStatus.REJECTED).length,
      all: requests.length
    }),
    [requests]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      const st = redemptionStatusFromKey(r.status);
      if (filter !== 'all' && st !== filter) return false;
      if (!q) return true;
      return (
        r.userName.toLowerCase().includes(q) ||
        r.userEmail.toLowerCase().includes(q) ||
        (r.userPhone ?? '').toLowerCase().includes(q) ||
        r.rewardTitle.toLowerCase().includes(q) ||
        (r.generatedPromoCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [requests, filter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'pending', label: `بانتظار التنفيذ (${counts.pending})` },
          { id: 'completed', label: `مكتملة (${counts.completed})` },
          { id: 'rejected', label: `مرفوضة (${counts.rejected})` },
          { id: 'all', label: `الكل (${counts.all})` }
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id as typeof filter)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              filter === chip.id
                ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)]'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم العميل، الإيميل، الهاتف، الهدية، أو البرومو كود..."
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2 text-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد طلبات استرداد نقاط في هذا القسم.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => {
            const st = redemptionStatusFromKey(req.status);
            const isPending = st === RedemptionStatus.PENDING;
            const timeLabel = formatDevTimestamp(req.timestamp);

            return (
              <div
                key={req.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Gift className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-black">{req.rewardTitle}</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[11px] font-black">
                      <Coins className="w-3 h-3" />
                      {req.pointsDeducted} نقطة
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <RedemptionStatusChip statusKey={req.status} />
                    {pendingDeleteId === req.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => {
                            setPendingDeleteId(null);
                            void runRedemptionAction(req.id, () => onDelete(req));
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => setPendingDeleteId(req.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                  <span className="font-bold text-[var(--text-main)]">العميل: {req.userName}</span>
                  <span className="text-[var(--primary)]">{req.userEmail}</span>
                  {req.userPhone && (
                    <button
                      type="button"
                      onClick={() => void onCopyText(req.userPhone ?? '', 'رقم الهاتف')}
                      className="inline-flex items-center gap-1 text-emerald-400 font-bold cursor-pointer"
                    >
                      <span>{req.userPhone}</span>
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                  {timeLabel && <span>{timeLabel}</span>}
                </div>

                {req.generatedPromoCode && (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 text-xs font-black">
                      <Tag className="w-3.5 h-3.5" />
                      كود الخصم: {req.generatedPromoCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => void onCopyText(req.generatedPromoCode ?? '', 'كود الخصم')}
                      className="text-[11px] font-bold text-[var(--primary)] cursor-pointer"
                    >
                      نسخ
                    </button>
                  </div>
                )}

                {isPending && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runRedemptionAction(req.id, () => onConfirmDelivery(req))
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      تأكيد التسليم (خصم {req.pointsDeducted} نقطة)
                    </button>
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void runRedemptionAction(req.id, () => onReject(req))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      رفض وإرجاع النقاط
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const DeveloperWarrantyTab: React.FC<{
  requests: WarrantyReplacementRequest[];
  onUpdateStatus: (
    req: WarrantyReplacementRequest,
    status: ReplacementStatus,
    note: string
  ) => Promise<void>;
  onDeleteRequest: (req: WarrantyReplacementRequest) => Promise<void>;
  onNotifyError: (msg: string) => void;
}> = ({ requests, onUpdateStatus, onDeleteRequest, onNotifyError }) => {
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'completed' | 'rejected'>(
    'all'
  );
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const runWarrantyAction = async (id: string, fn: () => Promise<void>) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      onNotifyError(formatDevErrorAr(err));
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(
    () => ({
      all: requests.length,
      pending: requests.filter((w) => replacementStatusFromKey(w.status) === ReplacementStatus.PENDING)
        .length,
      approved: requests.filter(
        (w) => replacementStatusFromKey(w.status) === ReplacementStatus.APPROVED
      ).length,
      completed: requests.filter(
        (w) => replacementStatusFromKey(w.status) === ReplacementStatus.COMPLETED
      ).length,
      rejected: requests.filter(
        (w) => replacementStatusFromKey(w.status) === ReplacementStatus.REJECTED
      ).length
    }),
    [requests]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((w) => {
      const st = replacementStatusFromKey(w.status);
      if (filter !== 'all' && st !== filter) return false;
      if (!q) return true;
      return (
        w.orderNumber.toLowerCase().includes(q) ||
        w.productTitle.toLowerCase().includes(q) ||
        w.customerPhone.toLowerCase().includes(q) ||
        (w.customerEmail ?? '').toLowerCase().includes(q) ||
        w.issueDescription.toLowerCase().includes(q)
      );
    });
  }, [requests, filter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `الكل (${counts.all})` },
          { id: 'pending', label: `قيد المراجعة (${counts.pending})` },
          { id: 'approved', label: `تمت الموافقة (${counts.approved})` },
          { id: 'completed', label: `تم الاستبدال (${counts.completed})` },
          { id: 'rejected', label: `مرفوض (${counts.rejected})` }
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id as typeof filter)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              filter === chip.id
                ? 'bg-[var(--primary)] text-slate-950 border-transparent'
                : 'bg-[var(--bg-card)] border-[var(--border-color)]'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم المنتج، رقم الطلب، الهاتف، أو الإيميل..."
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2 text-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
          لا توجد طلبات ضمان مطابقة حالياً.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((w) => {
            const status = replacementStatusFromKey(w.status);
            const noteVal = notesMap[w.id] ?? w.adminNote ?? '';
            const purchaseDate = formatDevMillis(w.purchaseTimestampMillis);
            const submittedDate = formatDevTimestamp(w.createdAt);
            return (
              <div
                key={w.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-sm font-black truncate">{w.productTitle}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <WarrantyStatusChip statusKey={w.status} />
                    {pendingDeleteId === w.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => {
                            setPendingDeleteId(null);
                            void runWarrantyAction(w.id, () => onDeleteRequest(w));
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        title="حذف طلب الضمان"
                        onClick={() => setPendingDeleteId(w.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>طلب: {w.orderNumber}</span>
                  <span>هاتف: {w.customerPhone}</span>
                  {w.customerEmail && <span>{w.customerEmail}</span>}
                  {purchaseDate && <span>تاريخ الشراء: {purchaseDate}</span>}
                  {submittedDate && <span>تاريخ الطلب: {submittedDate}</span>}
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                  {w.noCutConfirmed && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                      بدون قطع ✓
                    </span>
                  )}
                  {w.noBreakConfirmed && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                      بدون كسر ✓
                    </span>
                  )}
                  {w.hasOriginalBoxConfirmed && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                      العلبة الأصلية ✓
                    </span>
                  )}
                </div>

                <p className="text-xs font-semibold">الوصف: {w.issueDescription}</p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(e) => setNotesMap((prev) => ({ ...prev, [w.id]: e.target.value }))}
                    placeholder="ملاحظة الإدارة للعميل (اختياري)"
                    className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() =>
                      void runWarrantyAction(w.id, () => onUpdateStatus(w, status, noteVal))
                    }
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-xs font-bold text-[var(--primary)] disabled:opacity-50 cursor-pointer"
                  >
                    حفظ الملاحظة
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {status !== ReplacementStatus.PENDING && (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runWarrantyAction(w.id, () =>
                          onUpdateStatus(w, ReplacementStatus.PENDING, noteVal)
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      إرجاع لقيد المراجعة
                    </button>
                  )}
                  {status !== ReplacementStatus.APPROVED && (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runWarrantyAction(w.id, () =>
                          onUpdateStatus(w, ReplacementStatus.APPROVED, noteVal)
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-400 text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      موافقة على الاستبدال
                    </button>
                  )}
                  {status !== ReplacementStatus.COMPLETED && (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runWarrantyAction(w.id, () =>
                          onUpdateStatus(w, ReplacementStatus.COMPLETED, noteVal)
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      تم الاستبدال
                    </button>
                  )}
                  {status !== ReplacementStatus.REJECTED && (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runWarrantyAction(w.id, () =>
                          onUpdateStatus(w, ReplacementStatus.REJECTED, noteVal)
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold disabled:opacity-50 cursor-pointer"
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

interface DevAccessoryRow {
  id: string;
  isDefault: boolean;
  hasRemoteOverride: boolean;
  active: boolean;
  titleAr: string;
  subtitleAr: string;
  descriptionAr: string;
  specs: string[];
  specsText?: string | null;
  categoryKey: string;
  priceEgp: number;
  originalPriceEgp?: number | null;
  badgeAr?: string | null;
  featuredDeal: boolean;
  warrantyMonths: number;
  imageData?: string | null;
  imageUrl?: string | null;
  accentColor: string;
}

interface DevPackageRow {
  id: string;
  isDefault: boolean;
  hasRemoteOverride: boolean;
  active: boolean;
  gameId: string;
  label: string;
  amountText: string;
  bonusText?: string | null;
  priceEgp: number;
  popular: boolean;
  imageData?: string | null;
}

interface DevGameRow {
  id: string;
  isDefault: boolean;
  hasRemoteOverride: boolean;
  active: boolean;
  nameAr: string;
  nameEn: string;
  currencyNameAr: string;
  deliveryTimeAr: string;
  idPlaceholderAr: string;
  zonePlaceholderAr: string;
  requiresServerZone: boolean;
  accentColor: string;
  imageData?: string | null;
  imageUrl?: string | null;
  packages: DevPackageRow[];
}

const DeveloperCatalogTab: React.FC<{
  remoteCatalogItems: RemoteCatalogItem[];
  productReviews: ProductReview[];
  storeSettings: ReturnType<typeof useStore>['storeSettings'];
  onSaveCatalogItem: (id: string, item: RemoteCatalogItem) => Promise<void>;
  onDeleteCatalogItem: (id: string) => Promise<void>;
  onRemoveReviewComment: (reviewId: string) => Promise<void>;
  onDeleteReview: (reviewId: string) => Promise<void>;
  onNotifyError: (msg: string) => void;
}> = ({
  remoteCatalogItems,
  productReviews,
  storeSettings,
  onSaveCatalogItem,
  onDeleteCatalogItem,
  onRemoveReviewComment,
  onDeleteReview,
  onNotifyError
}) => {
  const [subTab, setSubTab] = useState<'accessories' | 'packages' | 'games' | 'reviews'>('accessories');
  const [search, setSearch] = useState('');
  const [accCategoryFilter, setAccCategoryFilter] = useState<string>(StoreCategory.ALL);
  const [pkgGameFilter, setPkgGameFilter] = useState<string>('all');
  const [itemDraft, setItemDraft] = useState<CatalogEditDraft | null>(null);
  const [gameDraft, setGameDraft] = useState<GameEditDraft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const runCatalogInline = async (id: string, fn: () => Promise<void>) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      onNotifyError(formatDevErrorAr(err));
    } finally {
      setBusyId(null);
    }
  };

  const remoteMap = useMemo(() => {
    const m = new Map<string, RemoteCatalogItem>();
    remoteCatalogItems.forEach((i) => m.set(i.id, i));
    return m;
  }, [remoteCatalogItems]);

  // Include ALL accessories (active AND hidden/inactive) so developer can re-enable hidden items
  const allDevAccessories = useMemo<DevAccessoryRow[]>(() => {
    const accRemoteMap = new Map<string, RemoteCatalogItem>();
    remoteCatalogItems
      .filter((i) => i.itemKind === 'accessory')
      .forEach((i) => accRemoteMap.set(i.id, i));

    const out: DevAccessoryRow[] = [];
    for (const def of DEFAULT_ACCESSORIES) {
      const ov = accRemoteMap.get(def.id);
      if (ov) {
        const resolvedSpecs =
          ov.specsText !== undefined ? parseProductSpecsText(ov.specsText) : def.specs;
        out.push({
          id: def.id,
          isDefault: true,
          hasRemoteOverride: true,
          active: ov.active,
          titleAr: ov.titleAr || def.titleAr,
          subtitleAr: ov.subtitleAr ?? def.subtitleAr,
          descriptionAr: ov.descriptionAr ?? def.descriptionAr,
          specs: resolvedSpecs,
          specsText: ov.specsText !== undefined ? ov.specsText : def.specs.join('\n'),
          categoryKey: ov.categoryKey?.trim() || def.categoryKey,
          priceEgp: ov.priceEgp > 0 ? ov.priceEgp : def.priceEgp,
          originalPriceEgp: ov.originalPriceEgp ?? def.originalPriceEgp,
          badgeAr: ov.badgeAr ?? def.badgeAr,
          featuredDeal: ov.featuredDeal,
          warrantyMonths: ov.warrantyMonths,
          imageData: ov.imageData ?? def.imageData,
          imageUrl: def.imageUrl,
          accentColor: def.accentColor
        });
        accRemoteMap.delete(def.id);
      } else {
        out.push({
          id: def.id,
          isDefault: true,
          hasRemoteOverride: false,
          active: true,
          titleAr: def.titleAr,
          subtitleAr: def.subtitleAr,
          descriptionAr: def.descriptionAr,
          specs: def.specs,
          specsText: def.specs.join('\n'),
          categoryKey: def.categoryKey,
          priceEgp: def.priceEgp,
          originalPriceEgp: def.originalPriceEgp,
          badgeAr: def.badgeAr,
          featuredDeal: def.featuredDeal,
          warrantyMonths: def.warrantyMonths,
          imageData: def.imageData,
          imageUrl: def.imageUrl,
          accentColor: def.accentColor
        });
      }
    }

    accRemoteMap.forEach((r) => {
      const catKey = r.categoryKey?.trim() || StoreCategory.CHARGERS;
      const resolvedSpecs =
        r.specsText !== undefined
          ? parseProductSpecsText(r.specsText)
          : ['ضمان متجر 4R', 'جودة عالية'];
      out.push({
        id: r.id,
        isDefault: false,
        hasRemoteOverride: true,
        active: r.active,
        titleAr: r.titleAr,
        subtitleAr: r.subtitleAr ?? '',
        descriptionAr: r.descriptionAr ?? '',
        specs: resolvedSpecs,
        specsText: r.specsText !== undefined ? r.specsText : resolvedSpecs.join('\n'),
        categoryKey: catKey,
        priceEgp: r.priceEgp,
        originalPriceEgp: r.originalPriceEgp,
        badgeAr: r.badgeAr,
        featuredDeal: r.featuredDeal,
        warrantyMonths: r.warrantyMonths,
        imageData: r.imageData,
        accentColor: catKey === StoreCategory.WARRANTY ? '#10B981' : '#06B6D4'
      });
    });
    return out;
  }, [remoteCatalogItems]);

  // Include ALL games and ALL packages (active AND hidden/inactive)
  const allDevGames = useMemo<DevGameRow[]>(() => {
    const gameRemoteMap = new Map<string, RemoteCatalogItem>();
    remoteCatalogItems
      .filter((i) => i.itemKind === 'game_title')
      .forEach((i) => gameRemoteMap.set(i.id, i));

    const pkgByGame = new Map<string, Map<string, RemoteCatalogItem>>();
    remoteCatalogItems
      .filter((i) => i.itemKind === 'topup_package')
      .forEach((p) => {
        const gid = p.gameId?.trim() || 'pubg';
        if (!pkgByGame.has(gid)) pkgByGame.set(gid, new Map());
        pkgByGame.get(gid)!.set(p.id, p);
      });

    const mergeAllPackages = (gameId: string, defaultPkgs: typeof DEFAULT_GAMES[number]['packages']): DevPackageRow[] => {
      const remotePkgs = new Map(pkgByGame.get(gameId) ?? []);
      const pkgs: DevPackageRow[] = [];
      for (const def of defaultPkgs) {
        const ov = remotePkgs.get(def.id);
        if (ov) {
          pkgs.push({
            id: def.id,
            isDefault: true,
            hasRemoteOverride: true,
            active: ov.active,
            gameId,
            label: ov.titleAr || def.label,
            amountText: ov.amountText ?? def.amountText,
            bonusText: ov.badgeAr ?? def.bonusText,
            priceEgp: ov.priceEgp > 0 ? ov.priceEgp : def.priceEgp,
            popular: ov.featuredDeal,
            imageData: ov.imageData ?? null
          });
          remotePkgs.delete(def.id);
        } else {
          pkgs.push({
            id: def.id,
            isDefault: true,
            hasRemoteOverride: false,
            active: true,
            gameId,
            label: def.label,
            amountText: def.amountText,
            bonusText: def.bonusText,
            priceEgp: def.priceEgp,
            popular: Boolean(def.popular),
            imageData: null
          });
        }
      }
      remotePkgs.forEach((r) => {
        pkgs.push({
          id: r.id,
          isDefault: false,
          hasRemoteOverride: true,
          active: r.active,
          gameId,
          label: r.titleAr,
          amountText: r.amountText ?? r.titleAr,
          bonusText: r.badgeAr,
          priceEgp: r.priceEgp,
          popular: r.featuredDeal,
          imageData: r.imageData ?? null
        });
      });
      return pkgs.sort((a, b) => a.priceEgp - b.priceEgp);
    };

    const out: DevGameRow[] = [];
    for (const def of DEFAULT_GAMES) {
      const ov = gameRemoteMap.get(def.id);
      const isCred = isCredentialTopUpGame(def.id);
      if (ov) {
        out.push({
          id: def.id,
          isDefault: true,
          hasRemoteOverride: true,
          active: ov.active,
          nameAr: ov.titleAr || def.nameAr,
          nameEn: ov.nameEn ?? def.nameEn,
          currencyNameAr: ov.currencyNameAr ?? def.currencyNameAr,
          deliveryTimeAr: ov.deliveryTimeAr ?? def.deliveryTimeAr,
          requiresServerZone: isCred ? true : ov.requiresServerZone,
          idPlaceholderAr: ov.idPlaceholderAr ?? def.idPlaceholderAr,
          zonePlaceholderAr: ov.zonePlaceholderAr ?? def.zonePlaceholderAr,
          accentColor: def.accentColor,
          imageData: ov.imageData ?? def.imageData,
          imageUrl: def.imageUrl,
          packages: mergeAllPackages(def.id, def.packages)
        });
        gameRemoteMap.delete(def.id);
      } else {
        out.push({
          id: def.id,
          isDefault: true,
          hasRemoteOverride: false,
          active: true,
          nameAr: def.nameAr,
          nameEn: def.nameEn,
          currencyNameAr: def.currencyNameAr,
          deliveryTimeAr: def.deliveryTimeAr,
          requiresServerZone: def.requiresServerZone,
          idPlaceholderAr: def.idPlaceholderAr,
          zonePlaceholderAr: def.zonePlaceholderAr,
          accentColor: def.accentColor,
          imageData: def.imageData,
          imageUrl: def.imageUrl,
          packages: mergeAllPackages(def.id, def.packages)
        });
      }
    }

    gameRemoteMap.forEach((r) => {
      out.push({
        id: r.id,
        isDefault: false,
        hasRemoteOverride: true,
        active: r.active,
        nameAr: r.titleAr,
        nameEn: r.nameEn ?? r.titleAr,
        currencyNameAr: r.currencyNameAr ?? 'شحن مباشر',
        deliveryTimeAr: r.deliveryTimeAr ?? 'شحن فوري عبر ID',
        requiresServerZone: r.requiresServerZone,
        idPlaceholderAr: r.idPlaceholderAr ?? 'أدخل معرّف اللاعب (Player ID)',
        zonePlaceholderAr: r.zonePlaceholderAr ?? 'معرف السيرفر (Zone ID)',
        accentColor: '#22D3EE',
        imageData: r.imageData,
        packages: mergeAllPackages(r.id, [])
      });
    });

    return out;
  }, [remoteCatalogItems]);

  const totalPackagesCount = useMemo(
    () => allDevGames.reduce((acc, g) => acc + g.packages.length, 0),
    [allDevGames]
  );

  const accessoryCategoryChoices = useMemo(
    () => allAccessoryCategoryEntries(storeSettings),
    [storeSettings]
  );

  const filteredAccessories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDevAccessories.filter((p) => {
      if (accCategoryFilter !== StoreCategory.ALL && p.categoryKey !== accCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.titleAr.toLowerCase().includes(q) ||
        p.subtitleAr.toLowerCase().includes(q) ||
        p.descriptionAr.toLowerCase().includes(q)
      );
    });
  }, [allDevAccessories, accCategoryFilter, search]);

  const filteredGamesForPackages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDevGames
      .filter((g) => pkgGameFilter === 'all' || g.id === pkgGameFilter)
      .map((g) => ({
        ...g,
        packages: !q
          ? g.packages
          : g.packages.filter(
              (pkg) =>
                pkg.label.toLowerCase().includes(q) ||
                pkg.amountText.toLowerCase().includes(q) ||
                g.nameAr.toLowerCase().includes(q)
            )
      }))
      .filter((g) => g.packages.length > 0);
  }, [allDevGames, pkgGameFilter, search]);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allDevGames;
    return allDevGames.filter(
      (g) =>
        g.nameAr.toLowerCase().includes(q) ||
        g.nameEn.toLowerCase().includes(q) ||
        g.currencyNameAr.toLowerCase().includes(q)
    );
  }, [allDevGames, search]);

  const productTitleById = useMemo(() => {
    const m = new Map<string, string>();
    allDevAccessories.forEach((a) => m.set(a.id, a.titleAr));
    return m;
  }, [allDevAccessories]);

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return productReviews;
    return productReviews.filter((r) => {
      const pTitle = (productTitleById.get(r.productId) ?? r.productId).toLowerCase();
      return (
        pTitle.includes(q) ||
        r.userName.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      );
    });
  }, [productReviews, productTitleById, search]);

  const gamesForModal = useMemo(
    () =>
      allDevGames.map((g) => ({
        id: g.id,
        nameAr: g.nameAr,
        nameEn: g.nameEn,
        currencyNameAr: g.currencyNameAr,
        deliveryTimeAr: g.deliveryTimeAr,
        requiresServerZone: g.requiresServerZone,
        idPlaceholderAr: g.idPlaceholderAr,
        zonePlaceholderAr: g.zonePlaceholderAr,
        accentColor: g.accentColor,
        imageData: g.imageData,
        imageUrl: g.imageUrl,
        packages: []
      })),
    [allDevGames]
  );

  const toggleAccessoryActive = (p: DevAccessoryRow) =>
    runCatalogInline(p.id, () =>
      onSaveCatalogItem(p.id, {
        id: p.id,
        itemKind: 'accessory',
        titleAr: p.titleAr,
        subtitleAr: p.subtitleAr || null,
        descriptionAr: p.descriptionAr || null,
        ...(p.specsText !== undefined ? { specsText: p.specsText } : {}),
        categoryKey: p.categoryKey,
        priceEgp: p.priceEgp,
        originalPriceEgp: p.originalPriceEgp ?? null,
        badgeAr: p.badgeAr ?? null,
        imageData: p.imageData ?? null,
        featuredDeal: p.featuredDeal,
        warrantyMonths: p.warrantyMonths,
        requiresServerZone: false,
        active: !p.active
      })
    );

  const togglePackageActive = (pkg: DevPackageRow) =>
    runCatalogInline(pkg.id, () =>
      onSaveCatalogItem(pkg.id, {
        id: pkg.id,
        itemKind: 'topup_package',
        titleAr: pkg.label,
        gameId: pkg.gameId,
        amountText: pkg.amountText || pkg.label,
        priceEgp: pkg.priceEgp,
        badgeAr: pkg.bonusText ?? null,
        imageData: pkg.imageData ?? null,
        featuredDeal: pkg.popular,
        warrantyMonths: 0,
        requiresServerZone: false,
        active: !pkg.active
      })
    );

  const toggleGameActive = (g: DevGameRow) =>
    runCatalogInline(g.id, () =>
      onSaveCatalogItem(g.id, {
        id: g.id,
        itemKind: 'game_title',
        titleAr: g.nameAr,
        nameEn: g.nameEn,
        currencyNameAr: g.currencyNameAr,
        deliveryTimeAr: g.deliveryTimeAr,
        idPlaceholderAr: g.idPlaceholderAr,
        zonePlaceholderAr: g.zonePlaceholderAr,
        requiresServerZone: isCredentialTopUpGame(g.id) ? true : g.requiresServerZone,
        imageData: g.imageData ?? null,
        priceEgp: 0,
        featuredDeal: false,
        warrantyMonths: 0,
        active: !g.active
      })
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'accessories', label: `الإكسسوارات (${allDevAccessories.length})` },
            { id: 'packages', label: `باقات الألعاب (${totalPackagesCount})` },
            { id: 'games', label: `الألعاب (${allDevGames.length})` },
            { id: 'reviews', label: `التقييمات والكومنتات (${productReviews.length})` }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'accessories' | 'packages' | 'games' | 'reviews')}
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

        {subTab !== 'reviews' && (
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
                  specsText: '',
                  categoryKey:
                    accCategoryFilter !== StoreCategory.ALL
                      ? accCategoryFilter
                      : StoreCategory.CHARGERS,
                  gameId:
                    pkgGameFilter !== 'all' ? pkgGameFilter : (allDevGames[0]?.id ?? 'pubg'),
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
        )}
      </div>

      {/* Search & Sub-Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              subTab === 'accessories'
                ? 'ابحث عن منتج إكسسوار...'
                : subTab === 'packages'
                  ? 'ابحث عن باقة أو لعبة...'
                  : subTab === 'reviews'
                    ? 'ابحث باسم المنتج أو العميل أو الكومنت...'
                    : 'ابحث عن لعبة...'
            }
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] pr-10 pl-3 py-2 text-xs"
          />
        </div>

        {subTab === 'accessories' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setAccCategoryFilter(StoreCategory.ALL)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                accCategoryFilter === StoreCategory.ALL
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
              }`}
            >
              كل الأقسام
            </button>
            {accessoryCategoryChoices.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAccCategoryFilter(key)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  accCategoryFilter === key
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {subTab === 'packages' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setPkgGameFilter('all')}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                pkgGameFilter === 'all'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
              }`}
            >
              كل الألعاب
            </button>
            {allDevGames.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setPkgGameFilter(g.id)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  pkgGameFilter === g.id
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
                }`}
              >
                {g.nameAr}
              </button>
            ))}
          </div>
        )}
      </div>

      {subTab === 'accessories' && (
        <div className="space-y-2">
          {filteredAccessories.map((p) => {
            const hasRemote = remoteMap.has(p.id);
            return (
              <div
                key={p.id}
                className={`rounded-2xl bg-[var(--bg-card)] border p-3.5 flex items-center justify-between gap-3 ${
                  p.active ? 'border-[var(--border-color)]' : 'border-rose-500/40 opacity-80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {p.imageData || p.imageUrl ? (
                    <StoreCatalogImage
                      imageData={p.imageData}
                      imageUrl={p.imageUrl}
                      categoryKey={p.categoryKey}
                      accentColor={p.accentColor}
                      alt={p.titleAr}
                      className="w-11 h-11 rounded-xl shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-cyan-500/15 text-[var(--primary)] flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-extrabold truncate">{p.titleAr}</p>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {p.active ? 'ظاهر' : 'مخفي'}
                      </span>
                      {p.featuredDeal && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                          مميز
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--primary)] font-bold">
                      {formatEgp(p.priceEgp)}
                      {` • ${labelForCategoryKey(storeSettings, p.categoryKey)}`}
                      {p.warrantyMonths > 0 ? ' • ضمان سنة' : ''}
                      {p.specs.length > 0 ? ` • ${p.specs.length} مواصفات` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    title={p.active ? 'إخفاء من المتجر' : 'إظهار في المتجر'}
                    onClick={() => void toggleAccessoryActive(p)}
                    className={`p-2 rounded-xl cursor-pointer ${
                      p.active
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-500/20 text-slate-300'
                    }`}
                  >
                    {p.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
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
                        specsText: p.specsText ?? '',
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
                        active: p.active
                      })
                    }
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {hasRemote && (
                    pendingDeleteId === p.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => {
                            setPendingDeleteId(null);
                            void runCatalogInline(p.id, () => onDeleteCatalogItem(p.id));
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        title={p.isDefault ? 'استعادة الافتراضي' : 'حذف نهائي'}
                        onClick={() => setPendingDeleteId(p.id)}
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-400 disabled:opacity-50 cursor-pointer"
                      >
                        {p.isDefault ? <RotateCcw className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'packages' && (
        <div className="space-y-4">
          {filteredGamesForPackages.map((g) => (
            <div key={g.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-amber-400">
                  {g.nameAr} ({g.packages.length})
                </h4>
                {!g.active && (
                  <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-bold">
                    اللعبة مخفية
                  </span>
                )}
              </div>
              {g.packages.map((pkg) => {
                const hasRemote = remoteMap.has(pkg.id);
                return (
                  <div
                    key={pkg.id}
                    className={`rounded-2xl bg-[var(--bg-card)] border p-3 flex items-center justify-between gap-3 ${
                      pkg.active ? 'border-[var(--border-color)]' : 'border-rose-500/40 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {pkg.imageData && (
                        <img
                          src={pkg.imageData}
                          alt={pkg.label}
                          className="w-9 h-9 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-xs font-extrabold">{pkg.label}</p>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              pkg.active
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {pkg.active ? 'ظاهر' : 'مخفي'}
                          </span>
                          {pkg.popular && (
                            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                              الأكثر طلباً
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {pkg.amountText} •{' '}
                          <strong className="text-amber-400">{formatEgp(pkg.priceEgp)}</strong>
                          {pkg.bonusText ? ` • ${pkg.bonusText}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        title={pkg.active ? 'إخفاء الباقة' : 'إظهار الباقة'}
                        onClick={() => void togglePackageActive(pkg)}
                        className={`p-2 rounded-xl cursor-pointer ${
                          pkg.active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-slate-500/20 text-slate-300'
                        }`}
                      >
                        {pkg.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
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
                            specsText: '',
                            categoryKey: StoreCategory.CHARGERS,
                            gameId: g.id,
                            amountText: pkg.amountText,
                            priceText: String(Math.round(pkg.priceEgp)),
                            originalPriceText: '',
                            badgeAr: pkg.bonusText ?? '',
                            imageData: pkg.imageData ?? '',
                            featuredDeal: pkg.popular,
                            warrantyMonths: 0,
                            active: pkg.active
                          })
                        }
                        className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {hasRemote && (
                        pendingDeleteId === pkg.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => {
                                setPendingDeleteId(null);
                                void runCatalogInline(pkg.id, () => onDeleteCatalogItem(pkg.id));
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId !== null}
                            title={pkg.isDefault ? 'استعادة الافتراضي' : 'حذف نهائي'}
                            onClick={() => setPendingDeleteId(pkg.id)}
                            className="p-2 rounded-xl bg-rose-500/15 text-rose-400 disabled:opacity-50 cursor-pointer"
                          >
                            {pkg.isDefault ? (
                              <RotateCcw className="w-4 h-4" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        )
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
          {filteredGames.map((g) => {
            const hasRemote = remoteMap.has(g.id);
            return (
              <div
                key={g.id}
                className={`rounded-2xl bg-[var(--bg-card)] border p-3.5 flex items-center justify-between gap-3 ${
                  g.active ? 'border-[var(--border-color)]' : 'border-rose-500/40 opacity-80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {g.imageData || g.imageUrl ? (
                    <StoreCatalogImage
                      imageData={g.imageData}
                      imageUrl={g.imageUrl}
                      categoryKey={StoreCategory.GAME_TOPUP}
                      accentColor={g.accentColor}
                      alt={g.nameAr}
                      className="w-11 h-11 rounded-xl shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                      <Gamepad2 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-extrabold truncate">{g.nameAr}</p>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          g.active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {g.active ? 'ظاهرة' : 'مخفية'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {g.currencyNameAr} • {g.packages.length} باقات
                      {g.requiresServerZone ? ' • تتطلب حقل ثاني' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    title={g.active ? 'إخفاء اللعبة' : 'إظهار اللعبة'}
                    onClick={() => void toggleGameActive(g)}
                    className={`p-2 rounded-xl cursor-pointer ${
                      g.active
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-500/20 text-slate-300'
                    }`}
                  >
                    {g.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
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
                        active: g.active
                      })
                    }
                    className="p-2 rounded-xl bg-[var(--bg-surface)] text-[var(--primary)] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {hasRemote && (
                    pendingDeleteId === g.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => {
                            setPendingDeleteId(null);
                            void runCatalogInline(g.id, () => onDeleteCatalogItem(g.id));
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        title={g.isDefault ? 'استعادة الافتراضي' : 'حذف نهائي'}
                        onClick={() => setPendingDeleteId(g.id)}
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-400 disabled:opacity-50 cursor-pointer"
                      >
                        {g.isDefault ? <RotateCcw className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'reviews' && (
        <div className="space-y-2.5">
          {filteredReviews.length === 0 ? (
            <div className="rounded-2xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
              لا توجد تقييمات أو تعليقات مطابقة للبحث حالياً.
            </div>
          ) : (
            filteredReviews.map((rev) => {
              const pTitle = productTitleById.get(rev.productId) ?? rev.productId;
              const revDate = toTimestampDate(rev.updatedAt ?? rev.createdAt);
              const hasComment = rev.comment.trim().length > 0;
              return (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-black text-[var(--primary)] truncate">{pTitle}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="font-bold text-[var(--text-main)]">{rev.userName}</span>
                        {revDate && (
                          <span>
                            •{' '}
                            {revDate.toLocaleDateString('ar-EG', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0" dir="ltr">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-[var(--text-muted)] opacity-35'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {hasComment ? (
                    <p className="text-xs leading-relaxed rounded-xl bg-[var(--bg-surface)] px-3 py-2">
                      {rev.comment}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      تقييم بالنجوم فقط (بدون كومنت)
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {hasComment && (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          void runCatalogInline(rev.id, () => onRemoveReviewComment(rev.id))
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold hover:bg-amber-500/25 disabled:opacity-50 cursor-pointer"
                      >
                        <Eraser className="w-3.5 h-3.5" />
                        مسح الكومنت فقط
                      </button>
                    )}

                    {pendingDeleteId === rev.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => {
                            setPendingDeleteId(null);
                            void runCatalogInline(rev.id, () => onDeleteReview(rev.id));
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                        >
                          تأكيد حذف التقييم
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] text-xs font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => setPendingDeleteId(rev.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        حذف التقييم بالكامل
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <CatalogItemEditorModal
        key={itemDraft?.id ?? (itemDraft ? `new-${itemDraft.itemKind}` : 'closed-item')}
        draft={itemDraft}
        games={gamesForModal}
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
