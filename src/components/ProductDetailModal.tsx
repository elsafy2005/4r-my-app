import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eraser,
  Heart,
  MessageSquare,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
  X
} from 'lucide-react';
import { formatEgp } from '../config/storeConfig';
import {
  ProductItem,
  productHasOneYearWarranty,
  ProductReview,
  toTimestampDate
} from '../types/store';
import { StoreCatalogImage } from './StoreUiComponents';

interface Props {
  product: ProductItem | null;
  isFavorite: boolean;
  reviews: ProductReview[];
  currentUserId?: string | null;
  isAdminUser?: boolean;
  isSignedIn?: boolean;
  onClose: () => void;
  onToggleFavorite: () => void;
  onAddToCart: (quantity: number) => Promise<void>;
  onRequestWarranty?: () => void;
  onSubmitReview?: (params: {
    productId: string;
    rating: number;
    comment: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onRemoveReviewComment?: (reviewId: string) => Promise<void>;
  onDeleteReview?: (reviewId: string) => Promise<void>;
  onPromptSignIn?: () => void;
}

export const ProductDetailModal: React.FC<Props> = ({
  product,
  isFavorite,
  reviews,
  currentUserId,
  isAdminUser = false,
  isSignedIn = false,
  onClose,
  onToggleFavorite,
  onAddToCart,
  onRequestWarranty,
  onSubmitReview,
  onRemoveReviewComment,
  onDeleteReview,
  onPromptSignIn
}) => {
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const myReview = useMemo(
    () => (currentUserId ? reviews.find((r) => r.userId === currentUserId) ?? null : null),
    [reviews, currentUserId]
  );

  const [ratingInput, setRatingInput] = useState<number>(5);
  const [commentInput, setCommentInput] = useState<string>('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  useEffect(() => {
    setQty(1);
    setReviewError(null);
  }, [product?.id]);

  useEffect(() => {
    if (myReview) {
      setRatingInput(myReview.rating);
      setCommentInput(myReview.comment ?? '');
    } else {
      setRatingInput(5);
      setCommentInput('');
    }
  }, [myReview, product?.id]);

  if (!product) return null;
  const hasWarranty = productHasOneYearWarranty(product);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onPromptSignIn?.();
      return;
    }
    if (!onSubmitReview) return;
    setReviewError(null);
    setReviewBusy(true);
    const res = await onSubmitReview({
      productId: product.id,
      rating: ratingInput,
      comment: commentInput
    });
    setReviewBusy(false);
    if (!res.ok) {
      setReviewError(res.error ?? 'تعذر إرسال التقييم');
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
          <span className="text-xs font-bold text-[var(--text-muted)]">تفاصيل المنتج</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFavorite}
              className="p-2 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] transition cursor-pointer"
              title="المفضلة"
            >
              <Heart
                className={`w-5 h-5 ${isFavorite ? 'fill-rose-500 text-rose-500' : 'text-[var(--text-muted)]'}`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <StoreCatalogImage
          imageData={product.imageData}
          imageUrl={product.imageUrl}
          categoryKey={product.categoryKey}
          accentColor={product.accentColor}
          alt={product.titleAr}
          className="w-full h-48 rounded-2xl"
          iconSizeClass="w-16 h-16"
        />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {product.badgeAr && (
              <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-bold">
                {product.badgeAr}
              </span>
            )}
            {hasWarranty && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                ضمان استبدال سنة
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 mr-auto">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              {product.rating.toFixed(1)}
              {reviews.length > 0 && (
                <span className="text-[11px] text-[var(--text-muted)]">({reviews.length})</span>
              )}
            </span>
          </div>

          <h2 className="text-xl font-extrabold leading-snug">{product.titleAr}</h2>
          <p className="text-sm text-[var(--primary)] font-semibold">{product.subtitleAr}</p>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">{product.descriptionAr}</p>
        </div>

        {product.specs.length > 0 && (
          <div className="rounded-2xl bg-[var(--bg-card)] p-4 space-y-2">
            <p className="text-xs font-bold text-[var(--text-muted)]">أبرز المواصفات</p>
            <div className="grid grid-cols-1 gap-1.5">
              {product.specs.map((spec, idx) => (
                <div key={`${idx}-${spec}`} className="flex items-center gap-2 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{spec}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {hasWarranty && onRequestWarranty && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestWarranty();
            }}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 py-2.5 px-4 text-xs font-bold hover:bg-emerald-500/20 transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            تقديم طلب استبدال ضمان سنة لهذا المنتج
          </button>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-color)]">
          <div>
            <div className="text-2xl font-extrabold text-[var(--primary)]">
              {formatEgp(product.priceEgp * qty)}
            </div>
            {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp && (
              <div className="text-xs text-[var(--text-muted)] line-through">
                {formatEgp(product.originalPriceEgp * qty)}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-card)] p-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-6 text-center font-extrabold text-sm">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(10, q + 1))}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          disabled={adding}
          onClick={async () => {
            setAdding(true);
            await onAddToCart(qty);
            setAdding(false);
            onClose();
          }}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-extrabold py-3.5 text-sm hover:opacity-90 transition disabled:opacity-60 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          {adding ? 'جاري الإضافة...' : 'أضف إلى السلة'}
        </button>

        {/* Customer Ratings & Comments */}
        <div className="pt-3 border-t border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[var(--primary)]" />
              <h3 className="text-sm font-extrabold">
                تقييمات وآراء العملاء ({reviews.length})
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-400">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          {/* Add / Update Review Form */}
          <form
            onSubmit={handleReviewSubmit}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-muted)]">
                {myReview ? 'تعديل تقييمك للمنتج:' : 'قيّم المنتج واكتب رأيك:'}
              </span>
              <div className="flex items-center gap-1" dir="ltr">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingInput(star)}
                    className="p-0.5 transition hover:scale-110 cursor-pointer"
                    title={`${star} نجوم`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= ratingInput
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-[var(--text-muted)] opacity-45'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value.slice(0, 500))}
              rows={2}
              placeholder="اكتب رأيك أو تجربتك مع المنتج في كومنت (اختياري)..."
              className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3 py-2 text-xs leading-relaxed focus:outline-none focus:border-[var(--primary)]"
            />

            {reviewError && <p className="text-[11px] font-bold text-rose-400">{reviewError}</p>}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[var(--text-muted)]">
                {commentInput.length}/500 حرف
              </span>
              <div className="flex items-center gap-2">
                {myReview && onDeleteReview && (
                  <button
                    type="button"
                    disabled={reviewBusy || moderatingId === myReview.id}
                    onClick={async () => {
                      setModeratingId(myReview.id);
                      await onDeleteReview(myReview.id);
                      setModeratingId(null);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-bold hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    حذف تقييمي
                  </button>
                )}
                <button
                  type="submit"
                  disabled={reviewBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {!isSignedIn
                    ? 'سجّل للتقييم'
                    : reviewBusy
                      ? 'جاري الحفظ...'
                      : myReview
                        ? 'تحديث التقييم'
                        : 'نشر التقييم'}
                </button>
              </div>
            </div>
          </form>

          {/* Reviews List */}
          {reviews.length === 0 ? (
            <p className="text-center text-xs text-[var(--text-muted)] py-2">
              لا توجد تعليقات بعد — كن أول من يقيّم هذا المنتج!
            </p>
          ) : (
            <div className="space-y-2">
              {reviews.map((rev) => {
                const revDate = toTimestampDate(rev.updatedAt ?? rev.createdAt);
                const hasComment = rev.comment.trim().length > 0;
                const isMine = Boolean(currentUserId && rev.userId === currentUserId);
                return (
                  <div
                    key={rev.id}
                    className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-extrabold truncate">{rev.userName}</span>
                        {isMine && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400 text-[10px] font-bold">
                            تقييمك
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5" dir="ltr">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[var(--text-muted)] opacity-35'
                              }`}
                            />
                          ))}
                        </div>
                        {revDate && (
                          <span className="text-[10px] text-[var(--text-muted)]">
                            {revDate.toLocaleDateString('ar-EG', {
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    {hasComment ? (
                      <p className="text-xs text-[var(--text-main)] leading-relaxed break-words">
                        {rev.comment}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[var(--text-muted)]">تقييم بالنجوم فقط</p>
                    )}

                    {isAdminUser && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--border-color)]/60">
                        {hasComment && onRemoveReviewComment && (
                          <button
                            type="button"
                            disabled={moderatingId === rev.id}
                            onClick={async () => {
                              setModeratingId(rev.id);
                              await onRemoveReviewComment(rev.id);
                              setModeratingId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-[11px] font-bold hover:bg-amber-500/25 disabled:opacity-50 cursor-pointer"
                          >
                            <Eraser className="w-3 h-3" />
                            مسح الكومنت
                          </button>
                        )}
                        {onDeleteReview && (
                          <button
                            type="button"
                            disabled={moderatingId === rev.id}
                            onClick={async () => {
                              setModeratingId(rev.id);
                              await onDeleteReview(rev.id);
                              setModeratingId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[11px] font-bold hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            حذف التقييم
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
