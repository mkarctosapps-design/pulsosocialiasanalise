import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Loader2 } from 'lucide-react';
import { FREE_BEGINNER_EDITING_TOOLS } from '../data/presets.ts';
import type { GeneratedScriptResult, VideoFormat } from '../types/studio.ts';
import { filterEditingTools, type ToolCategory } from '../utils/channelLogic.ts';

interface ScriptStudioViewProps {
  script: GeneratedScriptResult | null;
  defaultNiche: string;
  referenceChannel: string;
  onScriptGenerated: (result: GeneratedScriptResult) => void;
}

export const ScriptStudioView: React.FC<ScriptStudioViewProps> = ({
  script,
  defaultNiche,
  referenceChannel,
  onScriptGenerated,
}) => {
  const [niche, setNiche] = useState(defaultNiche);
  const [topic, setTopic] = useState(script?.topic || '');
  const [format, setFormat] = useState<VideoFormat>(script?.format || 'long');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toolFilter, setToolFilter] = useState<ToolCategory>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (defaultNiche && !niche) {
      setNiche(defaultNiche);
    }
    if (referenceChannel && defaultNiche && !topic) {
      setTopic(`Como Dominar ${defaultNiche} e Superar o Modelo de ${referenceChannel} em 30 Dias`);
    }
  }, [defaultNiche, referenceChannel, niche, topic]);

  const visibleTools = filterEditingTools(FREE_BEGINNER_EDITING_TOOLS, toolFilter);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!niche.trim() || !topic.trim()) {
      setError('Preencha o nicho e o tema do vídeo para gerar o roteiro.');
      return;
    }

    setError(null);
    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche: niche.trim(),
          topic: topic.trim(),
          format,
          referenceChannel: referenceChannel || undefined,
        }),
      });
      const data = (await res.json()) as GeneratedScriptResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao gerar roteiro.');
      }
      onScriptGenerated(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao gerar roteiro.');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const fullScriptExport = script
    ? script.timeline
        .map(
          (seg) =>
            `[${seg.timecode}] ${seg.section}\nFALA: ${seg.spokenScript}\nVISUAL: ${seg.visualBroll}\nEDIÇÃO: ${seg.editingCue}\nGANCHO: ${seg.retentionHook}`
        )
        .join('\n\n')
    : '';

  return (
    <div className="space-y-8">
      {/* Script Generator Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Estúdio de Roteiros de Alta Retenção
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Informe o nicho e o tema do vídeo para gerar o roteiro cronológico completo, títulos otimizados, descrição SEO e ações de alavancagem.
        </p>

        <form onSubmit={handleGenerate} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-4">
              <label htmlFor="script-niche" className="block text-xs font-semibold text-slate-700">
                Nicho do Canal
              </label>
              <input
                id="script-niche"
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Ex: Tecnologia, Finanças, Mistérios"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="md:col-span-5">
              <div className="flex items-center justify-between">
                <label htmlFor="script-topic" className="block text-xs font-semibold text-slate-700">
                  Tema ou Ideia Central do Vídeo
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const ideas = [
                      `O Segredo Oculto de ${referenceChannel || 'Grandes Canais'} em ${niche || 'Conteúdo'} Exposto`,
                      `Como Fiz ${niche || 'Conteúdo'} do Zero e Superei Canais Milionários`,
                      `A Verdade Incomodativa que Ninguém Te Conta sobre ${niche || 'Crescimento'}`,
                      `O Erro Fatal em ${niche || 'Vídeos'} que Destrói sua Retenção`,
                    ];
                    const randomIdea = ideas[Math.floor(Math.random() * ideas.length)];
                    setTopic(randomIdea);
                  }}
                  className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  ⚡ Gerar Ideia Superior IA
                </button>
              </div>
              <input
                id="script-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex: Como montar um setup de gravação gastando pouco"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="script-format" className="block text-xs font-semibold text-slate-700">
                Formato
              </label>
              <select
                id="script-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as VideoFormat)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="long">Vídeo Longo (8–12 min)</option>
                <option value="documentary">Documentário (12–18 min)</option>
                <option value="shorts">Shorts / Reels (45–60s)</option>
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {referenceChannel ? (
                <>
                  Canal referência ativo: <span className="font-semibold text-slate-700">{referenceChannel}</span>
                </>
              ) : (
                'Defina o nicho e o tema acima para criar um roteiro do zero.'
              )}
            </p>
            <button
              type="submit"
              disabled={isGenerating}
              className="studio-gradient-bg inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Escrevendo Roteiro...
                </>
              ) : (
                'Gerar Roteiro Completo'
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Generated Script OR Clean Empty State */}
      {!script ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
          Nenhum roteiro gerado nesta sessão. Preencha o nicho e o tema acima e clique em <strong>Gerar Roteiro Completo</strong>.
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs text-slate-500">
                  {script.niche} · {script.modelUsed}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">{script.topic}</h3>
              </div>
              <button
                type="button"
                onClick={() => copyText('full-script', fullScriptExport)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                {copiedKey === 'full-script' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Roteiro Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar Roteiro
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 border-b border-slate-100 pb-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Gancho Inicial</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-900">{script.retentionTarget.hookSeconds}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Objetivo Minuto 1</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-900">{script.retentionTarget.firstMinuteGoal}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Sustentação</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-900">{script.retentionTarget.avgViewDurationTarget}</p>
              </div>
            </div>

            <div className="mt-5 space-y-5 divide-y divide-slate-100">
              {script.timeline.map((seg, i) => (
                <div key={i} className="pt-5 first:pt-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">{seg.section}</h4>
                    <span className="font-mono text-xs font-semibold text-indigo-700">{seg.timecode}</span>
                  </div>
                  <p className="mt-2 rounded-lg bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900">
                    “{seg.spokenScript}”
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
                    <p>
                      <strong className="text-slate-800">Visual / B-roll:</strong> {seg.visualBroll}
                    </p>
                    <p>
                      <strong className="text-slate-800">Edição &amp; Som:</strong> {seg.editingCue}
                    </p>
                  </div>
                  <p className="mt-1.5 text-xs text-rose-700">
                    <strong>Ponte de Retenção:</strong> {seg.retentionHook}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6 xl:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">Sugestões de Título</h3>
              <div className="mt-3 divide-y divide-slate-100">
                {script.titleOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">{opt.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {opt.trigger} · {opt.rationale}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`title-${idx}`, opt.title)}
                      className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                    >
                      {copiedKey === `title-${idx}` ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900">Descrição SEO &amp; Tags</h3>
                <button
                  type="button"
                  onClick={() => copyText('desc', `${script.description}\n\nTags: ${script.tags.join(', ')}`)}
                  className="rounded border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedKey === 'desc' ? 'Copiado' : 'Copiar Tudo'}
                </button>
              </div>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                {script.description}
              </pre>
              <p className="mt-3 border-t border-slate-100 pt-3 font-mono text-xs text-slate-500">
                {script.tags.join(' · ')}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">Ações Pós-Publicação</h3>
              <div className="mt-3 space-y-3">
                {script.boostIdeas.map((idea, idx) => (
                  <div key={idx} className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{idea.phase}</span>
                      <span className="text-xs text-emerald-700">{idea.expectedEffect}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{idea.action}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Real Free Editing Tools for Beginners */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Melhores Ferramentas Gratuitas de Edição para Iniciantes
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Softwares reais com versões gratuitas para editar seus vídeos no computador ou celular.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'pc-fraco', label: 'PC Leve / Web' },
                { id: 'celular', label: 'Celular' },
                { id: 'profissional', label: 'Avançado Grátis' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setToolFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  toolFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleTools.map((tool) => (
            <article key={tool.id} className="flex flex-col justify-between rounded-lg border border-slate-200 p-4">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="text-base font-semibold text-slate-900">{tool.name}</h4>
                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline whitespace-nowrap"
                  >
                    Site Oficial
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {tool.platforms} · Curva: {tool.learningCurve}
                </p>
                <p className="mt-2.5 text-xs font-medium text-emerald-700">{tool.watermark}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{tool.bestFor}</p>
                <ul className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                  {tool.strengths.map((s, idx) => (
                    <li key={idx}>· {s}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
