import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  Gamepad2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Store,
  Tag,
  Trash2,
  Truck,
  Verified,
  Wallet,
  X
} from 'lucide-react';
import { formatEgp } from '../config/storeConfig';
import { useStore } from '../context/StoreContext';
import {
  CartItemType,
  PAYMENT_METHOD_META,
  PaymentMethod,
  STORE_PICKUP_BRANCHES,
  StoreBranchId,
  targetNumberForMethod
} from '../types/store';

export const CartCheckoutScreen: React.FC = () => {
  const {
    isSignedIn,
    currentUser,
    userProfile,
    storeSettings,
    cartItems,
    cartSubtotal,
    appliedPromoCode,
    appliedPromoRule,
    promoDiscount,
    shippingFee,
    cartTotal,
    cartHasPhysicalItems,
    cartHasTopUpItems,
    availablePromoRules,
    setActiveTab,
    updateCartQty,
    removeCartItem,
    applyPromoCode,
    clearPromoCode,
    promptGuestSignIn,
    submitOrder,
    showMessage
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  if (cartItems.length === 0) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center text-center space-y-4 p-6">
        <div className="w-20 h-20 rounded-3xl bg-cyan-500/15 text-[var(--primary)] flex items-center justify-center">
          <ShoppingCart className="w-10 h-10" />
        </div>
        <h2 className="text-xl font-black">سلة المشتريات فارغة</h2>
        <p className="text-sm text-[var(--text-muted)] max-w-sm">
          أضف إكسسوارات الموبايل أو باقات شحن الألعاب المفضلة لديك وستظهر هنا فوراً.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold px-5 py-3 text-sm cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            تصفح المتجر
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('topup')}
            className="inline-flex items-center gap-2 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-400 font-extrabold px-5 py-3 text-sm cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" />
            شحن الألعاب
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-[var(--primary)] flex items-center justify-center">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black">سلة المشتريات</h1>
            <p className="text-xs text-[var(--text-muted)]">
              {cartItems.length} منتجات • الإجمالي {formatEgp(cartTotal)}
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Items List */}
        <div className="lg:col-span-2 space-y-3">
          {cartItems.map((item) => {
            const isTopUp = item.itemType === CartItemType.TOPUP;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                      isTopUp ? 'bg-amber-500/15 text-amber-400' : 'bg-cyan-500/15 text-cyan-400'
                    }`}
                  >
                    {isTopUp ? <Gamepad2 className="w-6 h-6" /> : <ShoppingBag className="w-6 h-6" />}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        isTopUp ? 'bg-amber-500/15 text-amber-400' : 'bg-cyan-500/15 text-cyan-400'
                      }`}
                    >
                      {isTopUp ? 'شحن لعبة فوري' : 'إكسسوار موبايل'}
                    </span>
                    <h3 className="text-sm font-extrabold leading-snug">{item.title}</h3>
                    {item.playerId && (
                      <p className="text-xs text-amber-400 font-bold">
                        {item.productId.startsWith('rbx_') || item.title.includes('روبلوكس') ? (
                          <>
                            اسم المستخدم: {item.playerId}
                            {item.serverZone
                              ? ` • كلمة المرور: ${'•'.repeat(Math.min(8, item.serverZone.length))}`
                              : ''}
                          </>
                        ) : (
                          <>
                            Player ID: {item.playerId}
                            {item.serverZone ? ` • Zone: ${item.serverZone}` : ''}
                          </>
                        )}
                      </p>
                    )}
                    <p className="text-xs text-[var(--text-muted)]">
                      سعر الوحدة: {formatEgp(item.unitPrice)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="text-base font-black text-[var(--primary)]">
                    {formatEgp(item.unitPrice * item.quantity)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-0.5">
                      <button
                        type="button"
                        onClick={() => void updateCartQty(item, -1)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-card)] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => void updateCartQty(item, 1)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-card)] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeCartItem(item)}
                      className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      title="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Promo & Summary */}
        <div className="space-y-4">
          {/* Promo Codes */}
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold">
              <Tag className="w-4 h-4 text-amber-400" />
              <span>أكواد الخصم المتاحة</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {availablePromoRules.map((rule) => {
                const active = appliedPromoCode === rule.code;
                return (
                  <button
                    key={rule.code}
                    type="button"
                    onClick={() => applyPromoCode(rule.code)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-transparent'
                        : 'bg-[var(--bg-surface)] border-[var(--border-color)] text-amber-400 hover:border-amber-400/50'
                    }`}
                  >
                    {rule.code}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="أدخل كود الخصم..."
                className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs font-bold uppercase focus:outline-none focus:border-[var(--primary)]"
              />
              <button
                type="button"
                onClick={() => {
                  applyPromoCode(promoInput);
                  setPromoInput('');
                }}
                className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                تطبيق
              </button>
            </div>

            {appliedPromoRule && (
              <div className="flex items-center justify-between rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-400">
                <span className="font-bold">
                  {appliedPromoRule.code}: {appliedPromoRule.descriptionAr}
                </span>
                <button
                  type="button"
                  onClick={clearPromoCode}
                  className="p-0.5 hover:bg-emerald-500/20 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3">
            <h3 className="text-sm font-extrabold">ملخص الطلب</h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[var(--text-muted)]">
                <span>المجموع الفرعي</span>
                <span className="font-bold text-[var(--text-main)]">{formatEgp(cartSubtotal)}</span>
              </div>
              {promoDiscount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>الخصم ({appliedPromoCode})</span>
                  <span className="font-bold">-{formatEgp(promoDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                  رسوم الشحن
                </span>
                <span className="font-bold text-emerald-400">
                  {shippingFee === 0 ? 'مجاني' : formatEgp(shippingFee)}
                </span>
              </div>
              {cartHasPhysicalItems &&
                shippingFee > 0 &&
                cartSubtotal < storeSettings.freeShippingThresholdEgp && (
                  <p className="text-[11px] text-cyan-400">
                    أضف منتجات بقيمة{' '}
                    {formatEgp(storeSettings.freeShippingThresholdEgp - cartSubtotal)} للشحن المجاني!
                  </p>
                )}
            </div>

            <div className="pt-3 border-t border-[var(--border-color)] flex items-center justify-between">
              <span className="text-sm font-extrabold">الإجمالي النهائي</span>
              <span className="text-xl font-black text-[var(--primary)]">{formatEgp(cartTotal)}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isSignedIn) {
                  promptGuestSignIn('سجّل دخولك بحساب Google لإتمام الطلب وتأكيد وسيلة الدفع.');
                  return;
                }
                setCheckoutOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3.5 text-sm hover:opacity-90 transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              إتمام الطلب الآن
            </button>
          </div>
        </div>
      </div>

      <CheckoutModal
        open={checkoutOpen}
        cartSubtotal={cartSubtotal}
        promoDiscount={promoDiscount}
        shippingFee={shippingFee}
        cartTotal={cartTotal}
        hasPhysicalItems={cartHasPhysicalItems}
        hasTopUpItems={cartHasTopUpItems}
        defaultRecipientName={userProfile?.name || currentUser?.displayName || ''}
        defaultPhone={userProfile?.phone || ''}
        storeSettings={storeSettings}
        onClose={() => setCheckoutOpen(false)}
        onCopy={(txt) => {
          void navigator.clipboard?.writeText(txt);
          showMessage(`تم نسخ الرقم: ${txt}`);
        }}
        onSubmit={async (payload) => {
          const res = await submitOrder(payload);
          if (res.ok) {
            setCheckoutOpen(false);
            setActiveTab('orders');
          }
          return res;
        }}
      />
    </div>
  );
};

interface CheckoutModalProps {
  open: boolean;
  cartSubtotal: number;
  promoDiscount: number;
  shippingFee: number;
  cartTotal: number;
  hasPhysicalItems: boolean;
  hasTopUpItems: boolean;
  defaultRecipientName: string;
  defaultPhone: string;
  storeSettings: ReturnType<typeof useStore>['storeSettings'];
  onClose: () => void;
  onCopy: (text: string) => void;
  onSubmit: (payload: {
    paymentMethod: PaymentMethod;
    pickupBranchId?: StoreBranchId | null;
    payerPhone: string;
    transferredAmountRaw: string;
    recipientName: string;
    phone: string;
    address: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  cartSubtotal,
  promoDiscount,
  shippingFee,
  cartTotal,
  hasPhysicalItems,
  hasTopUpItems,
  defaultRecipientName,
  defaultPhone,
  storeSettings,
  onClose,
  onCopy,
  onSubmit
}) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.VODAFONE_CASH);
  const [pickupBranchId, setPickupBranchId] = useState<StoreBranchId | null>(null);
  const [payerPhone, setPayerPhone] = useState('');
  const [transferredAmountRaw, setTransferredAmountRaw] = useState(String(Math.round(cartTotal)));
  const [recipientName, setRecipientName] = useState(defaultRecipientName);
  const [phone, setPhone] = useState(defaultPhone);
  const [address, setAddress] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isBranchPickup = paymentMethod === PaymentMethod.BRANCH_PICKUP;
  const effectiveShippingFee = isBranchPickup ? 0 : shippingFee;
  const effectiveTotal = Math.max(0, cartSubtotal - promoDiscount + effectiveShippingFee);

  useEffect(() => {
    if (open) {
      setTransferredAmountRaw(String(Math.round(effectiveTotal)));
      setRecipientName((prev) => prev || defaultRecipientName);
      setPhone((prev) => prev || defaultPhone);
      setErrorMsg(null);
      if (hasTopUpItems && paymentMethod === PaymentMethod.CASH) {
        setPaymentMethod(PaymentMethod.VODAFONE_CASH);
      }
    }
  }, [open, effectiveTotal, hasTopUpItems, paymentMethod, defaultRecipientName, defaultPhone]);

  if (!open) return null;

  const targetNum = targetNumberForMethod(storeSettings, paymentMethod);
  const isTransfer =
    paymentMethod === PaymentMethod.VODAFONE_CASH || paymentMethod === PaymentMethod.INSTAPAY;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black">تأكيد الدفع وإرسال الطلب</h2>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <p className="text-xs text-[var(--primary)] font-bold">
                المطلوب سداده: {formatEgp(effectiveTotal)}
              </p>
              {isBranchPickup && shippingFee > 0 && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-extrabold">
                  بدون مصاريف شحن (وفّرت {formatEgp(shippingFee)})
                </span>
              )}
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

        {/* Payment methods */}
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-[var(--text-muted)]">اختر وسيلة الدفع:</p>
          <div className="space-y-2">
            {(
              [
                PaymentMethod.VODAFONE_CASH,
                PaymentMethod.INSTAPAY,
                PaymentMethod.CASH,
                PaymentMethod.BRANCH_PICKUP
              ] as PaymentMethod[]
            ).map((method) => {
              const meta = PAYMENT_METHOD_META[method];
              const disabled = method === PaymentMethod.CASH && hasTopUpItems;
              const selected = paymentMethod === method;
              const num = targetNumberForMethod(storeSettings, method);
              const Icon =
                method === PaymentMethod.VODAFONE_CASH
                  ? Smartphone
                  : method === PaymentMethod.INSTAPAY
                    ? Wallet
                    : method === PaymentMethod.BRANCH_PICKUP
                      ? Store
                      : Banknote;

              return (
                <button
                  key={method}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setPaymentMethod(method);
                    setErrorMsg(null);
                  }}
                  className={`w-full rounded-2xl p-3.5 border text-right flex items-center justify-between gap-3 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    selected
                      ? 'bg-cyan-500/12 border-[var(--primary)]'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        selected ? 'bg-[var(--primary)] text-slate-950' : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold">{meta.labelAr}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {disabled
                          ? 'غير متاح لطلبات شحن الألعاب'
                          : num
                            ? `حوّل المبلغ إلى ${num}`
                            : meta.subtitleAr}
                      </p>
                    </div>
                  </div>
                  {selected && (
                    <span className="w-6 h-6 rounded-full bg-[var(--primary)] text-slate-950 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Branch Pickup Selector */}
        {isBranchPickup && (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-emerald-500/35 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-emerald-400">اختر فرع الاستلام:</p>
              <span className="text-[11px] font-bold text-[var(--text-muted)]">
                الشحن: مجاني (0 ج.م)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STORE_PICKUP_BRANCHES.map((branch) => {
                const chosen = pickupBranchId === branch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => {
                      setPickupBranchId(branch.id);
                      setErrorMsg(null);
                    }}
                    className={`rounded-xl p-3 border text-right flex items-center justify-between gap-2 transition cursor-pointer ${
                      chosen
                        ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                        : 'bg-[var(--bg-surface)] border-[var(--border-color)] text-[var(--text-main)] hover:border-emerald-400/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin
                        className={`w-4 h-4 shrink-0 ${
                          chosen ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                        }`}
                      />
                      <span className="text-xs font-extrabold leading-snug">{branch.labelAr}</span>
                    </div>
                    {chosen && (
                      <span className="w-5 h-5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              يتم تجهيز الطلب واستلامه والدفع مباشرة داخل الفرع المختار.
            </p>
          </div>
        )}

        {/* Transfer Instructions */}
        {isTransfer && targetNum && (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-cyan-500/30 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">رقم / حساب التحويل الرسمي:</p>
                <p className="text-base font-black text-[var(--primary)] tracking-wide" dir="ltr">
                  {targetNum}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCopy(targetNum)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 text-[var(--primary)] text-xs font-bold hover:bg-cyan-500/25 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                نسخ
              </button>
            </div>

            <input
              type={paymentMethod === PaymentMethod.VODAFONE_CASH ? 'tel' : 'text'}
              value={payerPhone}
              onChange={(e) => {
                setPayerPhone(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={
                paymentMethod === PaymentMethod.VODAFONE_CASH
                  ? 'رقم فودافون كاش المحوّل منه (010xxxxxxxx)'
                  : 'رقمك أو حساب إنستاباي (name@instapay)'
              }
              className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />

            <input
              type="number"
              value={transferredAmountRaw}
              onChange={(e) => {
                setTransferredAmountRaw(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="المبلغ المحوّل (ج.م)"
              className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />

            <p className="text-[11px] text-[var(--text-muted)]">
              تنبيه: الطلب يصل للإدارة للمراجعة ولن يتم التسليم إلا بعد تأكيد استلام التحويل.
            </p>
          </div>
        )}

        {/* Delivery / Contact Inputs */}
        {(hasPhysicalItems || isBranchPickup) && (
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold text-[var(--text-muted)]">
              {isBranchPickup ? 'بيانات التواصل للاستلام من الفرع:' : 'بيانات التوصيل:'}
            </p>
            <input
              type="text"
              value={recipientName}
              onChange={(e) => {
                setRecipientName(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="اسم المستلم"
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="رقم موبايل للتواصل (01xxxxxxxxx)"
              className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
            />
            {hasPhysicalItems && !isBranchPickup && (
              <textarea
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="العنوان بالتفصيل (المحافظة، المنطقة، الشارع)"
                rows={2}
                className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm"
              />
            )}
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 text-rose-400 px-3 py-2.5 text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-[var(--border-color)] py-3 text-sm font-bold hover:bg-[var(--bg-card)] cursor-pointer"
          >
            رجوع
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              const res = await onSubmit({
                paymentMethod,
                pickupBranchId: isBranchPickup ? pickupBranchId : null,
                payerPhone,
                transferredAmountRaw,
                recipientName,
                phone,
                address
              });
              setSubmitting(false);
              if (!res.ok) setErrorMsg(res.error ?? 'تعذر إرسال الطلب');
            }}
            className="flex-[2] flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3 text-sm hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Verified className="w-4 h-4" />
            {submitting ? 'جاري الإرسال...' : 'إرسال الطلب الآن'}
          </button>
        </div>
      </div>
    </div>
  );
};
