import React, { useEffect, useState } from 'react';
import {
  Bot,
  Compass,
  FileText,
  Flame,
  Layers,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { AnalyzerView } from './components/AnalyzerView.tsx';
import { AutomationView } from './components/AutomationView.tsx';
import { BlueprintView } from './components/BlueprintView.tsx';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton.tsx';
import { ScriptStudioView } from './components/ScriptStudioView.tsx';
import { TrendRadarView } from './components/TrendRadarView.tsx';
import type {
  ChannelAnalysisResult,
  GeneratedScriptResult,
  HealthStatus,
  StudioTab,
  TrendRadarResult,
} from './types/studio.ts';

const NAV_ITEMS: Array<{ id: StudioTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'analyzer', label: 'Analisador & Busca', shortLabel: 'Analisar', icon: Compass },
  { id: 'blueprint', label: 'Fazer Canal Igual', shortLabel: 'Blueprint', icon: Layers },
  { id: 'scripts', label: 'Roteiro & Edição', shortLabel: 'Roteiros', icon: FileText },
  { id: 'trends', label: 'Radar & Redes', shortLabel: 'Tendências', icon: Flame },
  { id: 'automation', label: 'Automação & APK', shortLabel: 'Automação', icon: Bot },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('analyzer');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [analysis, setAnalysis] = useState<ChannelAnalysisResult | null>(null);
  const [script, setScript] = useState<GeneratedScriptResult | null>(null);
  const [trends, setTrends] = useState<TrendRadarResult | null>(null);
  const [health, setHealth] = useState<HealthStatus>({
    ok: true,
    geminiConfigured: true,
    youtubeApiConfigured: false,
    openRouterConfigured: false,
  });

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: HealthStatus | null) => {
        if (data) {
          setHealth(data);
        }
      })
      .catch(() => {});
  }, []);

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const switchTab = (tab: StudioTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const handleUseTopicInScript = (topic: string) => {
    setScript((prev) => (prev ? { ...prev, topic } : null));
    switchTab('scripts');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div>
          <div className="flex items-center gap-2.5 px-2">
            <span className="studio-gradient-bg flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white shadow-md">
              P
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
                Pulso Studio
              </span>
              <svg className="h-5 w-5 text-rose-600 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
              </svg>
            </div>
          </div>

          <nav aria-label="Menu principal" className="mt-8 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2.5 rounded-lg bg-gradient-to-r from-slate-900 to-indigo-950 p-3 text-white shadow-inner">
            <Sparkles className="h-4 w-4 text-rose-400 shrink-0 animate-pulse" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold tracking-wide text-white">Supercomputador Viral 4.0</p>
              <p className="text-[10px] text-slate-300">100% Ilimitado · Neural Zero-Cost</p>
            </div>
          </div>
          <p className="mt-2.5 px-1 text-xs text-slate-500">
            {analysis ? (
              <>
                Canal ativo: <span className="font-medium text-slate-800">{analysis.handle}</span>
              </>
            ) : (
              'Aguardando canal de referência'
            )}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        {/* Top Bar (strict 3-zone, <=56px mobile) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Abrir navegação"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
            <h1 className="truncate font-display text-base font-semibold text-slate-900 sm:text-lg">
              {activeNav.label}
            </h1>
          </div>

          <div className="hidden items-center gap-2 text-xs text-slate-500 md:flex">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-slate-800">
              {analysis ? analysis.channelName : 'Aguardando Análise'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton onOpenApkGuide={() => switchTab('automation')} />
            <button
              type="button"
              onClick={() => switchTab('scripts')}
              className="studio-gradient-bg rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Novo Roteiro
            </button>
          </div>
        </header>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
            <div className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer ${
                      isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Workspace Viewport */}
        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {activeTab === 'analyzer' && (
            <AnalyzerView
              analysis={analysis}
              youtubeApiConfigured={health.youtubeApiConfigured}
              onAnalysisComplete={(res) => setAnalysis(res)}
              onCreateClone={() => switchTab('blueprint')}
            />
          )}

          {activeTab === 'blueprint' && (
            <BlueprintView
              analysis={analysis}
              onGoToAnalyzer={() => switchTab('analyzer')}
              onGoToScripts={() => switchTab('scripts')}
            />
          )}

          {activeTab === 'scripts' && (
            <ScriptStudioView
              script={script}
              defaultNiche={analysis?.niche || ''}
              referenceChannel={analysis?.channelName || ''}
              onScriptGenerated={(res) => setScript(res)}
            />
          )}

          {activeTab === 'trends' && (
            <TrendRadarView
              trends={trends}
              script={script}
              defaultNiche={analysis?.niche || ''}
              onTrendsUpdated={(res) => setTrends(res)}
              onUseTopicInScript={handleUseTopicInScript}
            />
          )}

          {activeTab === 'automation' && (
            <AutomationView
              analysis={analysis}
              script={script}
              health={health}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav (56px, total sticky 112px <= 15% of 844px) */}
      <nav
        aria-label="Navegação rápida mobile"
        className="fixed bottom-0 left-0 right-0 z-30 flex h-14 items-center justify-around border-t border-slate-200 bg-white px-1 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium cursor-pointer ${
                isActive ? 'text-rose-600' : 'text-slate-500'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
