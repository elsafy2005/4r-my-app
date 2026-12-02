import React, { useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  X
} from 'lucide-react';
import { formatEgp } from '../config/storeConfig';
import { ProductItem, productHasOneYearWarranty } from '../types/store';
import { StoreCatalogImage } from './StoreUiComponents';

interface Props {
  product: ProductItem | null;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: () => void;
  onAddToCart: (quantity: number) => Promise<void>;
  onRequestWarranty?: () => void;
}

export const ProductDetailModal: React.FC<Props> = ({
  product,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToCart,
  onRequestWarranty
}) => {
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  if (!product) return null;
  const hasWarranty = productHasOneYearWarranty(product);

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
      </div>
    </div>
  );
};
