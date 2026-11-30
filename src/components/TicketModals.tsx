import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Headphones,
  Lock,
  MessageSquare,
  Send,
  Unlock,
  X
} from 'lucide-react';
import { formatEgp } from '../config/storeConfig';
import {
  isGeneralSupportTicket,
  OrderStatus,
  orderStatusFromKey,
  paymentMethodDisplayLabel,
  StoreOrder,
  SupportTicket,
  TicketMessage,
  TicketSenderRole,
  TicketStatus,
  ticketStatusFromKey
} from '../types/store';
import { OrderStatusChip, TicketStatusChip } from './StoreUiComponents';

const GENERAL_SUBJECT_PRESETS = [
  'استفسار عن منتج أو سعر',
  'مشكلة في شحن لعبة أو حساب',
  'متابعة طلب أو استبدال',
  'اقتراح أو شكوى'
];

const SUBJECT_PRESETS = [
  'تأكيد التحويل وتنفيذ الطلب',
  'استفسار عن موعد التسليم',
  'مشكلة في معرّف اللاعب أو الشحن',
  'طلب تعديل بيانات التوصيل'
];

const ADMIN_QUICK_REPLIES = [
  'تم تأكيد استلام التحويل وجاري تنفيذ طلبك الآن ✅',
  'تم شحن الطلب بنجاح! يرجى التحقق من حسابك داخل اللعبة 🎮',
  'برجاء إرسال رقم العملية أو التأكد من صحة البيانات المرسلة.'
];

export const CreateOrderTicketModal: React.FC<{
  order: StoreOrder | null;
  onClose: () => void;
  onSubmit: (order: StoreOrder, subject: string, message: string) => Promise<boolean>;
}> = ({ order, onClose, onSubmit }) => {
  const [subject, setSubject] = useState(SUBJECT_PRESETS[0]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold">فتح تذكرة دعم للطلب {order.orderNumber}</h3>
            <p className="text-xs text-[var(--text-muted)]">
              الإجمالي: {formatEgp(order.totalAmount)} • {paymentMethodDisplayLabel(order.paymentMethod)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-[var(--text-muted)]">موضوع التذكرة السريع:</p>
          <div className="flex flex-wrap gap-1.5">
            {SUBJECT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSubject(preset)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  subject === preset
                    ? 'bg-cyan-500/15 border-cyan-400 text-cyan-400'
                    : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="عنوان التذكرة"
          maxLength={120}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--primary)]"
        />

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="اكتب رسالتك للإدارة بالتفصيل..."
          rows={4}
          maxLength={1000}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--primary)]"
        />

        <button
          type="button"
          disabled={busy || subject.trim().length < 2 || message.trim().length < 2}
          onClick={async () => {
            setBusy(true);
            const ok = await onSubmit(order, subject, message);
            setBusy(false);
            if (ok) {
              setMessage('');
              onClose();
            }
          }}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {busy ? 'جاري الإرسال...' : 'إرسال التذكرة الآن'}
        </button>
      </div>
    </div>
  );
};

export const CreateGeneralSupportTicketModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSubmit: (subject: string, message: string) => Promise<boolean>;
}> = ({ open, onClose, onSubmit }) => {
  const [subject, setSubject] = useState(GENERAL_SUBJECT_PRESETS[0]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-[var(--primary)] flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold">خدمة العملاء — 4R</h3>
              <p className="text-xs text-[var(--text-muted)]">
                تواصل مباشرة مع فريق الدعم لأي استفسار أو مساعدة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-[var(--text-muted)]">اختر موضوع الرسالة:</p>
          <div className="flex flex-wrap gap-1.5">
            {GENERAL_SUBJECT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSubject(preset)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  subject === preset
                    ? 'bg-cyan-500/15 border-cyan-400 text-cyan-400'
                    : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-muted)]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="عنوان الرسالة"
          maxLength={120}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--primary)]"
        />

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="اكتب استفسارك أو مشكلتك بالتفصيل..."
          rows={4}
          maxLength={1000}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--primary)]"
        />

        <button
          type="button"
          disabled={busy || subject.trim().length < 2 || message.trim().length < 2}
          onClick={async () => {
            setBusy(true);
            const ok = await onSubmit(subject, message);
            setBusy(false);
            if (ok) {
              setMessage('');
              onClose();
            }
          }}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {busy ? 'جاري الإرسال...' : 'إرسال لخدمة العملاء'}
        </button>
      </div>
    </div>
  );
};

export const TicketChatModal: React.FC<{
  ticket: SupportTicket | null;
  linkedOrder?: StoreOrder | null;
  messages: TicketMessage[];
  isAdminMode: boolean;
  onClose: () => void;
  onSendMessage: (body: string) => Promise<boolean>;
  onToggleStatus: (ticket: SupportTicket, nextStatus: TicketStatus) => Promise<void>;
  onConfirmOrderPaymentAdmin?: (ticket: SupportTicket) => Promise<void>;
}> = ({
  ticket,
  linkedOrder,
  messages,
  isAdminMode,
  onClose,
  onSendMessage,
  onToggleStatus,
  onConfirmOrderPaymentAdmin
}) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft('');
  }, [ticket?.id]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!ticket) return null;

  const status = ticketStatusFromKey(ticket.status);
  const isClosed = status === TicketStatus.CLOSED;
  const isGeneralSupport = isGeneralSupportTicket(ticket);
  const linkedStatus = linkedOrder ? orderStatusFromKey(linkedOrder.status) : null;
  const canConfirmLinkedOrder =
    isAdminMode &&
    !isGeneralSupport &&
    Boolean(onConfirmOrderPaymentAdmin) &&
    (!linkedOrder ||
      (!linkedOrder.paymentVerified &&
        linkedStatus !== OrderStatus.COMPLETED &&
        linkedStatus !== OrderStatus.CANCELLED));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl h-[86vh] sm:h-[80vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-card)] space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <h3 className="font-extrabold text-sm truncate">
                  {ticket.orderNumber} — {ticket.subject}
                </h3>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {isGeneralSupport
                  ? `تذكرة خدمة عملاء • محادثة مباشرة مع إدارة 4R${
                      ticket.customerEmail ? ` • ${ticket.customerEmail}` : ''
                    }`
                  : `${formatEgp(ticket.orderTotal)} • ${paymentMethodDisplayLabel(ticket.paymentMethod)}${
                      ticket.customerEmail ? ` • ${ticket.customerEmail}` : ''
                    }`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isAdminMode && linkedOrder && (
            <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-2.5 text-[11px] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold truncate">{linkedOrder.itemsSummary}</span>
                <OrderStatusChip statusKey={linkedOrder.status} />
              </div>
              {linkedOrder.payerPhone && (
                <p className="text-[var(--text-muted)]">
                  رقم التحويل: <strong className="text-[var(--text-main)]">{linkedOrder.payerPhone}</strong>
                  {linkedOrder.transferredAmount ? ` (${formatEgp(linkedOrder.transferredAmount)})` : ''}
                </p>
              )}
              {linkedOrder.topUpDetails && (
                <div className="flex items-center justify-between gap-2 text-amber-400 font-bold">
                  <span className="truncate">بيانات الشحن: {linkedOrder.topUpDetails}</span>
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(linkedOrder.topUpDetails ?? '')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    نسخ
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <TicketStatusChip statusKey={ticket.status} />
            <div className="flex items-center gap-2">
              {canConfirmLinkedOrder && onConfirmOrderPaymentAdmin && (
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={async () => {
                    setConfirmBusy(true);
                    try {
                      await onConfirmOrderPaymentAdmin(ticket);
                    } finally {
                      setConfirmBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {confirmBusy ? 'جاري التأكيد...' : 'تأكيد دفع الطلب'}
                </button>
              )}
              <button
                type="button"
                disabled={statusBusy}
                onClick={async () => {
                  setStatusBusy(true);
                  try {
                    await onToggleStatus(
                      ticket,
                      isClosed ? TicketStatus.OPEN : TicketStatus.CLOSED
                    );
                  } finally {
                    setStatusBusy(false);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[var(--bg-elevated)] text-xs font-bold hover:opacity-80 disabled:opacity-50 cursor-pointer"
              >
                {isClosed ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                {statusBusy ? 'جاري التحديث...' : isClosed ? 'إعادة فتح التذكرة' : 'إغلاق التذكرة'}
              </button>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="text-center text-xs text-[var(--text-muted)] py-8">
              لا توجد رسائل بعد.
            </div>
          ) : (
            messages.map((msg) => {
              const isAdminMsg = msg.senderRole === TicketSenderRole.ADMIN;
              const isMine = isAdminMode ? isAdminMsg : !isAdminMsg;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm space-y-1 ${
                      isMine
                        ? 'bg-[var(--primary)] text-slate-950 font-semibold rounded-tr-sm'
                        : 'bg-[var(--bg-card)] border border-[var(--border-color)] rounded-tl-sm'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-bold ${
                        isMine ? 'text-slate-900/70' : 'text-[var(--primary)]'
                      }`}
                    >
                      {msg.senderName}
                    </div>
                    <p className="leading-relaxed whitespace-pre-line">{msg.body}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {/* Admin quick replies */}
        {isAdminMode && !isClosed && (
          <div className="px-4 py-2 border-t border-[var(--border-color)] flex gap-1.5 overflow-x-auto no-scrollbar">
            {ADMIN_QUICK_REPLIES.map((qr) => (
              <button
                key={qr}
                type="button"
                onClick={() => setDraft(qr)}
                className="shrink-0 px-2.5 py-1 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[11px] font-bold hover:bg-cyan-500/20 cursor-pointer"
              >
                {qr}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        {!isClosed ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!draft.trim() || sending) return;
              setSending(true);
              const ok = await onSendMessage(draft);
              setSending(false);
              if (ok) setDraft('');
            }}
            className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-card)] flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="اكتب ردك هنا..."
              maxLength={1000}
              className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--primary)]"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              className="p-2.5 rounded-xl bg-[var(--primary)] text-slate-950 font-bold disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        ) : (
          <div className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-card)] text-center text-xs font-bold text-[var(--text-muted)]">
            التذكرة مغلقة — يمكنك إعادة فتحها للمراسلة.
          </div>
        )}
      </div>
    </div>
  );
};

void OrderStatus;
