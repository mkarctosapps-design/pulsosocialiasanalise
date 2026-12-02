import React, { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Globe, Smartphone, Terminal } from 'lucide-react';
import type {
  ChannelAnalysisResult,
  GeneratedScriptResult,
  HealthStatus,
  ModelOption,
} from '../types/studio.ts';
import { buildPlaywrightAutomationScript } from '../utils/channelLogic.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface AutomationViewProps {
  analysis: ChannelAnalysisResult | null;
  script: GeneratedScriptResult | null;
  health: HealthStatus;
}

const DEFAULT_AI_TOOLS = [
  { name: 'Ideogram', url: 'https://ideogram.ai', freePlan: 'Créditos diários gratuitos' },
  { name: 'Leonardo AI', url: 'https://leonardo.ai', freePlan: 'Tokens diários gratuitos' },
  { name: 'Bing Image Creator', url: 'https://www.bing.com/images/create', freePlan: 'Gratuito com conta Microsoft' },
];

export const AutomationView: React.FC<AutomationViewProps> = ({
  analysis,
  script,
  health,
}) => {
  const aiToolsList = analysis?.cloneBlueprint.recommendedAITools.length
    ? analysis.cloneBlueprint.recommendedAITools
    : DEFAULT_AI_TOOLS;

  const [selectedAiToolUrl, setSelectedAiToolUrl] = useState(aiToolsList[0]?.url || 'https://ideogram.ai');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const primaryTitle = script?.titleOptions[0]?.title || script?.topic || 'Título do vídeo';
  const automationScript = buildPlaywrightAutomationScript({
    channelName: analysis?.channelName || 'Meu Canal',
    title: primaryTitle,
    description: script?.description || 'Descrição do vídeo',
    tags: script?.tags || ['youtube'],
    avatarPrompt: analysis?.cloneBlueprint.avatarPrompt || 'Minimalist studio portrait for YouTube channel avatar',
    aiToolUrl: selectedAiToolUrl,
  });

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportFullBundle = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      channelAnalysis: analysis,
      generatedScript: script,
    };
    downloadFile('pulso-studio-projeto.json', JSON.stringify(bundle, null, 2), 'application/json');
  };

  return (
    <div className="space-y-8">
      {/* Real Server Integration Status */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Integrações Conectadas no Servidor</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs font-semibold text-slate-500">Gemini API + Busca Google</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {health.geminiConfigured ? 'Configurada (GEMINI_API_KEY)' : 'Não configurada'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs font-semibold text-slate-500">YouTube Data API v3</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {health.youtubeApiConfigured ? 'Configurada (YOUTUBE_API_KEY)' : 'Opcional (usando Busca Web)'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs font-semibold text-slate-500">OpenRouter</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {health.openRouterConfigured ? 'Configurada (OPENROUTER_API_KEY)' : 'Opcional (via variável de ambiente)'}
            </p>
          </div>
        </div>
      </section>

      {/* Multi-Tab Browser Automation Agent */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Agente Local de Automação Multi-Abas
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Navegadores isolam abas de terceiros por segurança; use este script Node + Playwright para abrir YouTube Studio, gerador de imagens e Google Trends no seu computador com os dados atuais.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadFile('agente-pulso.mjs', automationScript, 'text/javascript')}
              className="studio-gradient-bg inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Baixar Agente (.mjs)
            </button>
            <button
              type="button"
              onClick={exportFullBundle}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Exportar JSON
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div>
              <label htmlFor="ai-tab-select" className="block text-xs font-semibold text-slate-700">
                Aba de IA para abrir junto com o YouTube Studio
              </label>
              <select
                id="ai-tab-select"
                value={selectedAiToolUrl}
                onChange={(e) => setSelectedAiToolUrl(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {aiToolsList.map((t) => (
                  <option key={t.name} value={t.url}>
                    {t.name} ({t.freePlan})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-900">Atalhos diretos</p>
              <div className="mt-3 grid grid-cols-1 gap-2">
                <a
                  href="https://studio.youtube.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span>1. Abrir YouTube Studio</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </a>
                <a
                  href={selectedAiToolUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span>2. Abrir Gerador de Imagem IA</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </a>
                <a
                  href="https://trends.google.com/trends/explore?geo=BR"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span>3. Abrir Google Trends Brasil</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-center justify-between pb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                Script Playwright gerado
              </span>
              <button
                type="button"
                onClick={() => copyText('agent-code', automationScript)}
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                {copiedKey === 'agent-code' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar Código
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {automationScript}
            </pre>
          </div>
        </div>
      </section>



      {/* Netlify Deploy & Android APK Packaging */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-slate-800" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-slate-900">Deploy no Netlify</h3>
          </div>
          <ol className="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
            <li>
              <strong className="text-slate-900">1. Build:</strong> <span className="font-mono">npm run build</span> · Diretório publicado: <span className="font-mono">dist</span>
            </li>
            <li>
              <strong className="text-slate-900">2. Variáveis de ambiente no Netlify:</strong> <span className="font-mono">GEMINI_API_KEY</span>, <span className="font-mono">YOUTUBE_API_KEY</span> (opcional) e <span className="font-mono">OPENROUTER_API_KEY</span> (opcional).
            </li>
            <li>
              <strong className="text-slate-900">3. Funções Serverless:</strong> configuradas em <span className="font-mono">netlify.toml</span> e <span className="font-mono">netlify/functions/api.ts</span>.
            </li>
          </ol>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-slate-800" aria-hidden="true" />
              <h3 className="text-lg font-semibold text-slate-900">PWA &amp; APK Android</h3>
            </div>
            <PWAInstallButton />
          </div>
          <ol className="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
            <li>
              <strong className="text-slate-900">Via PWABuilder:</strong> publique no Netlify, insira sua URL em <span className="font-mono">pwabuilder.com</span> e gere o pacote Android APK.
            </li>
            <li>
              <strong className="text-slate-900">Via Capacitor:</strong> use <span className="font-mono">capacitor.config.ts</span> já configurado com <span className="font-mono">npx cap add android</span>.
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
};
