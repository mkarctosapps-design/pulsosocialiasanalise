import React, { useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Film,
  Layers,
  Loader2,
  Palette,
  Scissors,
  Search,
  Sparkles,
  Type,
  Volume2,
  Youtube,
} from 'lucide-react';
import { SAMPLE_CHANNEL_LINKS } from '../data/presets.ts';
import type { ChannelAnalysisResult, YouTubeSearchResult } from '../types/studio.ts';
import { parseYouTubeInput } from '../utils/channelLogic.ts';

interface AnalyzerViewProps {
  analysis: ChannelAnalysisResult | null;
  youtubeApiConfigured: boolean;
  onAnalysisComplete: (result: ChannelAnalysisResult) => void;
  onCreateClone: () => void;
}

export const AnalyzerView: React.FC<AnalyzerViewProps> = ({
  analysis,
  youtubeApiConfigured,
  onAnalysisComplete,
  onCreateClone,
}) => {
  const [channelInput, setChannelInput] = useState('');
  const [nicheHint, setNicheHint] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<YouTubeSearchResult | null>(null);
  const [thumbBroken, setThumbBroken] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseYouTubeInput(channelInput);
    if (!parsed.valid) {
      setFormError('Cole o link de um canal ou vídeo do YouTube, ou digite um @handle válido.');
      return;
    }

    setFormError(null);
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/analyze-channel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          urlOrHandle: parsed.normalizedUrl || channelInput.trim(),
          niche: nicheHint.trim() || undefined,
        }),
      });
      const data = (await res.json()) as ChannelAnalysisResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao analisar o canal.');
      }
      onAnalysisComplete(data);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Não foi possível concluir a análise.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSearchYouTube = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchError('Digite um assunto ou nicho para pesquisar no YouTube.');
      return;
    }

    setSearchError(null);
    setIsSearching(true);
    try {
      const res = await fetch('/api/search-youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchQuery.trim(),
        }),
      });
      const data = (await res.json()) as YouTubeSearchResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao buscar no YouTube.');
      }
      setSearchResults(data);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Não foi possível executar a busca.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Intake Grid */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                Analisar Canal ou Vídeo do YouTube
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Cole o link real do canal, @handle ou vídeo para extrair resumo, ganchos e plano de criação.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {youtubeApiConfigured ? 'YouTube Data API v3 ativa' : 'Modo Busca Web (Google Grounding)'}
            </span>
          </div>

          <form onSubmit={handleAnalyze} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label htmlFor="channel-url-input" className="block text-xs font-semibold text-slate-700">
                  Link do canal, vídeo ou @handle
                </label>
                <div className="relative mt-1.5">
                  <Youtube className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-600" aria-hidden="true" />
                  <input
                    id="channel-url-input"
                    type="text"
                    value={channelInput}
                    onChange={(e) => setChannelInput(e.target.value)}
                    placeholder="https://www.youtube.com/@canal ou watch?v=..."
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-4">
                <label htmlFor="niche-hint-input" className="block text-xs font-semibold text-slate-700">
                  Nicho (opcional)
                </label>
                <input
                  id="niche-hint-input"
                  type="text"
                  value={nicheHint}
                  onChange={(e) => setNicheHint(e.target.value)}
                  placeholder="Ex: Finanças, Tech, Dark"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">Preencher URL:</span>
                {SAMPLE_CHANNEL_LINKS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setChannelInput(preset.value);
                      setFormError(null);
                    }}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isAnalyzing}
                className="studio-gradient-bg inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Analisando Canal...
                  </>
                ) : (
                  <>
                    Analisar Canal Completo
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Real-time YouTube Search Box */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Buscar no YouTube
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pesquise canais e vídeos reais para mapear concorrentes e lacunas de conteúdo.
          </p>

          <form onSubmit={handleSearchYouTube} className="mt-5 space-y-3">
            <div>
              <label htmlFor="yt-search-input" className="block text-xs font-semibold text-slate-700">
                Assunto, palavra-chave ou concorrente
              </label>
              <div className="mt-1.5 flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="yt-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ex: curiosidades históricas, review gadgets"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSearching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : 'Buscar'}
                </button>
              </div>
            </div>

            {searchError && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {searchError}
              </p>
            )}
          </form>

          {searchResults ? (
            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Resultados para “{searchResults.query}”</span>
                <span>
                  {searchResults.dataSource === 'youtube-api' ? 'YouTube API v3' : 'Busca Web'} · {searchResults.channels.length} canais
                </span>
              </div>
              <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {searchResults.channels.map((ch, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{ch.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {ch.handle} · {ch.niche}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setChannelInput(ch.url || ch.handle);
                        setFormError(null);
                      }}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Usar Link
                    </button>
                  </li>
                ))}
              </ul>
              {searchResults.contentGaps.length > 0 && (
                <div className="pt-1">
                  <p className="text-xs font-semibold text-slate-700">Oportunidade detectada:</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {searchResults.contentGaps[0]}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-600">
              Faça uma busca acima para listar canais reais encontrados no YouTube e carregar qualquer um deles no analisador com um clique.
            </div>
          )}
        </div>
      </section>

      {/* Results OR Clean Empty State */}
      {!analysis ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Nenhuma análise executada ainda
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Cole o link de qualquer canal ou vídeo do YouTube no formulário acima e clique em{' '}
                <strong>Analisar Canal Completo</strong>. Todos os dados exibidos aqui virão exclusivamente da análise ao vivo (via Google Search Grounding e, se configurada, da YouTube Data API v3).
              </p>
              <ul className="space-y-1.5 pt-2 text-xs text-slate-600">
                <li>01. Resumo real do posicionamento, formato e ganchos do canal analisado</li>
                <li>02. Vídeos encontrados com links diretos e leitura estrutural de retenção</li>
                <li>03. Blueprint completo com prompt de foto de perfil, banner e IAs gratuitas para criar um canal igual</li>
              </ul>
            </div>
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900 lg:col-span-5">
              {!thumbBroken ? (
                <img
                  src="/src/assets/images/viral_thumb_example_one_1796169862203.jpg"
                  alt="Referência de composição visual de estúdio para criação de canal no YouTube"
                  referrerPolicy="no-referrer"
                  onError={() => setThumbBroken(true)}
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="studio-gradient-bg flex aspect-video items-center justify-center p-4 text-white">
                  <Film className="h-6 w-6" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Real Channel Summary */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{analysis.handle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{analysis.niche}</span>
                  <span aria-hidden="true">·</span>
                  <span>Fonte: {analysis.dataSource === 'youtube-api' ? 'YouTube Data API v3' : 'Google Search Grounding'}</span>
                </div>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                  {analysis.channelName}
                </h2>
              </div>

              <button
                type="button"
                onClick={onCreateClone}
                className="studio-gradient-bg inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Fazer Canal Igual a Este
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 border-b border-slate-100 pb-5 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Inscritos</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">{analysis.subscriberCount}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Visualizações Totais</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">{analysis.totalViews}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Vídeos Publicados</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">{analysis.videoCount}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Resumo Estratégico do Canal</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {analysis.summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Estilo de Gancho</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">{analysis.winningFormula.hookStyle}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Ritmo de Edição</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">{analysis.winningFormula.pacing}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Padrão de Thumbnail</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">{analysis.winningFormula.thumbnailPattern}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Cadência de Publicação</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">{analysis.winningFormula.uploadCadence}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-5 lg:col-span-5">
                <h3 className="text-sm font-semibold text-slate-900">Fatores Reais de Retenção Identificados</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Elementos observados na estrutura dos vídeos analisados (o YouTube não publica gráficos numéricos privados de retenção de terceiros).
                </p>
                <ul className="mt-4 space-y-2.5 border-t border-slate-200 pt-3">
                  {analysis.winningFormula.retentionDrivers.map((driver, i) => (
                    <li key={i} className="text-xs leading-relaxed text-slate-700">
                      <span className="font-mono font-semibold text-slate-900">0{i + 1}.</span> {driver}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Estilo das Imagens & DNA de Edição */}
          {(analysis.winningFormula.visualImageStyle || analysis.winningFormula.editingDNA) && (
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-1 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <span className="studio-gradient-bg flex h-7 w-7 items-center justify-center rounded-lg text-white">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight text-slate-900">
                    Estilo Visual das Imagens &amp; DNA de Edição
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Desconstrução cirúrgica de como o criador monta as imagens e o ritmo de cortes para prender a atenção do algoritmo e da audiência.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Visual Image Style */}
                {analysis.winningFormula.visualImageStyle && (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-5">
                    <div className="flex items-center gap-2 text-indigo-700">
                      <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <h4 className="text-sm font-bold tracking-tight text-slate-900">
                        Estilo das Imagens &amp; Elementos Gráficos
                      </h4>
                    </div>
                    <dl className="mt-4 space-y-3.5 text-xs">
                      <div>
                        <dt className="font-semibold text-slate-700">Tipos de Imagens &amp; Renders</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.visualImageStyle.imageTypes}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-700">Color Grading, Luz &amp; Contraste</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.visualImageStyle.colorGrading}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-700">Overlays, Adesivos &amp; Grafismos</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.visualImageStyle.overlaysAndGraphics}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-700">Estética das Thumbnails</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.visualImageStyle.thumbnailAesthetics}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                {/* Editing DNA */}
                {analysis.winningFormula.editingDNA && (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-5">
                    <div className="flex items-center gap-2 text-rose-700">
                      <Scissors className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <h4 className="text-sm font-bold tracking-tight text-slate-900">
                        DNA do Jeito de Edição do Criador
                      </h4>
                    </div>
                    <dl className="mt-4 space-y-3.5 text-xs">
                      <div>
                        <dt className="font-semibold text-slate-700">Ritmo de Cortes (Pacing &amp; Jump Cuts)</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.editingDNA.cutPacing}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-700">Câmera, Enquadramento &amp; Zooms</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.editingDNA.cameraAndZooms}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-700">Design de Som &amp; Efeitos Sonoros (SFX)</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.editingDNA.soundDesignAndSFX}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-700">Legendas Dinâmicas &amp; Tipografia</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.editingDNA.captionsAndText}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-700">Proporção B-Roll vs. Talking-Head</dt>
                        <dd className="mt-1 leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                          {analysis.winningFormula.editingDNA.brollRatio}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Analyzed Videos + Sources */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-semibold text-slate-900">Vídeos Analisados</h3>
            <p className="mt-1 text-xs text-slate-500">
              Vídeos localizados para {analysis.channelName} com leitura dos ganchos e gatilhos de retenção.
            </p>

            <div className="mt-4 divide-y divide-slate-100">
              {analysis.analyzedVideos.map((video, idx) => (
                <article key={idx} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {video.videoUrl ? (
                        <a
                          href={video.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 hover:text-indigo-700 hover:underline"
                        >
                          {video.title}
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        video.title
                      )}
                    </h4>
                    <span className="font-mono text-xs text-slate-600">
                      {video.views} · {video.likes} curtidas
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    <strong className="text-slate-800">Gancho:</strong> {video.hookAnalysis}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    <strong className="text-slate-800">Motivo do alcance:</strong> {video.whyItWentViral} ·{' '}
                    <strong className="text-slate-800">Retenção:</strong> {video.retentionTrigger}
                  </p>
                  {(video.visualStyle || video.editingStyle) && (
                    <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                      {video.visualStyle && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-indigo-900">
                          <Palette className="h-3 w-3 shrink-0 text-indigo-600" aria-hidden="true" />
                          <span className="font-semibold text-indigo-950">Estilo Visual:</span> {video.visualStyle}
                        </span>
                      )}
                      {video.editingStyle && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50/80 px-2.5 py-1 text-amber-900">
                          <Scissors className="h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
                          <span className="font-semibold text-amber-950">Edição:</span> {video.editingStyle}
                        </span>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>

            {analysis.sources.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-700">Fontes verificadas</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  {analysis.sources.map((src, i) => (
                    <a
                      key={i}
                      href={src.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-indigo-700 hover:underline"
                    >
                      <span className="max-w-[240px] truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
