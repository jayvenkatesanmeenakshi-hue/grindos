import * as React from 'react';
import { ExternalLink, Globe, RefreshCw } from 'lucide-react';
import { CrossNodeActivity, EcosystemUserDoc } from '../types/ecosystem';

interface EcosystemTabProps {
  profile: EcosystemUserDoc;
  crossNode: CrossNodeActivity;
  refreshing: boolean;
  onRefreshCrossNode: () => Promise<void>;
}

const KNOWN_NODES = [
  {
    id: 'StarVortexAI',
    aliases: ['StarVortexAI', 'Mainframe', 'CommandDeck'],
    name: 'StarVortexAI Mainframe',
    role: 'Central Ecosystem Hub',
    url: 'https://starvortexai.com',
    description: 'Unified command center displaying your cross-node activity and Vortex Rank.',
  },
  {
    id: 'Passport',
    aliases: ['Passport'],
    name: 'Passport',
    role: 'Identity Node',
    url: 'https://passport.starvortexai.com',
    description: 'Central single sign-on provider managing your StarVortexAI credentials.',
  },
  {
    id: 'GrindOS',
    aliases: ['GrindOS'],
    name: 'GrindOS',
    role: 'Productivity & Progression Node',
    url: 'https://grindos.starvortexai.com',
    description: 'Primary manager for XP, Levels, Vortex Rank, habits, and core attributes.',
  },
  {
    id: 'FireInk',
    aliases: ['FireInk'],
    name: 'FireInk',
    role: 'Narrative Node',
    url: 'https://fireink.starvortexai.com',
    description: 'Creative writing and story architecture workspace.',
  },
  {
    id: 'ExplainerX',
    aliases: ['ExplainerX'],
    name: 'ExplainerX',
    role: 'Knowledge Node',
    url: 'https://explainerx.starvortexai.com',
    description: 'Structured concept synthesis and deep knowledge exploration.',
  },
  {
    id: 'Chronos',
    aliases: ['Chronos'],
    name: 'Chronos',
    role: 'Temporal Node',
    url: 'https://chronos.starvortexai.com',
    description: 'Time tracking, scheduling, and focus timeline intelligence.',
  },
];

export function EcosystemTab({
  profile,
  crossNode,
  refreshing,
  onRefreshCrossNode,
}: EcosystemTabProps) {
  const appsUsed = Array.from(new Set([...(profile.appsUsed || []), 'GrindOS']));
  const knownAliasSet = new Set(KNOWN_NODES.flatMap((n) => n.aliases.map((a) => a.toLowerCase())));
  const extraNodes = appsUsed.filter((app) => !knownAliasSet.has(app.toLowerCase()));

  return (
    <div className="space-y-8">
      {/* Header Summary */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-400" />
            Neural Profile Overview
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Activated StarVortexAI nodes synced with your shared identity ({profile.uid}).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={refreshing}
            onClick={onRefreshCrossNode}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh Node Data'}
          </button>
          <a
            href="https://starvortexai.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            Open Mainframe
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* Connected Node Activity */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">FireInk Activity</h3>
              <p className="text-xs text-slate-400">Narrative Node Telemetry</p>
            </div>
            <span
              className={`text-xs font-medium ${
                crossNode.fireink.available ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {crossNode.fireink.available ? 'Synced' : 'Not activated yet'}
            </span>
          </div>

          {crossNode.fireink.available ? (
            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-800/80">
              <div>
                <p className="text-xs text-slate-400">Words Written</p>
                <p className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                  {(crossNode.fireink.wordsWritten ?? 0).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Stories</p>
                <p className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                  {crossNode.fireink.storiesCount ?? 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Chapters</p>
                <p className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                  {crossNode.fireink.chaptersCount ?? 0}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-slate-800/80">
              No FireInk narrative stats detected yet for this account. Launch FireInk with your Passport identity to begin syncing creative output.
            </p>
          )}
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Chronos Activity</h3>
              <p className="text-xs text-slate-400">Temporal Node Telemetry</p>
            </div>
            <span
              className={`text-xs font-medium ${
                crossNode.chronos.available ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {crossNode.chronos.available ? 'Synced' : 'Not activated yet'}
            </span>
          </div>

          {crossNode.chronos.available ? (
            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-800/80">
              <div>
                <p className="text-xs text-slate-400">Focus Minutes</p>
                <p className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                  {(crossNode.chronos.focusMinutes ?? 0).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Sessions</p>
                <p className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                  {crossNode.chronos.sessionsCompleted ?? 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Node Streak</p>
                <p className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                  {crossNode.chronos.streak ?? 0}d
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-slate-800/80">
              No Chronos temporal progress detected yet for this account. Launch Chronos with your Passport identity to track focus timelines.
            </p>
          )}
        </div>
      </section>

      {/* Directory of Ecosystem Nodes */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-5">
        <h3 className="text-base font-semibold text-white">StarVortexAI Nodes</h3>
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
                className="p-4 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-white">{node.name}</span>
                    <span
                      className={`text-xs font-medium ${
                        activated ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {activated ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-blue-400 mb-2">{node.role}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{node.description}</p>
                </div>

                <a
                  href={node.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-blue-400 transition-colors"
                >
                  Visit {node.name}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}

          {extraNodes.map((extra) => (
            <div
              key={extra}
              className="p-4 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold text-white">{extra}</span>
                  <span className="text-xs font-medium text-emerald-400">Active</span>
                </div>
                <p className="text-xs text-blue-400 mb-2">Connected Ecosystem Node</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Detected via your shared StarVortexAI profile activation list.
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
