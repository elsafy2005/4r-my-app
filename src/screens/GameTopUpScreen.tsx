import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Eye,
  EyeOff,
  Gamepad2,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Zap
} from 'lucide-react';
import { formatEgp } from '../config/storeConfig';
import { useStore } from '../context/StoreContext';
import { isCredentialTopUpGame, StoreCategory } from '../types/store';
import { StoreCatalogImage } from '../components/StoreUiComponents';

export const GameTopUpScreen: React.FC = () => {
  const {
    games,
    selectedGameId,
    setSelectedGameId,
    savedAccounts,
    isSignedIn,
    cartTotalUnits,
    setActiveTab,
    addTopUpToCart
  } = useStore();

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selectedGameId) || games[0] || null,
    [games, selectedGameId]
  );

  const [selectedPkgId, setSelectedPkgId] = useState<string>('');
  const [playerId, setPlayerId] = useState('');
  const [serverZone, setServerZone] = useState('');
  const [saveAccount, setSaveAccount] = useState(true);
  const [showRobloxPassword, setShowRobloxPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const gameSavedAccounts = useMemo(
    () => savedAccounts.filter((a) => a.gameId === selectedGame?.id),
    [savedAccounts, selectedGame?.id]
  );

  useEffect(() => {
    if (!selectedGame) return;
    setShowRobloxPassword(false);
    const popular = selectedGame.packages.find((p) => p.popular) || selectedGame.packages[0];
    setSelectedPkgId(popular?.id ?? '');
    const firstSaved = savedAccounts.find((a) => a.gameId === selectedGame.id);
    if (firstSaved) {
      setPlayerId(firstSaved.playerId);
      setServerZone(firstSaved.serverZone ?? '');
    } else {
      setPlayerId('');
      setServerZone('');
    }
  }, [selectedGame?.id]);

  if (!selectedGame) {
    return (
      <div className="rounded-3xl bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
        لا توجد ألعاب متاحة حالياً.
      </div>
    );
  }

  const isCredentialGame = isCredentialTopUpGame(selectedGame.id);
  const selectedPkg =
    selectedGame.packages.find((p) => p.id === selectedPkgId) || selectedGame.packages[0] || null;

  const handleAddTopUp = async () => {
    if (!selectedPkg) return;
    setSubmitting(true);
    const ok = await addTopUpToCart({
      game: selectedGame,
      pkg: selectedPkg,
      playerId,
      serverZone,
      saveAccount: isSignedIn && saveAccount
    });
    setSubmitting(false);
    if (ok) {
      // keep inputs ready or let user go to cart
    }
  };

  return (
    <div className="space-y-5 pb-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black">مركز شحن الألعاب</h1>
            <p className="text-xs text-[var(--text-muted)]">شحن مباشر وفوري بمعرّف اللاعب</p>
          </div>
        </div>
        {cartTotalUnits > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab('cart')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--primary)] text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            السلة ({cartTotalUnits})
          </button>
        )}
      </header>

      {/* Game Selector */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {games.map((game) => {
          const active = game.id === selectedGame.id;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => setSelectedGameId(game.id)}
              className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-extrabold transition cursor-pointer ${
                active
                  ? 'bg-amber-500 text-slate-950 border-transparent shadow-md'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-main)] hover:border-amber-400/50'
              }`}
            >
              <span>{game.nameAr}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Game Hero Banner */}
      <div className="relative h-44 sm:h-52 rounded-3xl overflow-hidden border border-[var(--border-color)]">
        <StoreCatalogImage
          imageData={selectedGame.imageData}
          imageUrl={selectedGame.imageUrl}
          categoryKey={StoreCategory.GAME_TOPUP}
          accentColor={selectedGame.accentColor}
          alt={selectedGame.nameAr}
          className="w-full h-full"
          iconSizeClass="w-16 h-16"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A101F] via-[#0A101F]/60 to-transparent p-5 flex flex-col justify-end">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-extrabold">
              {selectedGame.currencyNameAr}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
              <Zap className="w-3 h-3" />
              {selectedGame.deliveryTimeAr}
            </span>
          </div>
          <h2 className="text-2xl font-black text-white">{selectedGame.nameAr}</h2>
          <p className="text-xs text-slate-300">{selectedGame.nameEn}</p>
        </div>
      </div>

      {/* Saved Game Accounts */}
      {gameSavedAccounts.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
            <Bookmark className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>حساباتك المحفوظة لهذه اللعبة:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {gameSavedAccounts.map((acc) => {
              const isSelected = playerId === acc.playerId;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    setPlayerId(acc.playerId);
                    setServerZone(acc.serverZone ?? '');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-main)]'
                  }`}
                >
                  {acc.nickname ? `${acc.nickname}: ` : ''}
                  {acc.playerId}
                  {acc.serverZone
                    ? isCredentialGame
                      ? ' (••••••)'
                      : ` (${acc.serverZone})`
                    : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Player ID / Credentials Inputs */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3">
        <label className="block text-xs font-extrabold">
          {isCredentialGame
            ? 'بيانات حساب Roblox (اسم المستخدم وكلمة المرور)'
            : 'بيانات الحساب داخل اللعبة'}
        </label>
        <div className={`grid gap-3 ${selectedGame.requiresServerZone ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          <input
            type="text"
            value={playerId}
            onChange={(e) => setPlayerId(e.target.value)}
            placeholder={selectedGame.idPlaceholderAr}
            maxLength={40}
            autoComplete={isCredentialGame ? 'username' : 'off'}
            className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3.5 py-3 text-sm focus:outline-none focus:border-[var(--primary)]"
          />
          {selectedGame.requiresServerZone &&
            (isCredentialGame ? (
              <div className="relative">
                <input
                  type={showRobloxPassword ? 'text' : 'password'}
                  value={serverZone}
                  onChange={(e) => setServerZone(e.target.value)}
                  placeholder={selectedGame.zonePlaceholderAr}
                  maxLength={40}
                  autoComplete="off"
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] pr-3.5 pl-11 py-3 text-sm focus:outline-none focus:border-[var(--primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowRobloxPassword((prev) => !prev)}
                  aria-label={showRobloxPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute inset-y-0 left-0 px-3 flex items-center text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                >
                  {showRobloxPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            ) : (
              <input
                type="text"
                value={serverZone}
                onChange={(e) => setServerZone(e.target.value)}
                placeholder={selectedGame.zonePlaceholderAr}
                maxLength={40}
                className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] px-3.5 py-3 text-sm focus:outline-none focus:border-[var(--primary)]"
              />
            ))}
        </div>

        {isSignedIn && (
          <label className="flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={saveAccount}
              onChange={(e) => setSaveAccount(e.target.checked)}
              className="w-4 h-4 accent-cyan-400"
            />
            <span>
              {isCredentialGame
                ? 'حفظ بيانات الحساب في حسابي للشحن السريع لاحقاً'
                : 'حفظ معرّف اللاعب في حسابي للشحن السريع لاحقاً'}
            </span>
          </label>
        )}
      </div>

      {/* Packages Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold">اختر الباقة المناسبة</h3>
          <span className="text-xs text-[var(--text-muted)]">{selectedGame.packages.length} باقات</span>
        </div>

        {selectedGame.packages.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] p-6 text-center text-xs text-[var(--text-muted)]">
            لم تتم إضافة باقات لهذه اللعبة بعد.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {selectedGame.packages.map((pkg) => {
              const selected = selectedPkg?.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`relative rounded-2xl p-4 text-right border-2 transition flex flex-col justify-between gap-2 cursor-pointer ${
                    selected
                      ? 'bg-amber-500/15 border-amber-400 shadow-lg'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-amber-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    {pkg.popular ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                        <Sparkles className="w-3 h-3" />
                        الأكثر طلباً
                      </span>
                    ) : (
                      <span />
                    )}
                    {selected && (
                      <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="text-base font-black">{pkg.label}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{pkg.amountText}</div>
                    {pkg.bonusText && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                        {pkg.bonusText}
                      </span>
                    )}
                  </div>

                  <div className="text-base font-black text-amber-400 pt-1 border-t border-[var(--border-color)]/60">
                    {formatEgp(pkg.priceEgp)}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Action Bar */}
      {selectedPkg && (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
          <div>
            <p className="text-xs text-[var(--text-muted)]">الباقة المختارة: {selectedPkg.label}</p>
            <p className="text-xl font-black text-amber-400">{formatEgp(selectedPkg.priceEgp)}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleAddTopUp()}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold px-5 py-3 text-sm hover:bg-amber-400 transition disabled:opacity-50 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {submitting ? 'جاري الإضافة...' : 'أضف الشحن للسلة'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cart')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 py-3 text-sm font-bold hover:border-[var(--primary)] cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              السلة
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
