import React, { useState } from 'react';
import { Check, Copy, Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useStore } from '../context/StoreContext';
import { STORE_ASSET_IMAGES } from '../data/storeCatalog';
import { normalizeAndroidAppUrl } from '../types/store';

interface Props {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({ compact = false }) => {
  const { storeSettings } = useStore();
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const hasAndroidApk = Boolean(normalizeAndroidAppUrl(storeSettings.androidAppUrl));

  if (isInstalled || (isAndroid && hasAndroidApk)) return null;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // ignore clipboard restriction
    }
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-700 dark:text-cyan-300 font-bold transition hover:bg-cyan-500/25 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
        }`}
        title="تثبيت تطبيق 4R على جهازك"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>تثبيت التطبيق</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-700 dark:text-amber-300 font-bold transition hover:bg-amber-500/25 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
        }`}
        title="إضافة متجر 4R للشاشة الرئيسية على الآيفون والهاتف"
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>{isIOS ? 'تثبيت على iPhone' : 'إضافة للشاشة الرئيسية'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={STORE_ASSET_IMAGES.appLogo}
                  alt="4R"
                  className="w-12 h-12 rounded-2xl object-cover border border-[var(--border-color)]"
                />
                <div>
                  <h3 className="text-lg font-extrabold">تثبيت متجر 4R على الآيفون</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    وصول سريع من الشاشة الرئيسية مع حفظ تسجيل دخولك
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 rounded-xl hover:bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 rounded-2xl bg-[var(--bg-card)] p-4 text-sm">
              <p className="text-xs font-extrabold text-amber-400">خطوات التثبيت على iPhone / iPad:</p>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <p className="leading-relaxed">
                  افتح رابط المتجر في متصفح <strong>Safari</strong> ثم اضغط على أيقونة{' '}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-400 font-bold">
                    <Share className="w-3.5 h-3.5" /> المشاركة (Share)
                  </span>{' '}
                  في الشريط السفلي.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <p className="leading-relaxed">
                  مرر للأسفل واختر{' '}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-400 font-bold">
                    <PlusSquare className="w-3.5 h-3.5" /> إضافة إلى الشاشة الرئيسية
                  </span>{' '}
                  (Add to Home Screen).
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <p className="leading-relaxed">
                  اضغط <strong>إضافة (Add)</strong> ليظهر تطبيق <strong>4R</strong> بأيقونته على شاشة الآيفون.
                </p>
              </div>
            </div>

            {!isIOS && (
              <div className="rounded-2xl bg-[var(--bg-card)]/70 border border-[var(--border-color)] p-3 text-xs text-[var(--text-muted)] leading-relaxed">
                على أندرويد أو الكمبيوتر: افتح قائمة المتصفح (⋮) واختر{' '}
                <strong className="text-[var(--text-main)]">تثبيت التطبيق (Install App)</strong> أو{' '}
                <strong className="text-[var(--text-main)]">إضافة إلى الشاشة الرئيسية</strong>.
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] font-bold py-3 text-xs sm:text-sm hover:border-[var(--primary)] transition cursor-pointer"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>تم نسخ الرابط</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>نسخ رابط المتجر لفتحه في Safari</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-5 rounded-2xl bg-[var(--primary)] text-slate-950 font-bold py-3 text-xs sm:text-sm hover:opacity-90 transition cursor-pointer"
              >
                فهمت
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
