import { initializeApp, SDK_VERSION } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  PopupRedirectResolver,
  signInWithPopup,
  signOut as firebaseSignOut
} from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const PRIMARY_FIRESTORE_DB_ID = firebaseConfig.firestoreDatabaseId || '(default)';
export const SHARED_ANDROID_DB_ID = '(default)';

function createFirestore(): Firestore {
  const dbId = firebaseConfig.firestoreDatabaseId;
  try {
    if (dbId && dbId !== '(default)') {
      return initializeFirestore(
        app,
        {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager()
          })
        },
        dbId
      );
    }
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
  } catch {
    return dbId && dbId !== '(default)' ? getFirestore(app, dbId) : getFirestore(app);
  }
}

function createDefaultFirestore(): Firestore | null {
  if (!firebaseConfig.firestoreDatabaseId || firebaseConfig.firestoreDatabaseId === '(default)') {
    return null;
  }
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
  } catch {
    try {
      return getFirestore(app);
    } catch {
      return null;
    }
  }
}

export const db = createFirestore();
export const defaultDb: Firestore | null = createDefaultFirestore();
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  const message = JSON.stringify(errInfo);
  console.error('Firestore Error: ', message);
  throw new Error(message);
}

export function isPermissionDeniedError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes('permission-denied') || msg.includes('insufficient permissions');
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

interface ResolverInstanceLike {
  _shouldInitProactively: boolean;
  _initialize(authInternal: unknown): Promise<unknown>;
  _openPopup(
    authInternal: unknown,
    provider: unknown,
    authType: string,
    eventId?: string
  ): Promise<{ window: Window | null; associatedEvent: string | null; close: () => void }>;
}

type ResolverConstructor = new () => ResolverInstanceLike;

const BaseResolver = browserPopupRedirectResolver as unknown as ResolverConstructor;

interface PendingPopupState {
  win: Window;
  eventId: string;
}

let pendingPopupState: PendingPopupState | null = null;

function createAuthError(code: string, message: string): Error & { code: string } {
  const err = new Error(message) as Error & { code: string };
  err.code = code;
  return err;
}

function generateSyncEventId(): string {
  const chars = '0123456789';
  let result = '';
  for (let i = 0; i < 10; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function buildGoogleHandlerUrl(eventId: string, appName: string, languageCode?: string | null): string {
  const params = new URLSearchParams({
    apiKey: firebaseConfig.apiKey,
    appName: appName || '[DEFAULT]',
    authType: 'signInViaPopup',
    redirectUrl: window.location.href,
    v: SDK_VERSION,
    eventId,
    providerId: 'google.com',
    customParameters: JSON.stringify({ prompt: 'select_account' })
  });
  if (languageCode) {
    params.set('hl', languageCode);
  }
  return `https://${firebaseConfig.authDomain}/__/auth/handler?${params.toString()}`;
}

class SyncWindowPopupResolver extends BaseResolver {
  override get _shouldInitProactively(): boolean {
    return false;
  }

  override async _initialize(authInternal: unknown): Promise<unknown> {
    const win = pendingPopupState?.win ?? null;
    let pollTimer: number | undefined;
    let timeoutTimer: number | undefined;

    try {
      return await Promise.race([
        super._initialize(authInternal),
        new Promise<never>((_, reject) => {
          timeoutTimer = window.setTimeout(() => {
            reject(createAuthError('auth/network-request-failed', 'Auth init timeout'));
          }, 15000);

          if (win) {
            pollTimer = window.setInterval(() => {
              try {
                if (win.closed) {
                  reject(createAuthError('auth/popup-closed-by-user', 'Popup closed by user'));
                }
              } catch {
                // ignore cross-origin check errors
              }
            }, 300);
          }
        })
      ]);
    } catch (err) {
      const self = this as unknown as { eventManagers?: Record<string, unknown> };
      if (self.eventManagers) {
        self.eventManagers = {};
      }
      throw err;
    } finally {
      if (timeoutTimer !== undefined) window.clearTimeout(timeoutTimer);
      if (pollTimer !== undefined) window.clearInterval(pollTimer);
    }
  }

  override async _openPopup(
    authInternal: unknown,
    provider: unknown,
    authType: string,
    eventId?: string
  ): Promise<{ window: Window | null; associatedEvent: string | null; close: () => void }> {
    const pending = pendingPopupState;
    pendingPopupState = null;

    if (pending) {
      const { win, eventId: syncEventId } = pending;
      let isClosed = false;
      try {
        isClosed = win.closed;
      } catch {
        isClosed = false;
      }
      if (isClosed) {
        throw createAuthError('auth/popup-closed-by-user', 'Popup closed by user');
      }

      return {
        window: win,
        get associatedEvent() {
          return syncEventId;
        },
        set associatedEvent(_value: string | null) {
          // Keep the pre-generated eventId already embedded in handlerUrl
        },
        close: () => {
          try {
            win.close();
          } catch {
            // ignore
          }
        }
      };
    }

    return super._openPopup(authInternal, provider, authType, eventId);
  }
}

function createAuth() {
  try {
    const authInstance = initializeAuth(app, {
      popupRedirectResolver: SyncWindowPopupResolver as unknown as PopupRedirectResolver,
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence
      ]
    });
    authInstance.languageCode = 'ar';
    if (typeof window !== 'undefined' && !isIOSStandalonePWA()) {
      window.setTimeout(() => {
        const resolver = (authInstance as unknown as { _popupRedirectResolver?: ResolverInstanceLike })
          ._popupRedirectResolver;
        void resolver?._initialize?.(authInstance).catch(() => {});
      }, 50);
    }
    return authInstance;
  } catch {
    const authInstance = getAuth(app);
    authInstance.languageCode = 'ar';
    return authInstance;
  }
}

export const auth = createAuth();

function isMobileOrIOSBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
}

export function isIOSStandalonePWA(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const navStandalone = (navigator as { standalone?: boolean }).standalone === true;
  const displayStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return isIOS && (navStandalone || displayStandalone);
}

let activeSignInPromise: Promise<void> | null = null;

export function signInWithGoogle(): Promise<void> {
  if (activeSignInPromise) {
    return activeSignInPromise;
  }

  if (isIOSStandalonePWA()) {
    return Promise.reject(
      createAuthError('auth/ios-standalone-unsupported', 'iOS standalone PWA isolates auth popups')
    );
  }

  // Open the real Firebase Auth handler URL synchronously inside the user tap
  // so iOS Safari navigates straight to Google without about:blank or background-tab throttling.
  let preWin: Window | null = null;
  if (typeof window !== 'undefined') {
    const syncEventId = generateSyncEventId();
    const handlerUrl = buildGoogleHandlerUrl(syncEventId, auth.name, auth.languageCode);

    if (isMobileOrIOSBrowser()) {
      preWin = window.open(handlerUrl, '_blank');
    } else {
      const width = 500;
      const height = 600;
      const left = Math.max(0, Math.round((window.screen.availWidth - width) / 2));
      const top = Math.max(0, Math.round((window.screen.availHeight - height) / 2));
      preWin = window.open(
        handlerUrl,
        '4r_google_auth',
        `width=${width},height=${height},left=${left},top=${top},location=yes,resizable=yes,scrollbars=yes`
      );
    }

    if (!preWin) {
      return Promise.reject(createAuthError('auth/popup-blocked', 'Popup blocked by browser'));
    }

    try {
      preWin.focus();
    } catch {
      // ignore
    }

    pendingPopupState = { win: preWin, eventId: syncEventId };
  }

  activeSignInPromise = (async () => {
    await signInWithPopup(
      auth,
      googleProvider,
      SyncWindowPopupResolver as unknown as PopupRedirectResolver
    );
  })().finally(() => {
    if (pendingPopupState) {
      try {
        pendingPopupState.win.close();
      } catch {
        // ignore
      }
      pendingPopupState = null;
    }
    activeSignInPromise = null;
  });

  return activeSignInPromise;
}

export function formatAuthErrorAr(error: unknown): string | null {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error);
  const combined = `${code} ${msg}`.toLowerCase();

  if (combined.includes('popup-closed-by-user') || combined.includes('cancelled-popup-request')) {
    return null;
  }
  if (combined.includes('ios-standalone-unsupported')) {
    return 'أيقونة الشاشة الرئيسية على الآيفون معزولة عن متصفح Safari ولا تستقبل عودة تسجيل الدخول من Google. افتح المتجر في Safari مباشرة وسجّل دخولك هناك.';
  }
  if (combined.includes('popup-blocked')) {
    return 'متصفح الآيفون منع نافذة تسجيل الدخول — اضغط السماح (Allow) عند ظهور التنبيه أو فعّل النوافذ المنبثقة في إعدادات Safari';
  }
  if (combined.includes('web-storage-unsupported')) {
    return 'المتصفح يمنع حفظ بيانات الجلسة — افتح المتجر في Safari وتأكد من عدم تفعيل حظر جميع ملفات الارتباط';
  }
  if (combined.includes('network-request-failed')) {
    return 'الاتصال بخدمة Google بطيء أو محجوب حالياً، تأكد من الشبكة أو افتح المتجر في Safari وحاول مرة أخرى';
  }
  if (combined.includes('unauthorized-domain')) {
    return 'هذا النطاق غير مفعّل في إعدادات تسجيل الدخول على Firebase';
  }
  return 'تعذر تسجيل الدخول بحساب Google، حاول مرة أخرى';
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}
