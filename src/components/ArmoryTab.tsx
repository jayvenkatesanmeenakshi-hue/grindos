import * as React from 'react';
import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Coins,
  Crown,
  FastForward,
  Flame,
  Gift,
  Layers,
  RotateCcw,
  Shield,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { EcosystemUserDoc, GrindOSPreferences, PassFlags } from '../types/ecosystem';
import { VIP_EXCLUSIVE_TITLES } from '../services/progressionEngine';

export type F2PCreditItemId =
  | 'boost_30m'
  | 'boost_1h'
  | 'credit_boost_1h'
  | 'streak_shield'
  | 'skip_token_1'
  | 'attr_tome_3'
  | 'xp_catalyst_450'
  | 'mystery_crate'
  | 'respec_token';

export type P2WBundleId =
  | 'xp_pack_1000'
  | 'xp_pack_3500'
  | 'skip_pack_3'
  | 'attr_pack_5';

interface ArmoryTabProps {
  profile: EcosystemUserDoc;
  preferences: GrindOSPreferences;
  onBuyCreditItem: (itemId: F2PCreditItemId) => Promise<{ ok: boolean; message: string }>;
  onTogglePass: (passKey: keyof PassFlags) => Promise<void>;
  onBuyBundle: (bundleId: P2WBundleId) => Promise<string>;
  onUpdateVipAura: (aura: GrindOSPreferences['vipAura']) => Promise<void>;
  onClaimVipTitle: (title: string) => Promise<void>;
}

export function ArmoryTab({
  profile,
  preferences,
  onBuyCreditItem,
  onTogglePass,
  onBuyBundle,
  onUpdateVipAura,
  onClaimVipTitle,
}: ArmoryTabProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const hasActiveTimedBoost = Boolean(
    (preferences.xpBoostExpiresAt && preferences.xpBoostExpiresAt > nowMs) ||
      (preferences.creditBoostExpiresAt && preferences.creditBoostExpiresAt > nowMs)
  );

  useEffect(() => {
    if (!hasActiveTimedBoost) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasActiveTimedBoost]);

  const formatRemaining = (expiresAt: number | null) => {
    const sec = expiresAt && expiresAt > nowMs ? Math.ceil((expiresAt - nowMs) / 1000) : 0;
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return { sec, label: `${m}:${s}` };
  };

  const xpTimer = formatRemaining(preferences.xpBoostExpiresAt);
  const creditTimer = formatRemaining(preferences.creditBoostExpiresAt);

  const handleCreditPurchase = async (itemId: F2PCreditItemId) => {
    const res = await onBuyCreditItem(itemId);
    setNotice(res.message);
  };

  const handleBundleClaim = async (bundleId: P2WBundleId) => {
    const msg = await onBuyBundle(bundleId);
    setNotice(msg);
  };

  const F2P_ITEMS: {
    id: F2PCreditItemId;
    name: string;
    cost: number;
    category: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'boost_30m',
      name: '2x XP Overdrive (30m)',
      cost: 120,
      category: 'XP Boost',
      desc: 'Doubles all Quest, Habit, Focus, and Bridge XP earned for 30 minutes.',
      icon: <Zap className="w-5 h-5 text-blue-400" />,
    },
    {
      id: 'boost_1h',
      name: '2x XP Overdrive (1h)',
      cost: 220,
      category: 'XP Boost',
      desc: 'Full hour of 2x XP acceleration for deep work marathons or boss clears.',
      icon: <Flame className="w-5 h-5 text-orange-400" />,
    },
    {
      id: 'credit_boost_1h',
      name: '2x Credit Surge (1h)',
      cost: 160,
      category: 'Economy',
      desc: 'Doubles all Grind Credits earned across quests, habits, and focus blocks for 1 hour.',
      icon: <Coins className="w-5 h-5 text-emerald-400" />,
    },
    {
      id: 'streak_shield',
      name: 'Streak Shield (+1)',
      cost: 150,
      category: 'Defense',
      desc: 'Protects your active daily streak across missed exam or recovery days (max 3).',
      icon: <Shield className="w-5 h-5 text-amber-400" />,
    },
    {
      id: 'skip_token_1',
      name: 'Quest Skip Token (+1)',
      cost: 190,
      category: 'Utility',
      desc: 'Instant-clear 1 Daily or Focus quest on your board with full XP and Credits.',
      icon: <FastForward className="w-5 h-5 text-indigo-400" />,
    },
    {
      id: 'attr_tome_3',
      name: 'Mastery Tome (+3 Pts)',
      cost: 240,
      category: 'Attributes',
      desc: 'Grants +3 unspent Attribute Points immediately to invest into any Core Attribute.',
      icon: <BookOpen className="w-5 h-5 text-cyan-400" />,
    },
    {
      id: 'xp_catalyst_450',
      name: 'XP Catalyst (+450 XP)',
      cost: 200,
      category: 'Progression',
      desc: 'Converts earned Grind Credits directly into +450 instant XP toward your next Rank.',
      icon: <TrendingUp className="w-5 h-5 text-blue-300" />,
    },
    {
      id: 'mystery_crate',
      name: 'Mystery Title Crate',
      cost: 180,
      category: 'Cosmetic',
      desc: 'Unlocks a random rare cosmetic Title directly onto your StarVortexAI profile.',
      icon: <Gift className="w-5 h-5 text-purple-400" />,
    },
    {
      id: 'respec_token',
      name: 'Attribute Respec Token',
      cost: 250,
      category: 'Build Reset',
      desc: 'Refunds all spent Attribute points back into your unspent pool to rebuild your class.',
      icon: <RotateCcw className="w-5 h-5 text-rose-400" />,
    },
  ];

  const isPassHolder = Boolean(
    profile.passes?.vip ||
      profile.passes?.doubleXp ||
      profile.passes?.statSurge ||
      profile.passes?.creditMint
  );

  return (
    <div className="space-y-8">
      {/* Wallet & Active Boost Status */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
            GrindOS Armory · Internal GrindOS Currency
          </p>
          <div className="flex flex-wrap items-baseline gap-4">
            <h2 className="text-3xl font-black tracking-tight text-white tabular-nums">
              {profile.grindCredits.toLocaleString()}{' '}
              <span className="text-sm font-mono text-emerald-400 uppercase">Grind Credits</span>
            </h2>
            <span className="text-xs font-mono text-zinc-400 tabular-nums">
              Skip Tokens: {preferences.questSkipTokens} · Shields: {preferences.streakShields}/3 ·
              Unspent Pts: {preferences.unspentAttributePoints}
            </span>
          </div>
        </div>

        <div className="text-right space-y-1">
          {xpTimer.sec > 0 || creditTimer.sec > 0 ? (
            <div className="flex flex-wrap justify-end gap-3 text-xs font-mono font-bold tabular-nums">
              {xpTimer.sec > 0 && (
                <span className="text-blue-400">2x XP: {xpTimer.label}</span>
              )}
              {creditTimer.sec > 0 && (
                <span className="text-emerald-400">2x Credits: {creditTimer.label}</span>
              )}
            </div>
          ) : (
            <p className="text-xs font-mono text-zinc-500">No timed surge active</p>
          )}
          <p className="text-[11px] font-mono text-zinc-400">
            Tier:{' '}
            <span className={isPassHolder ? 'text-amber-400' : 'text-emerald-400'}>
              {isPassHolder ? 'StarVortex Pass Holder' : 'F2P Pure'}
            </span>
          </p>
        </div>
      </section>

      {notice && (
        <div className="bg-zinc-950 border border-blue-500/40 rounded-xl px-4 py-3 text-xs font-mono text-blue-300 flex items-center justify-between gap-4">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-zinc-500 hover:text-white shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* F2P Grind Credit Shop */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Coins className="w-5 h-5 text-emerald-400" />
              F2P Grind Credit Shop
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Earned purely inside GrindOS from quests, habits, focus cycles, streak milestones, and bridge events.
            </p>
          </div>
          <span className="text-[10px] font-mono uppercase text-emerald-400">
            9 F2P Unlocks Available
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {F2P_ITEMS.map((item) => {
            const canAfford = profile.grindCredits >= item.cost;
            return (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {item.icon}
                      <span className="text-[10px] font-mono uppercase text-zinc-500">
                        {item.category}
                      </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                      {item.cost} Credits
                    </span>
                  </div>
                  <h4 className="font-bold text-white">{item.name}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleCreditPurchase(item.id)}
                  className="w-full py-2.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:bg-zinc-900 disabled:text-zinc-600 disabled:border disabled:border-zinc-800 transition-colors"
                >
                  {canAfford
                    ? `Unlock (${item.cost} Credits)`
                    : `Need ${item.cost - profile.grindCredits} More`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* P2W Gamepasses & Bundles */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400" />
              StarVortex Gamepasses & Supporter Packs
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Toggle permanent passes or claim instant supply packs in sandbox mode; F2P Pure players retain a dedicated Leaderboard view.
            </p>
          </div>
          <span className="text-[10px] font-mono uppercase text-amber-400">
            4 Passes · 4 Supply Packs
          </span>
        </div>

        {/* 4 Passes (2x2) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              {
                key: 'doubleXp' as keyof PassFlags,
                title: 'Permanent 2x XP Pass',
                price: '$4.99 / Sandbox',
                desc: 'Permanently doubles all earned XP across quests, habits, focus cycles, and bridge syncs (stacks with Overdrive to 2.5x).',
              },
              {
                key: 'statSurge' as keyof PassFlags,
                title: '1.5x Mastery / Stat Surge',
                price: '$3.99 / Sandbox',
                desc: 'Accelerates Core Attribute points gained on quests, focus cycles, and external bridge events by 1.5x.',
              },
              {
                key: 'creditMint' as keyof PassFlags,
                title: 'Grind Mint Pass (+50% Credits)',
                price: '$3.49 / Sandbox',
                desc: 'Permanently boosts Grind Credits earned from quests, habits, and focus cycles by +50% (stacks to 2.5x with Credit Surge).',
              },
              {
                key: 'vip' as keyof PassFlags,
                title: 'Vortex VIP Pass',
                price: '$7.99 / Sandbox',
                desc: 'Unlocks animated VIP star badge, 5 custom profile auras, exclusive VIP Titles, unlimited Goal Breakdown, and private Squad challenges.',
              },
            ] as const
          ).map((pass) => {
            const owned = Boolean(profile.passes?.[pass.key]);
            return (
              <div
                key={pass.key}
                className={`p-5 rounded-xl border flex flex-col justify-between gap-4 ${
                  owned
                    ? 'bg-amber-950/15 border-amber-500/50'
                    : 'bg-zinc-900/30 border-zinc-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-amber-400">{pass.price}</span>
                    {owned && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <h4 className="font-bold text-white">{pass.title}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{pass.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onTogglePass(pass.key)}
                  className={`w-full py-2.5 rounded-lg text-xs font-bold transition-colors ${
                    owned
                      ? 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                      : 'bg-amber-500 hover:bg-amber-400 text-black'
                  }`}
                >
                  {owned ? 'Active (Click to Toggle Off)' : 'Activate Pass'}
                </button>
              </div>
            );
          })}
        </div>

        {/* 4 Supply Packs (2x2) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-900">
          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-amber-400 mb-1">
                <span>$1.99 / Sandbox · Starter</span>
                <TrendingUp className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-white">Apex XP Surge (+1,000 XP)</h4>
              <p className="text-xs text-zinc-400 mt-1">
                Grants +1,000 XP and +100 Grind Credits immediately to jumpstart Sector climbs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleBundleClaim('xp_pack_1000')}
              className="w-full py-2 rounded-lg text-xs font-bold bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 transition-colors"
            >
              Claim XP Surge (+1,000 XP)
            </button>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-amber-400 mb-1">
                <span>$5.99 / Sandbox · Heavy</span>
                <Layers className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-white">Overlord XP Vault (+3,500 XP)</h4>
              <p className="text-xs text-zinc-400 mt-1">
                Grants +3,500 XP and +250 Grind Credits to leap across Vortex Rank tiers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleBundleClaim('xp_pack_3500')}
              className="w-full py-2 rounded-lg text-xs font-bold bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 transition-colors"
            >
              Claim XP Vault (+3,500 XP)
            </button>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-amber-400 mb-1">
                <span>$2.49 / Sandbox · Utility</span>
                <FastForward className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-white">Quest Skip Pack (+3 Tokens)</h4>
              <p className="text-xs text-zinc-400 mt-1">
                Adds 3 Quest Skip Tokens usable to instant-clear any Daily or Focus quest on your board.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleBundleClaim('skip_pack_3')}
              className="w-full py-2 rounded-lg text-xs font-bold bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 transition-colors"
            >
              Claim Skip Pack (+3 Tokens)
            </button>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-amber-400 mb-1">
                <span>$3.99 / Sandbox · Build</span>
                <Shield className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-white">Grandmaster Attribute Kit (+5 Pts)</h4>
              <p className="text-xs text-zinc-400 mt-1">
                Adds +5 unspent Attribute Points, +2 Streak Shields (max 3), and +100 Grind Credits.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleBundleClaim('attr_pack_5')}
              className="w-full py-2 rounded-lg text-xs font-bold bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 transition-colors"
            >
              Claim Attribute Kit (+5 Pts)
            </button>
          </div>
        </div>

        {/* VIP Studio: Aura + Exclusive Titles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-900">
          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                VIP Profile Aura
              </h4>
              <span className="text-[10px] font-mono text-zinc-500 uppercase">
                {profile.passes?.vip ? 'VIP Unlocked' : 'Requires VIP Pass'}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {(['indigo', 'emerald', 'amber', 'rose', 'cyan'] as const).map((aura) => (
                <button
                  key={aura}
                  type="button"
                  disabled={!profile.passes?.vip}
                  onClick={() => onUpdateVipAura(aura)}
                  className={`py-1.5 rounded-lg text-[10px] font-mono uppercase border transition-colors disabled:opacity-40 ${
                    preferences.vipAura === aura
                      ? 'bg-blue-600 border-blue-500 text-white font-bold'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {aura}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                VIP Exclusive Titles
              </h4>
              <span className="text-[10px] font-mono text-zinc-500 uppercase">
                {profile.passes?.vip ? 'Click to Equip' : 'Requires VIP Pass'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {VIP_EXCLUSIVE_TITLES.map((title) => {
                const isEquipped = preferences.activeTitle === title;
                return (
                  <button
                    key={title}
                    type="button"
                    disabled={!profile.passes?.vip}
                    onClick={async () => {
                      await onClaimVipTitle(title);
                      setNotice(`Equipped VIP Title: "${title}"`);
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-mono border transition-colors disabled:opacity-40 truncate ${
                      isEquipped
                        ? 'bg-amber-500 border-amber-400 text-black font-bold'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-amber-500/40'
                    }`}
                    title={title}
                  >
                    {title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
