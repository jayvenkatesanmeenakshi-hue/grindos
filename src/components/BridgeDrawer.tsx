import * as React from 'react';
import { useState } from 'react';
import { Check, Copy, Link2, Sparkles, X, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { CoreAttributeKey, EcosystemUserDoc } from '../types/ecosystem';
import { CORE_ATTRIBUTES } from '../services/progressionEngine';

interface BridgeDrawerProps {
  open: boolean;
  profile: EcosystemUserDoc;
  onClose: () => void;
  onSimulateBridgeEvent: (input: {
    sourceApp: string;
    category: CoreAttributeKey;
    baseXp: number;
    label: string;
  }) => Promise<void>;
}

const NODE_PRESETS = ['FireInk', 'Chronos', 'ExplainerX', 'CustomNode'] as const;

export function BridgeDrawer({
  open,
  profile,
  onClose,
  onSimulateBridgeEvent,
}: BridgeDrawerProps) {
  const [targetApp, setTargetApp] = useState<string>('FireInk');
  const [copied, setCopied] = useState(false);

  const [simApp, setSimApp] = useState('FireInk');
  const [simCategory, setSimCategory] = useState<CoreAttributeKey>('creation');
  const [simXp, setSimXp] = useState(250);
  const [simLabel, setSimLabel] = useState('Completed 1,000 words in FireInk');
  const [simulating, setSimulating] = useState(false);

  if (!open) return null;

  const integrationPrompt = `Connect this StarVortexAI app (${targetApp}) to GrindOS using the shared Passport UID and Firestore database (ai-studio-b01f7cc1-a387-4e70-ac1f-092def9e2753). Whenever a signed-in user completes a meaningful action, update /users/\${uid} using setDoc(..., { merge: true }) with arrayUnion on externalXpQueue:
{
  id: "${targetApp.toLowerCase()}_" + Date.now(),
  sourceApp: "${targetApp}",
  category: "creation", // "knowledge" | "skill" | "relationships" | "creation" | "discipline"
  baseXp: 150,
  grindCredits: 25,
  label: "Completed milestone in ${targetApp}",
  createdAt: Date.now()
}
Always include uid and email on /users/\${uid} merge writes. GrindOS listens in real time, applies Sector/Streak/Pass multipliers, updates XP/Level/Rank/Stats/Grind Credits, and clears externalXpQueue automatically.`;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(integrationPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulating(true);
    try {
      await onSimulateBridgeEvent({
        sourceApp: simApp,
        category: simCategory,
        baseXp: Math.max(25, Math.min(2500, Number(simXp) || 150)),
        label: simLabel.trim() || `Synced activity from ${simApp}`,
      });
    } finally {
      setSimulating(false);
    }
  };

  const appsUsed = Array.from(new Set([...(profile.appsUsed || []), 'GrindOS']));

  return (
    <div
      className="fixed inset-0 z-[120] flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-zinc-950 border-l border-zinc-800 h-full overflow-y-auto p-6 space-y-6"
      >
        <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-blue-500" />
            <div>
              <h2 className="text-lg font-bold text-white">Ecosystem Bridge</h2>
              <p className="text-[11px] font-mono text-zinc-500">
                Zero-backend Passport XP Queue (/users/uid → externalXpQueue)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Bridge Drawer"
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Node Status */}
        <section className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">
            Connected StarVortexAI Nodes
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {['Passport', 'GrindOS', 'FireInk', 'Chronos', 'ExplainerX', 'StarVortexAI'].map(
              (node) => {
                const active =
                  node === 'Passport' ||
                  node === 'GrindOS' ||
                  appsUsed.some((a) => a.toLowerCase() === node.toLowerCase());
                return (
                  <div
                    key={node}
                    className="p-3 rounded-xl bg-zinc-900/40 border border-zinc-800 flex items-center justify-between text-xs"
                  >
                    <span className="font-bold text-white">{node}</span>
                    <span
                      className={`text-[10px] font-mono uppercase ${
                        active ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    >
                      {active ? 'Synced' : 'Standby'}
                    </span>
                  </div>
                );
              }
            )}
          </div>
        </section>

        {/* 1-Click Integration Prompt */}
        <section className="space-y-3 pt-4 border-t border-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">
              1-Click Integration Prompt
            </h3>
            <select
              value={targetApp}
              onChange={(e) => setTargetApp(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-white"
            >
              {NODE_PRESETS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <pre className="p-3 rounded-xl bg-black border border-zinc-800 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
            {integrationPrompt}
          </pre>

          <button
            type="button"
            onClick={handleCopyPrompt}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied Integration Prompt!' : `Copy ${targetApp} Integration Prompt`}
          </button>
        </section>

        {/* Simulate / Test External Bridge Queue */}
        <section className="space-y-3 pt-4 border-t border-zinc-900">
          <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Test Live externalXpQueue Bridge
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Appends a real event to <code className="text-blue-400">externalXpQueue</code> on your{' '}
            <code className="text-blue-400">/users/{profile.uid}</code> doc. GrindOS processes it in
            real time via <code className="text-blue-400">onSnapshot</code> and clears the queue.
          </p>

          <form onSubmit={handleSimulate} className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <select
                value={simApp}
                onChange={(e) => setSimApp(e.target.value)}
                className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-white"
              >
                <option value="FireInk">FireInk</option>
                <option value="Chronos">Chronos</option>
                <option value="ExplainerX">ExplainerX</option>
              </select>
              <select
                value={simCategory}
                onChange={(e) => setSimCategory(e.target.value as CoreAttributeKey)}
                className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-white"
              >
                {CORE_ATTRIBUTES.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={25}
                max={2500}
                value={simXp}
                onChange={(e) => setSimXp(parseInt(e.target.value, 10) || 150)}
                className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono"
              />
            </div>

            <input
              type="text"
              maxLength={120}
              value={simLabel}
              onChange={(e) => setSimLabel(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white"
            />

            <button
              type="submit"
              disabled={simulating}
              className="w-full py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              {simulating ? 'Sending Event...' : `Send Bridge Event from ${simApp}`}
            </button>
          </form>
        </section>
      </motion.aside>
    </div>
  );
}
