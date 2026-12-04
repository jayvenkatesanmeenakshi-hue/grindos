import * as React from 'react';
import { Flame, Shield, Sparkles, UserCheck, UserPlus, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { PublicProfile } from '../types/ecosystem';
import {
  CORE_ATTRIBUTES,
  computeLevelProgress,
  getSectorTierForLevel,
} from '../services/progressionEngine';

interface OperativeProfileModalProps {
  operative: PublicProfile | null;
  currentUid: string;
  isFollowing: boolean;
  onToggleFollow: (targetUid: string) => void;
  onClose: () => void;
}

const AURA_STYLES: Record<string, string> = {
  indigo: 'border-indigo-500/70 shadow-[0_0_30px_rgba(99,102,241,0.35)]',
  emerald: 'border-emerald-500/70 shadow-[0_0_30px_rgba(16,185,129,0.35)]',
  amber: 'border-amber-500/70 shadow-[0_0_30px_rgba(245,158,11,0.35)]',
  rose: 'border-rose-500/70 shadow-[0_0_30px_rgba(244,63,94,0.35)]',
  cyan: 'border-cyan-500/70 shadow-[0_0_30px_rgba(6,182,212,0.35)]',
};

export function OperativeProfileModal({
  operative,
  currentUid,
  isFollowing,
  onToggleFollow,
  onClose,
}: OperativeProfileModalProps) {
  if (!operative) return null;

  const isSelf = operative.uid === currentUid;
  const levelProgress = computeLevelProgress(operative.xp);
  const sector = getSectorTierForLevel(operative.level);
  const auraClass = operative.hasVip
    ? AURA_STYLES[operative.vipAura || 'indigo'] || AURA_STYLES.indigo
    : 'border-zinc-800';

  const radarData = CORE_ATTRIBUTES.map((attr) => ({
    subject: attr.label,
    A: Math.min(100, operative.stats[attr.key] || 0),
    raw: operative.stats[attr.key] || 0,
    fullMark: 100,
  }));

  const initials = (operative.displayName || 'OP').slice(0, 2).toUpperCase();

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`bg-zinc-950 border ${auraClass} rounded-2xl w-full max-w-2xl p-6 sm:p-8 space-y-6 my-8`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              {operative.photoURL ? (
                <img
                  src={operative.photoURL}
                  alt={operative.displayName}
                  referrerPolicy="no-referrer"
                  className={`w-16 h-16 rounded-xl object-cover border ${
                    operative.hasVip ? 'border-amber-400' : 'border-zinc-700'
                  }`}
                />
              ) : (
                <div
                  className={`w-16 h-16 rounded-xl bg-zinc-900 border flex items-center justify-center text-lg font-black text-blue-400 ${
                    operative.hasVip ? 'border-amber-400' : 'border-zinc-800'
                  }`}
                >
                  {initials}
                </div>
              )}
              {operative.hasVip && (
                <span
                  title="Vortex VIP Nether Star"
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-500 text-black flex items-center justify-center shadow-lg"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-400">
                <span className="text-blue-400 font-bold uppercase">{operative.rank}</span>
                <span aria-hidden="true">·</span>
                <span>{operative.activeTitle}</span>
                <span aria-hidden="true">·</span>
                <span className={operative.isPassHolder ? 'text-amber-400' : 'text-emerald-400'}>
                  {operative.isPassHolder ? 'StarVortex Pass' : 'F2P Pure'}
                </span>
              </div>
              <h2 className="text-xl font-black tracking-tight text-white truncate mt-0.5">
                {operative.displayName}
              </h2>
              {operative.bio && (
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{operative.bio}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isSelf && (
              <button
                type="button"
                onClick={() => onToggleFollow(operative.uid)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  isFollowing
                    ? 'bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    Follow
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Profile"
              className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Level, XP & Streak */}
        <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex items-center gap-2 text-white font-bold">
              <span>Level {operative.level}</span>
              <span className="text-zinc-500">·</span>
              <span className="text-blue-400">
                {sector.sector} ({sector.multiplier}x)
              </span>
            </div>
            <div className="flex items-center gap-3 tabular-nums">
              <span className="flex items-center gap-1 text-orange-400">
                <Flame className="w-3.5 h-3.5" />
                {operative.streak}d Streak
              </span>
              <span className="text-zinc-400">{operative.xp.toLocaleString()} XP</span>
            </div>
          </div>

          <div className="h-3 w-full bg-zinc-900 border border-zinc-800 rounded-full overflow-hidden">
            <div
              style={{ width: `${levelProgress.percent}%` }}
              className="h-full bg-gradient-to-r from-blue-500 to-purple-600"
            />
          </div>
        </div>

        {/* 5 Core Attributes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="h-52 w-full min-w-0">
            <ResponsiveContainer width="100%" height={208} minWidth={180}>
              <RadarChart cx="50%" cy="50%" outerRadius="78%" data={radarData}>
                <PolarGrid stroke="#27272a" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#71717a', fontSize: 10 }} />
                <Radar
                  name="Stats"
                  dataKey="A"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.35}
                  isAnimationActive={false}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5">
            {radarData.map((stat) => (
              <div key={stat.subject} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-400 uppercase">{stat.subject}</span>
                  <span className="text-white font-bold tabular-nums">{stat.raw}</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, stat.raw)}%` }}
                    className="h-full bg-blue-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Titles & Ecosystem Nodes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-900 text-xs">
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              Unlocked Titles ({operative.titles.length}) · {operative.achievements} Achievements
            </p>
            <p className="text-zinc-300 leading-relaxed">
              {operative.titles.length > 0 ? operative.titles.join(' · ') : operative.rank}
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 flex items-center gap-1">
              <Shield className="w-3 h-3 text-blue-400" />
              Active Ecosystem Nodes
            </p>
            <p className="text-zinc-300 leading-relaxed">
              {(operative.appsUsed || ['GrindOS']).join(' · ')}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
