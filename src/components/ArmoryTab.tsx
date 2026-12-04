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
  | 'boost_6h'
  | 'credit_boost_1h'
  | 'credit_boost_6h'
  | 'streak_shield'
  | 'skip_token_1'
  | 'attr_tome_3'
  | 'xp_catalyst_450'
  | 'xp_core_1500'
  | 'omnistat_relic'
  | 'grandmaster_cache'
  | 'sovereign_ascension'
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
  onBuyPassWithStars: (passKey: keyof PassFlags, cost: number) => Promise<{ ok: boolean; message: string }>;
  onBuyBundleWithStars: (bundleId: P2WBundleId, cost: number) => Promise<{ ok: boolean; message: string }>;
  onUpdateVipAura: (aura: GrindOSPreferences['vipAura']) => Promise<void>;
  onClaimVipTitle: (title: string) => Promise<void>;
}

export function ArmoryTab({
  profile,
  preferences,
  onBuyCreditItem,
  onBuyPassWithStars,
  onBuyBundleWithStars,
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

  const handlePassPurchase = async (passKey: keyof PassFlags, cost: number) => {
    const res = await onBuyPassWithStars(passKey, cost);
    setNotice(res.message);
  };

  const handleBundlePurchase = async (bundleId: P2WBundleId, cost: number) => {
    const res = await onBuyBundleWithStars(bundleId, cost);
    setNotice(res.message);
  };

  const F2P_ITEMS: {
    id: F2PCreditItemId;
    name: string;
    cost: number;
    category: string;
    desc: string;
    icon: React.ReactNode;
    highTier?: boolean;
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
      id: 'streak_shield',
      name: 'Streak Shield (+1)',
      cost: 150,
      category: 'Defense',
      desc: 'Protects your active daily streak across missed exam or recovery days (max 3).',
      icon: <Shield className="w-5 h-5 text-amber-400" />,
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
      id: 'mystery_crate',
      name: 'Mystery Title Crate',
      cost: 180,
      category: 'Cosmetic',
      desc: 'Unlocks a random rare cosmetic Title directly onto your StarVortexAI profile.',
      icon: <Gift className="w-5 h-5 text-purple-400" />,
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
      id: 'xp_catalyst_450',
      name: 'XP Catalyst (+450 XP)',
      cost: 200,
      category: 'Progression',
      desc: 'Converts earned Grind Credits directly into +450 instant XP toward your next Rank.',
      icon: <TrendingUp className="w-5 h-5 text-blue-300" />,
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
      id: 'attr_tome_3',
      name: 'Mastery Tome (+3 Pts)',
      cost: 240,
      category: 'Attributes',
      desc: 'Grants +3 unspent Attribute Points immediately to invest into any Core Attribute.',
      icon: <BookOpen className="w-5 h-5 text-cyan-400" />,
    },
    {
      id: 'respec_token',
      name: 'Attribute Respec Token',
      cost: 250,
      category: 'Build Reset',
      desc: 'Refunds all spent Attribute points back into your unspent pool to rebuild your class.',
      icon: <RotateCcw className="w-5 h-5 text-rose-400" />,
    },
    {
      id: 'boost_6h',
      name: '2x XP Marathon (6h)',
      cost: 500,
      category: 'High-Tier Boost',
      desc: 'Stacks +6 full hours of 2x XP Overdrive for weekend study or project sprints.',
      icon: <Flame className="w-5 h-5 text-orange-400" />,
      highTier: true,
    },
    {
      id: 'credit_boost_6h',
      name: '2x Credit Surge (6h)',
      cost: 650,
      category: 'Vault Surge',
      desc: 'Stacks +6 hours of doubled Grind Credit income across all quests, habits, and focus cycles.',
      icon: <Coins className="w-5 h-5 text-emerald-400" />,
      highTier: true,
    },
    {
      id: 'xp_core_1500',
      name: 'Aether XP Core (+1,500 XP)',
      cost: 900,
      category: 'Ascension',
      desc: 'High-density XP core that injects +1,500 instant XP to break into higher Sectors.',
      icon: <Zap className="w-5 h-5 text-blue-400" />,
      highTier: true,
    },
    {
      id: 'omnistat_relic',
      name: 'Omnistat Relic (+2 All Stats)',
      cost: 1500,
      category: 'All-Stat Relic',
      desc: 'Permanently boosts Knowledge, Skill, Relationships, Creation, and Discipline by +2 each (+10 total stats).',
      icon: <Sparkles className="w-5 h-5 text-cyan-400" />,
      highTier: true,
    },
    {
      id: 'grandmaster_cache',
      name: 'Grandmaster Cache',
      cost: 2500,
      category: 'Elite Vault',
      desc: 'Grants +3,000 instant XP, +5 unspent Attribute Points, and +4 Quest Skip Tokens in one drop.',
      icon: <Layers className="w-5 h-5 text-purple-400" />,
      highTier: true,
    },
    {
      id: 'sovereign_ascension',
      name: 'Sovereign Ascension Relic',
      cost: 5000,
      category: 'Endgame Relic',
      desc: 'Ultimate F2P flex: +7,500 XP, +3 to all 5 Core Attributes, and permanently unlocks & equips "Credit Sovereign".',
      icon: <Crown className="w-5 h-5 text-amber-400" />,
      highTier: true,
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
            StarVortexAI Ecosystem Wallet · Shared Currency
          </p>
          <div className="flex flex-wrap items-baseline gap-6">
            <div className="flex items-center gap-2">
              <span className="text-3xl font-black tracking-tight text-white tabular-nums">
                ⭐️ {profile.stars.toLocaleString()}
              </span>
              <span className="text-sm font-mono text-amber-400 uppercase">Ecosystem Stars</span>
            </div>
            <div className="flex items-center gap-2 border-l border-zinc-800 pl-4">
              <span className="text-xl font-bold text-emerald-400 tabular-nums">
                {profile.grindCredits.toLocaleString()}
              </span>
              <span className="text-xs font-mono text-zinc-400 uppercase">Grind Credits</span>
            </div>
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
              {isPassHolder ? 'StarVortex Pass Holder' : 'Operative'}
            </span>
          </p>
        </div>
      </section>

      {notice && (
        <div className="bg-zinc-950 border border-amber-500/40 rounded-xl px-4 py-3 text-xs font-mono text-amber-300 flex items-center justify-between gap-4">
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
            15 F2P Unlocks · Up to 5,000 Credits
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {F2P_ITEMS.map((item) => {
            const canAfford = profile.grindCredits >= item.cost;
            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-4 ${
                  item.highTier
                    ? 'bg-zinc-900/50 border-zinc-700/80'
                    : 'bg-zinc-900/30 border-zinc-800'
                }`}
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
                      {item.cost.toLocaleString()} Credits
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
                    ? `Unlock (${item.cost.toLocaleString()} Credits)`
                    : `Need ${(item.cost - profile.grindCredits).toLocaleString()} More`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* StarVortex Ecosystem Star Store (Passes & Supply Packs) */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400" />
              StarVortex Ecosystem Star Store
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Spend your shared ecosystem-wide Star balance (from /users/{profile.uid}) to unlock permanent Gamepasses and Supply Packs.
            </p>
          </div>
          <span className="text-[10px] font-mono uppercase text-amber-400">
            4 Passes · 4 Supply Packs · Paid in Stars
          </span>
        </div>

        {/* 4 Passes (2x2) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              {
                key: 'doubleXp' as keyof PassFlags,
                title: 'Permanent 2x XP Pass',
                cost: 350,
                desc: 'Permanently doubles all earned XP across quests, habits, focus cycles, and bridge syncs (stacks with Overdrive to 2.5x).',
              },
              {
                key: 'statSurge' as keyof PassFlags,
                title: '1.5x Mastery / Stat Surge',
                cost: 250,
                desc: 'Accelerates Core Attribute points gained on quests, focus cycles, and external bridge events by 1.5x.',
              },
              {
                key: 'creditMint' as keyof PassFlags,
                title: 'Grind Mint Pass (+50% Credits)',
                cost: 250,
                desc: 'Permanently boosts Grind Credits earned from quests, habits, and focus cycles by +50% (stacks to 2.5x with Credit Surge).',
              },
              {
                key: 'vip' as keyof PassFlags,
                title: 'Vortex VIP Pass',
                cost: 500,
                desc: 'Unlocks animated VIP star badge, 5 custom profile auras, exclusive VIP Titles, unlimited Goal Breakdown, and private Squad challenges.',
              },
            ] as const
          ).map((pass) => {
            const owned = Boolean(profile.passes?.[pass.key]);
            const canAfford = profile.stars >= pass.cost;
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
                    <span className="text-amber-400 font-bold">⭐️ {pass.cost} Stars</span>
                    {owned && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <h4 className="font-bold text-white">{pass.title}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{pass.desc}</p>
                </div>

                <button
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => handlePassPurchase(pass.key, pass.cost)}
                  className={`w-full py-2.5 rounded-lg text-xs font-bold transition-colors ${
                    owned
                      ? 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                      : canAfford
                        ? 'bg-amber-500 hover:bg-amber-400 text-black'
                        : 'bg-zinc-900 text-zinc-600 border border-zinc-800 cursor-not-allowed'
                  }`}
                >
                  {owned
                    ? 'Pass Active (Owned)'
                    : canAfford
                      ? `Unlock for ⭐️ ${pass.cost} Stars`
                      : `Need ${(pass.cost - profile.stars).toLocaleString()} More Stars`}
                </button>
              </div>
            );
          })}
        </div>

        {/* 4 Supply Packs (2x2) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-900">
          {(
            [
              {
                id: 'xp_pack_1000' as P2WBundleId,
                title: 'Apex XP Surge (+1,000 XP)',
                cost: 100,
                desc: 'Grants +1,000 XP and +100 Grind Credits immediately to jumpstart Sector climbs.',
                icon: <TrendingUp className="w-4 h-4" />,
              },
              {
                id: 'xp_pack_3500' as P2WBundleId,
                title: 'Overlord XP Vault (+3,500 XP)',
                cost: 300,
                desc: 'Grants +3,500 XP and +250 Grind Credits to leap across Vortex Rank tiers.',
                icon: <Layers className="w-4 h-4" />,
              },
              {
                id: 'skip_pack_3' as P2WBundleId,
                title: 'Quest Skip Pack (+3 Tokens)',
                cost: 150,
                desc: 'Adds 3 Quest Skip Tokens usable to instant-clear any Daily or Focus quest on your board.',
                icon: <FastForward className="w-4 h-4" />,
              },
              {
                id: 'attr_pack_5' as P2WBundleId,
                title: 'Grandmaster Attribute Kit (+5 Pts)',
                cost: 200,
                desc: 'Adds +5 unspent Attribute Points, +2 Streak Shields (max 3), and +100 Grind Credits.',
                icon: <Shield className="w-4 h-4" />,
              },
            ] as const
          ).map((pack) => {
            const canAfford = profile.stars >= pack.cost;
            return (
              <div
                key={pack.id}
                className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-amber-400 mb-1">
                    <span>⭐️ {pack.cost} Stars</span>
                    {pack.icon}
                  </div>
                  <h4 className="font-bold text-sm text-white">{pack.title}</h4>
                  <p className="text-xs text-zinc-400 mt-1">{pack.desc}</p>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleBundlePurchase(pack.id, pack.cost)}
                  className={`w-full py-2 rounded-lg text-xs font-bold border transition-colors ${
                    canAfford
                      ? 'bg-zinc-900 hover:bg-zinc-800 border-amber-500/40 text-amber-300'
                      : 'bg-zinc-900/50 text-zinc-600 border-zinc-800 cursor-not-allowed'
                  }`}
                >
                  {canAfford
                    ? `Claim for ⭐️ ${pack.cost} Stars`
                    : `Need ${(pack.cost - profile.stars).toLocaleString()} More Stars`}
                </button>
              </div>
            );
          })}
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
