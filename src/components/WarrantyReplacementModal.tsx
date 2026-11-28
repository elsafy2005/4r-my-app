import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ShieldCheck, X } from 'lucide-react';
import { ProductItem, productHasOneYearWarranty, StoreOrder } from '../types/store';

interface Props {
  open: boolean;
  preselectedProduct?: ProductItem | null;
  accessories: ProductItem[];
  orders: StoreOrder[];
  onClose: () => void;
  onSubmit: (params: {
    orderId?: string | null;
    orderNumber: string;
    purchaseTimestampMillis?: number | null;
    productId: string;
    productTitle: string;
    customerPhone: string;
    issueDescription: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const ONE_YEAR_MILLIS = 365 * 24 * 60 * 60 * 1000;

export const CreateWarrantyReplacementModal: React.FC<Props> = ({
  open,
  preselectedProduct,
  accessories,
  orders,
  onClose,
  onSubmit
}) => {
  const warrantyProducts = useMemo(
    () => accessories.filter((a) => productHasOneYearWarranty(a)),
    [accessories]
  );

  const physicalOrders = useMemo(
    () => orders.filter((o) => o.hasPhysicalItems && o.status !== 'cancelled'),
    [orders]
  );

  const [selectedOrderId, setSelectedOrderId] = useState<string>(physicalOrders[0]?.id ?? 'manual');
  const [manualOrderNumber, setManualOrderNumber] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [noCutConfirmed, setNoCutConfirmed] = useState(false);
  const [noBreakConfirmed, setNoBreakConfirmed] = useState(false);
  const [hasOriginalBoxConfirmed, setHasOriginalBoxConfirmed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const validPreselected =
      preselectedProduct && productHasOneYearWarranty(preselectedProduct)
        ? preselectedProduct.id
        : '';
    setSelectedProductId(validPreselected || warrantyProducts[0]?.id || '');
    setSelectedOrderId((prev) =>
      prev !== 'manual' && physicalOrders.some((o) => o.id === prev)
        ? prev
        : physicalOrders[0]?.id ?? 'manual'
    );
  }, [open, preselectedProduct, warrantyProducts, physicalOrders]);

  if (!open) return null;

  const chosenOrder = physicalOrders.find((o) => o.id === selectedOrderId) || null;
  const chosenProduct = warrantyProducts.find((p) => p.id === selectedProductId) || null;

  const isExpired = Boolean(
    chosenOrder?.createdAt &&
      Date.now() - chosenOrder.createdAt.toMillis() > ONE_YEAR_MILLIS
  );

  const handleConfirm = async () => {
    setErrorMsg(null);
    if (!chosenProduct) {
      setErrorMsg('لا توجد منتجات مشمولة بالضمان للاختيار منها حالياً');
      return;
    }
    if (!noCutConfirmed || !noBreakConfirmed || !hasOriginalBoxConfirmed) {
      setErrorMsg('يجب الموافقة على شروط الضمان الثلاثة (بدون قطع، بدون كسر، مع وجود العلبة).');
      return;
    }
    if (isExpired) {
      setErrorMsg('انتهت مدة ضمان الاستبدال (سنة واحدة من تاريخ الشراء).');
      return;
    }
    const orderNum = chosenOrder?.orderNumber || manualOrderNumber.trim();
    if (orderNum.length < 3) {
      setErrorMsg('أدخل رقم الطلب المرتبط بالمنتج');
      return;
    }

    setBusy(true);
    const res = await onSubmit({
      orderId: chosenOrder?.id ?? null,
      orderNumber: orderNum,
      purchaseTimestampMillis: chosenOrder?.createdAt ? chosenOrder.createdAt.toMillis() : null,
      productId: chosenProduct.id,
      productTitle: chosenProduct.titleAr,
      customerPhone,
      issueDescription
    });
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'تعذر إرسال الطلب');
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold">طلب استبدال ضمان سنة</h3>
              <p className="text-xs text-[var(--text-muted)]">الضمان خاص بمنتجات قسم الضمان لمدة 12 شهراً</p>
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

        {/* Select Product (strictly warranty-section products only) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--text-muted)]">
            المنتج من قسم الضمان فقط:
          </label>
          {warrantyProducts.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-3 text-xs text-[var(--text-muted)]">
              لا توجد منتجات مضافة في قسم الضمان حالياً.
            </div>
          ) : (
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2.5 text-sm"
            >
              {warrantyProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.titleAr}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Select Order */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--text-muted)]">الطلب المرتبط:</label>
          <select
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-2.5 text-sm"
          >
            {physicalOrders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.orderNumber} — {o.itemsSummary.slice(0, 45)}
              </option>
            ))}
            <option value="manual">إدخال رقم طلب يدوياً</option>
          </select>
        </div>

        {selectedOrderId === 'manual' && (
          <input
            type="text"
            value={manualOrderNumber}
            onChange={(e) => setManualOrderNumber(e.target.value)}
            placeholder="رقم الطلب (مثال: 4R-123456)"
            className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
          />
        )}

        <input
          type="tel"
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          placeholder="رقم موبايل للتواصل (01xxxxxxxxx)"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        <textarea
          value={issueDescription}
          onChange={(e) => setIssueDescription(e.target.value)}
          placeholder="اشرح العيب أو المشكلة بالتفصيل..."
          rows={3}
          maxLength={500}
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
        />

        {/* 3 Mandatory Conditions */}
        <div className="rounded-2xl bg-[var(--bg-card)] p-4 space-y-2.5 border border-emerald-500/20">
          <p className="text-xs font-extrabold text-emerald-400">إقرار شروط الاستبدال الإلزامية:</p>

          <label className="flex items-center gap-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={noCutConfirmed}
              onChange={(e) => setNoCutConfirmed(e.target.checked)}
              className="w-4 h-4 accent-emerald-500"
            />
            <span>أؤكد أن المنتج خالٍ تماماً من أي قطع أو تلف في الأسلاك</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={noBreakConfirmed}
              onChange={(e) => setNoBreakConfirmed(e.target.checked)}
              className="w-4 h-4 accent-emerald-500"
            />
            <span>أؤكد أن المنتج خالٍ تماماً من أي كسر أو سوء استخدام خارجي</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={hasOriginalBoxConfirmed}
              onChange={(e) => setHasOriginalBoxConfirmed(e.target.checked)}
              className="w-4 h-4 accent-emerald-500"
            />
            <span>أؤكد احتفاظي بالعلبة الأصلية للمنتج كاملة</span>
          </label>
        </div>

        {(errorMsg || isExpired) && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 text-rose-400 px-3 py-2.5 text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{isExpired ? 'انتهت مدة ضمان الاستبدال (سنة واحدة).' : errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          disabled={busy || isExpired || warrantyProducts.length === 0}
          onClick={() => void handleConfirm()}
          className="w-full rounded-2xl bg-emerald-500 text-slate-950 font-extrabold py-3.5 text-sm hover:bg-emerald-400 transition disabled:opacity-50 cursor-pointer"
        >
          {busy ? 'جاري الإرسال...' : 'إرسال طلب الاستبدال'}
        </button>
      </div>
    </div>
  );
};
