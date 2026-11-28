import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'حدث خطأ غير متوقع' };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'حدث خطأ أثناء تحميل البيانات أو الاتصال بالخادم.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error?.toLowerCase?.().includes('permission')) {
          friendly = 'ليست لديك صلاحية لتنفيذ هذه العملية أو انتهت الجلسة.';
        }
      } catch {
        // non-JSON error
      }

      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] p-6 text-[var(--text-main)]"
        >
          <div className="max-w-md w-full rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-6 text-center shadow-2xl space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/15 flex items-center justify-center text-rose-500">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold">تعذر استكمال العملية</h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-slate-950 font-bold py-3 px-4 hover:opacity-90 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              إعادة تحميل المتجر
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
