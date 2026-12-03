import * as React from 'react';
import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  RotateCcw,
  Shield,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { EcosystemUserDoc, GrindOSPreferences, PassFlags } from '../types/ecosystem';

interface ArmoryTabProps {
  profile: EcosystemUserDoc;
  preferences: GrindOSPreferences;
  onBuyShardItem: (
    itemId: 'boost_30m' | 'boost_1h' | 'streak_shield' | 'mystery_crate' | 'respec_token'
  ) => Promise<{ ok: boolean; message: string }>;
  onTogglePass: (passKey: keyof PassFlags) => Promise<void>;
  onBuyBundle: (bundleId: 'xp_pack_1000' | 'skip_pack_2') => Promise<void>;
  onUpdateVipAura: (aura: GrindOSPreferences['vipAura']) => Promise<void>;
}

export function ArmoryTab({
  profile,
  preferences,
  onBuyShardItem,
  onTogglePass,
  onBuyBundle,
  onUpdateVipAura,
}: ArmoryTabProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const boostRemainingSec =
    preferences.xpBoostExpiresAt && preferences.xpBoostExpiresAt > nowMs
      ? Math.ceil((preferences.xpBoostExpiresAt - nowMs) / 1000)
      : 0;
  const boostMin = String(Math.floor(boostRemainingSec / 60)).padStart(2, '0');
  const boostSec = String(boostRemainingSec % 60).padStart(2, '0');

  const handleShardPurchase = async (
    itemId: 'boost_30m' | 'boost_1h' | 'streak_shield' | 'mystery_crate' | 'respec_token'
  ) => {
    const res = await onBuyShardItem(itemId);
    setNotice(res.message);
  };

  const F2P_ITEMS = [
    {
      id: 'boost_30m' as const,
      name: '2x XP Boost (30m)',
      cost: 120,
      desc: 'Doubles all quest, habit, focus, and bridge XP earned for 30 minutes.',
      icon: <Zap className="w-5 h-5 text-blue-400" />,
    },
    {
      id: 'boost_1h' as const,
      name: '2x XP Boost (1h)',
      cost: 220,
      desc: 'Full hour of 2x XP acceleration for deep focus marathons or boss clears.',
      icon: <Flame className="w-5 h-5 text-orange-400" />,
    },
    {
      id: 'streak_shield' as const,
      name: 'Streak Shield (+1)',
      cost: 150,
      desc: 'Protects your active daily streak across missed exam or tournament days (max 3).',
      icon: <Shield className="w-5 h-5 text-amber-400" />,
    },
    {
      id: 'mystery_crate' as const,
      name: 'Mystery Title Crate',
      cost: 180,
      desc: 'Unlocks a random rare cosmetic Title directly onto your StarVortexAI Passport.',
      icon: <Gift className="w-5 h-5 text-purple-400" />,
    },
    {
      id: 'respec_token' as const,
      name: 'Attribute Respec Token',
      cost: 250,
      desc: 'Refunds all spent Attribute points back into unspent points to rebuild your class.',
      icon: <RotateCcw className="w-5 h-5 text-emerald-400" />,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Wallet & Active Boost Status */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
            GrindOS Armory & Dual Economy
          </p>
          <div className="flex flex-wrap items-baseline gap-4">
            <h2 className="text-3xl font-black tracking-tight text-white tabular-nums">
              {profile.shards.toLocaleString()}{' '}
              <span className="text-sm font-mono text-purple-400 uppercase">Vortex Shards</span>
            </h2>
            <span className="text-xs font-mono text-zinc-400 tabular-nums">
              Skip Tokens: {preferences.questSkipTokens} · Shields: {preferences.streakShields}/3
            </span>
          </div>
        </div>

        <div className="text-right space-y-1">
          {boostRemainingSec > 0 ? (
            <p className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
              2x XP Boost Active: {boostMin}:{boostSec}
            </p>
          ) : (
            <p className="text-xs font-mono text-zinc-500">No temporary boost active</p>
          )}
          <p className="text-[11px] font-mono text-zinc-400">
            Status:{' '}
            <span className={profile.passes?.vip || profile.passes?.doubleXp || profile.passes?.statSurge ? 'text-amber-400' : 'text-emerald-400'}>
              {profile.passes?.vip || profile.passes?.doubleXp || profile.passes?.statSurge
                ? 'StarVortex Pass Holder'
                : 'F2P Pure'}
            </span>
          </p>
        </div>
      </section>

      {notice && (
        <div className="bg-zinc-950 border border-blue-500/40 rounded-xl px-4 py-3 text-xs font-mono text-blue-300">
          {notice}
        </div>
      )}

      {/* F2P Shard Shop */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              F2P Shard Armory
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              100% earnable via quests, daily habits, streak milestones, and ecosystem bridge syncs.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {F2P_ITEMS.map((item) => {
            const canAfford = profile.shards >= item.cost;
            return (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    {item.icon}
                    <span className="text-xs font-mono font-bold text-purple-400 tabular-nums">
                      {item.cost} Shards
                    </span>
                  </div>
                  <h4 className="font-bold text-white">{item.name}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleShardPurchase(item.id)}
                  className="w-full py-2.5 rounded-lg text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white disabled:bg-zinc-900 disabled:text-zinc-600 disabled:border disabled:border-zinc-800 transition-colors"
                >
                  {canAfford ? `Unlock (${item.cost} Shards)` : `Need ${item.cost - profile.shards} More`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* P2W Gamepass Store */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400" />
              StarVortex Gamepasses & Boost Bundles
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Sandbox pass toggles let you test P2W perks immediately; leaderboard retains an F2P Only filter.
            </p>
          </div>
          <span className="text-[10px] font-mono uppercase text-amber-400">
            Payment-Ready / Sandbox Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(
            [
              {
                key: 'doubleXp' as keyof PassFlags,
                title: 'Permanent 2x XP Pass',
                price: '$4.99 / Sandbox',
                desc: 'Permanently doubles all earned XP across quests, habits, focus cycles, and external bridge events.',
              },
              {
                key: 'statSurge' as keyof PassFlags,
                title: '1.5x Mastery / Stat Surge',
                price: '$3.99 / Sandbox',
                desc: 'Accelerates Core Attribute points gained on quests and focus cycles by 1.5x.',
              },
              {
                key: 'vip' as keyof PassFlags,
                title: 'Vortex VIP Pass',
                price: '$7.99 / Sandbox',
                desc: 'Unlocks animated Nether Star avatar frame, custom profile aura, unlimited Quest Breakdown, and private Squad challenges.',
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

        {/* VIP Aura Selector + Bundles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-zinc-900">
          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 space-y-3">
            <h4 className="font-bold text-sm text-white">VIP Profile Aura</h4>
            <p className="text-xs text-zinc-500">
              Displayed on your Operative Profile Card when Vortex VIP is active.
            </p>
            <div className="grid grid-cols-4 gap-2">
              {(['indigo', 'emerald', 'amber', 'rose'] as const).map((aura) => (
                <button
                  key={aura}
                  type="button"
                  disabled={!profile.passes?.vip}
                  onClick={() => onUpdateVipAura(aura)}
                  className={`py-1.5 rounded-lg text-[10px] font-mono uppercase border transition-colors disabled:opacity-40 ${
                    preferences.vipAura === aura
                      ? 'bg-blue-600 border-blue-500 text-white font-bold'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  {aura}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-amber-400 mb-1">
                <span>Instant Bundle</span>
                <TrendingUp className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-white">XP Bundle (+1,000 XP)</h4>
              <p className="text-xs text-zinc-400 mt-1">
                Grants +1,000 XP and +50 Shards immediately to jumpstart Sector climbs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onBuyBundle('xp_pack_1000')}
              className="w-full py-2 rounded-lg text-xs font-bold bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300"
            >
              Claim Demo XP Bundle
            </button>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-amber-400 mb-1">
                <span>Quest Pack</span>
                <Zap className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-white">Quest Skip Pack (+2 Tokens)</h4>
              <p className="text-xs text-zinc-400 mt-1">
                Adds 2 Skip Tokens usable to instant-clear any Daily or Focus quest on your board.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onBuyBundle('skip_pack_2')}
              className="w-full py-2 rounded-lg text-xs font-bold bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300"
            >
              Claim Demo Skip Pack
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
