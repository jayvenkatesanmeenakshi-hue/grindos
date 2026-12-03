import * as React from 'react';
import { ExternalLink, Layers, RefreshCw } from 'lucide-react';
import { CrossNodeActivity, EcosystemUserDoc } from '../types/ecosystem';

interface EcosystemTabProps {
  profile: EcosystemUserDoc;
  crossNode: CrossNodeActivity;
  refreshing: boolean;
  onRefreshCrossNode: () => Promise<void>;
  onOpenBridge?: () => void;
}

const KNOWN_NODES = [
  {
    id: 'StarVortexAI',
    aliases: ['StarVortexAI', 'Mainframe', 'CommandDeck'],
    name: 'StarVortexAI Mainframe',
    role: 'Central Hub',
    url: 'https://starvortexai.com',
    description: 'Command center aggregating your active nodes, XP, and Vortex Rank.',
  },
  {
    id: 'Passport',
    aliases: ['Passport'],
    name: 'Passport',
    role: 'Identity Node',
    url: 'https://passport.starvortexai.com',
    description: 'Central SSO identity provider across all StarVortexAI applications.',
  },
  {
    id: 'GrindOS',
    aliases: ['GrindOS'],
    name: 'GrindOS',
    role: 'Productivity & Progression Node',
    url: 'https://grindos.starvortexai.com',
    description: 'Primary RPG progression manager for XP, Levels, Rank, and Attributes.',
  },
  {
    id: 'FireInk',
    aliases: ['FireInk'],
    name: 'FireInk',
    role: 'Narrative Node',
    url: 'https://fireink.starvortexai.com',
    description: 'Storytelling and creative writing workspace.',
  },
  {
    id: 'ExplainerX',
    aliases: ['ExplainerX'],
    name: 'ExplainerX',
    role: 'Knowledge Node',
    url: 'https://explainerx.starvortexai.com',
    description: 'Concept mastery and visual knowledge synthesis.',
  },
  {
    id: 'Chronos',
    aliases: ['Chronos'],
    name: 'Chronos',
    role: 'Temporal Node',
    url: 'https://chronos.starvortexai.com',
    description: 'Time blocks, focus sessions, and temporal productivity tracking.',
  },
];

export function EcosystemTab({
  profile,
  crossNode,
  refreshing,
  onRefreshCrossNode,
  onOpenBridge,
}: EcosystemTabProps) {
  const appsUsed = Array.from(new Set([...(profile.appsUsed || []), 'GrindOS']));
  const knownAliasSet = new Set(KNOWN_NODES.flatMap((n) => n.aliases.map((a) => a.toLowerCase())));
  const extraNodes = appsUsed.filter((app) => !knownAliasSet.has(app.toLowerCase()));

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden flex flex-wrap items-center justify-between gap-4">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
        <div>
          <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            Neural Profile Overview
          </h2>
          <p className="text-xs font-mono text-zinc-500 mt-1">
            Connected StarVortexAI nodes for {profile.displayName || profile.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onOpenBridge && (
            <button
              type="button"
              onClick={onOpenBridge}
              className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-blue-500/40 text-blue-300 text-xs font-bold rounded-lg transition-colors"
            >
              Open Ecosystem Bridge
            </button>
          )}
          <button
            type="button"
            disabled={refreshing}
            onClick={onRefreshCrossNode}
            className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Syncing...' : 'Refresh Sync'}
          </button>
          <a
            href="https://starvortexai.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1.5"
          >
            Mainframe Hub
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* Optional Cross-Node Telemetry */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden space-y-4">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white">FireInk Node</h3>
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                Narrative Telemetry
              </p>
            </div>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${
                crossNode.fireink.available
                  ? 'text-emerald-400 border-emerald-900/50 bg-emerald-950/30'
                  : 'text-zinc-500 border-zinc-800 bg-zinc-900'
              }`}
            >
              {crossNode.fireink.available ? 'Synced' : 'Not Used Yet'}
            </span>
          </div>

          {crossNode.fireink.available ? (
            <div className="grid grid-cols-3 gap-4 pt-3 border-t border-zinc-900">
              <div>
                <p className="text-[10px] font-mono text-zinc-500 uppercase">Words</p>
                <p className="text-xl font-black text-white tabular-nums mt-0.5">
                  {(crossNode.fireink.wordsWritten ?? 0).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-mono text-zinc-500 uppercase">Stories</p>
                <p className="text-xl font-black text-white tabular-nums mt-0.5">
                  {crossNode.fireink.storiesCount ?? 0}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-mono text-zinc-500 uppercase">Chapters</p>
                <p className="text-xl font-black text-white tabular-nums mt-0.5">
                  {crossNode.fireink.chaptersCount ?? 0}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 pt-2 border-t border-zinc-900 leading-relaxed">
              No FireInk narrative stats detected yet. Open FireInk with Passport to link your writing output.
            </p>
          )}
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden space-y-4">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white">Chronos Node</h3>
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                Temporal Telemetry
              </p>
            </div>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${
                crossNode.chronos.available
                  ? 'text-emerald-400 border-emerald-900/50 bg-emerald-950/30'
                  : 'text-zinc-500 border-zinc-800 bg-zinc-900'
              }`}
            >
              {crossNode.chronos.available ? 'Synced' : 'Not Used Yet'}
            </span>
          </div>

          {crossNode.chronos.available ? (
            <div className="grid grid-cols-3 gap-4 pt-3 border-t border-zinc-900">
              <div>
                <p className="text-[10px] font-mono text-zinc-500 uppercase">Focus Min</p>
                <p className="text-xl font-black text-white tabular-nums mt-0.5">
                  {(crossNode.chronos.focusMinutes ?? 0).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-mono text-zinc-500 uppercase">Sessions</p>
                <p className="text-xl font-black text-white tabular-nums mt-0.5">
                  {crossNode.chronos.sessionsCompleted ?? 0}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-mono text-zinc-500 uppercase">Streak</p>
                <p className="text-xl font-black text-white tabular-nums mt-0.5">
                  {crossNode.chronos.streak ?? 0}d
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 pt-2 border-t border-zinc-900 leading-relaxed">
              No Chronos focus timeline data detected yet. Launch Chronos with Passport to track temporal sessions.
            </p>
          )}
        </div>
      </section>

      {/* Nodes Directory */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden space-y-5">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">
            Ecosystem Nodes
          </h3>
          <div className="h-[1px] flex-1 ml-4 bg-zinc-800" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {KNOWN_NODES.map((node) => {
            const activated =
              node.id === 'GrindOS' ||
              node.id === 'Passport' ||
              appsUsed.some((app) =>
                node.aliases.some((alias) => alias.toLowerCase() === app.toLowerCase())
              );
            return (
              <div
                key={node.id}
                className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-4 hover:border-zinc-700 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-white">{node.name}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${
                        activated
                          ? 'text-emerald-400 border-emerald-900/50 bg-emerald-950/30'
                          : 'text-zinc-500 border-zinc-800 bg-zinc-900'
                      }`}
                    >
                      {activated ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-blue-400 mb-2">
                    {node.role}
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed">{node.description}</p>
                </div>

                <a
                  href={node.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-300 hover:text-blue-400 transition-colors"
                >
                  Open {node.name}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}

          {extraNodes.map((extra) => (
            <div
              key={extra}
              className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-white">{extra}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded border uppercase text-emerald-400 border-emerald-900/50 bg-emerald-950/30">
                    Active
                  </span>
                </div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-blue-400 mb-2">
                  Connected Node
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Activated in your shared StarVortexAI profile.
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
