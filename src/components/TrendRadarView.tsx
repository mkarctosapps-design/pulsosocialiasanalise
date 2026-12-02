import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Loader2, Share2, TrendingUp } from 'lucide-react';
import type { GeneratedScriptResult, TrendRadarResult } from '../types/studio.ts';
import { analyzeTitleStructure, formatSocialAdapters } from '../utils/channelLogic.ts';

interface TrendRadarViewProps {
  trends: TrendRadarResult | null;
  script: GeneratedScriptResult | null;
  defaultNiche: string;
  onTrendsUpdated: (result: TrendRadarResult) => void;
  onUseTopicInScript: (topic: string) => void;
}

type SocialPlatform = 'youtubeShorts' | 'tiktok' | 'instagramReels' | 'xThread';

export const TrendRadarView: React.FC<TrendRadarViewProps> = ({
  trends,
  script,
  defaultNiche,
  onTrendsUpdated,
  onUseTopicInScript,
}) => {
  const [nicheInput, setNicheInput] = useState(defaultNiche);
  const [regionInput, setRegionInput] = useState('Brasil & Global');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testTitle, setTestTitle] = useState(script?.titleOptions[0]?.title || '');
  const [activeSocial, setActiveSocial] = useState<SocialPlatform>('youtubeShorts');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const liveStructure = analyzeTitleStructure(testTitle);
  const socialSourceTitle = testTitle.trim() || script?.topic || 'Título do seu próximo vídeo';
  const socialSourceDesc = script?.description || 'Adicione aqui a descrição ou resumo do seu vídeo antes de publicar.';
  const socialSourceTags = script?.tags || ['youtube', 'conteudo'];
  const socialCopy = formatSocialAdapters(socialSourceTitle, socialSourceDesc, socialSourceTags);

  const handleFetchTrends = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nicheInput.trim()) {
      setError('Informe um nicho para monitorar tendências em tempo real.');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch('/api/trends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche: nicheInput.trim(),
          region: regionInput.trim(),
        }),
      });
      const data = (await res.json()) as TrendRadarResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao monitorar tendências.');
      }
      onTrendsUpdated(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao buscar tendências.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const shareUrls: Record<SocialPlatform, string> = {
    youtubeShorts: 'https://studio.youtube.com',
    tiktok: 'https://www.tiktok.com/upload',
    instagramReels: 'https://www.instagram.com/',
    xThread: `https://twitter.com/intent/tweet?text=${encodeURIComponent(socialCopy.xThread)}`,
  };

  return (
    <div className="space-y-8">
      {/* Live Trend Search Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Radar de Tendências em Tempo Real
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Pesquise assuntos em alta na web agora para o seu nicho com Google Search Grounding.
        </p>

        <form onSubmit={handleFetchTrends} className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <label htmlFor="trend-niche" className="block text-xs font-semibold text-slate-700">
              Nicho monitorado
            </label>
            <input
              id="trend-niche"
              type="text"
              value={nicheInput}
              onChange={(e) => setNicheInput(e.target.value)}
              placeholder="Ex: IA, Finanças Pessoais, Games, Curiosidades"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="trend-region" className="block text-xs font-semibold text-slate-700">
              Região / Idioma
            </label>
            <select
              id="trend-region"
              value={regionInput}
              onChange={(e) => setRegionInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              <option value="Brasil & Global">Brasil &amp; Global</option>
              <option value="Brasil (PT-BR)">Brasil (PT-BR)</option>
              <option value="EUA & Europa">EUA &amp; Europa</option>
            </select>
          </div>

          <div className="flex items-end md:col-span-3">
            <button
              type="submit"
              disabled={isLoading}
              className="studio-gradient-bg inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Rastreando...
                </>
              ) : (
                <>
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  Buscar Tendências
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="mt-3 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}
      </section>

      {/* Trends Results + Objective Title Checker */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
            <h3 className="text-lg font-semibold text-slate-900">Tópicos Pesquisados</h3>
            {trends && (
              <span className="text-xs text-slate-500">
                {trends.niche} · {trends.region}
              </span>
            )}
          </div>

          {!trends ? (
            <div className="mt-5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-sm text-slate-600">
              Digite seu nicho acima e clique em <strong>Buscar Tendências</strong> para listar temas reais em destaque agora com links das fontes encontradas.
            </div>
          ) : (
            <>
              <div className="mt-4 divide-y divide-slate-100">
                {trends.trends.map((item, idx) => (
                  <article key={idx} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900">{item.topic}</h4>
                      <span className="text-xs font-medium text-emerald-700">{item.momentumSignal}</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.whyNow}</p>
                    <p className="mt-2 text-xs text-slate-800">
                      <strong>Título sugerido:</strong> {item.suggestedTitle}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        Diferencial: {item.angleToStandOut} · {item.searchContext}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUseTopicInScript(item.suggestedTitle)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                      >
                        Gerar Roteiro
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {trends.sources.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-700">Fontes consultadas na busca</p>
                  <div className="mt-1.5 flex flex-wrap gap-3">
                    {trends.sources.map((src, i) => (
                      <a
                        key={i}
                        href={src.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-indigo-700 hover:underline"
                      >
                        <span className="max-w-[220px] truncate">{src.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Objective Title Structure Checker */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-slate-900">Verificador Estrutural de Títulos</h3>
            <p className="mt-1 text-xs text-slate-600">
              Avalia comprimento para leitura mobile e presença de elementos editoriais objetivos no seu título.
            </p>

            <div className="mt-4">
              <label htmlFor="title-lab-input" className="block text-xs font-semibold text-slate-700">
                Digite um título para validar
              </label>
              <input
                id="title-lab-input"
                type="text"
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder="Ex: Como Organizei Meu Setup em 7 Dias Sem Gastar Muito?"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="mt-4 flex items-center justify-between border-y border-slate-100 py-3">
              <div>
                <p className="text-xs text-slate-500">Critérios Atendidos</p>
                <p className="font-mono text-2xl font-bold text-slate-900">
                  {liveStructure.criteriaMet}/{liveStructure.totalCriteria}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Caracteres</p>
                <p className="font-mono text-sm font-semibold text-slate-900">
                  {liveStructure.charCount} ({liveStructure.lengthStatus === 'ideal' ? 'Ideal' : liveStructure.lengthStatus === 'short' ? 'Curto' : 'Longo'})
                </p>
              </div>
            </div>

            <div className="mt-3">
              <p className="text-xs font-semibold text-slate-700">Elementos identificados:</p>
              <p className="mt-1 text-xs text-slate-600">
                {liveStructure.triggers.length > 0
                  ? liveStructure.triggers.join(' · ')
                  : 'Digite acima para checar tamanho (36–62 chars), números, contraste ou pergunta.'}
              </p>
            </div>

            {trends && trends.optimizedTitles.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-700">Títulos sugeridos pela pesquisa:</p>
                <ul className="mt-2 space-y-2">
                  {trends.optimizedTitles.map((t, idx) => (
                    <li key={idx} className="text-xs">
                      <button
                        type="button"
                        onClick={() => setTestTitle(t.title)}
                        className="text-left font-medium text-slate-800 hover:text-indigo-700 cursor-pointer"
                      >
                        {t.title}
                      </button>
                      <p className="text-slate-500">{t.trigger} · {t.rationale}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {trends && trends.beyondAlgorithmMoves.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">Estratégias de Posicionamento</h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700">
                {trends.beyondAlgorithmMoves.map((move, i) => (
                  <li key={i}>
                    <span className="font-mono font-semibold text-slate-900">0{i + 1}.</span> {move}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Native Cross-Platform Social Distribution */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Adaptador para Redes Sociais
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Formata seu título e descrição dentro dos limites de YouTube Shorts, TikTok, Instagram Reels e X.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'youtubeShorts', label: 'YouTube Shorts' },
                { id: 'tiktok', label: 'TikTok' },
                { id: 'instagramReels', label: 'Instagram Reels' },
                { id: 'xThread', label: 'X / Threads' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSocial(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeSocial === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="md:col-span-8">
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-800">
              {socialCopy[activeSocial]}
            </pre>
          </div>

          <div className="flex flex-col justify-between gap-3 md:col-span-4">
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => copyText(`social-${activeSocial}`, socialCopy[activeSocial])}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
              >
                {copiedId === `social-${activeSocial}` ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Texto Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copiar Texto
                  </>
                )}
              </button>

              <a
                href={shareUrls[activeSocial]}
                target="_blank"
                rel="noreferrer"
                className="studio-gradient-bg inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Abrir Publicador
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
