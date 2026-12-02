import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Layers,
  Scissors,
  Square,
  Type,
  Volume2,
} from 'lucide-react';
import type { ChannelAnalysisResult } from '../types/studio.ts';

interface BlueprintViewProps {
  analysis: ChannelAnalysisResult | null;
  onGoToAnalyzer: () => void;
  onGoToScripts: () => void;
}

const CHECKLIST_STORAGE_KEY = 'pulso_studio_launch_checklist_v1';

export const BlueprintView: React.FC<BlueprintViewProps> = ({
  analysis,
  onGoToAnalyzer,
  onGoToScripts,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(completedSteps));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedSteps]);

  if (!analysis) {
    return (
      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Blueprint de Canal Igual
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Para gerar prompts reais de foto de perfil, banner, paleta visual, sugestão de IAs e checklist personalizado de lançamento, primeiro analise um canal de referência no Analisador.
        </p>
        <button
          type="button"
          onClick={onGoToAnalyzer}
          className="studio-gradient-bg mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Analisar um Canal Agora
        </button>
      </section>
    );
  }

  const { cloneBlueprint } = analysis;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const toggleStep = (stepNumber: number) => {
    setCompletedSteps((prev) =>
      prev.includes(stepNumber) ? prev.filter((s) => s !== stepNumber) : [...prev, stepNumber]
    );
  };

  const progressPct = Math.round(
    (completedSteps.length / Math.max(1, cloneBlueprint.stepByStepLaunch.length)) * 100
  );

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Gerado a partir da análise real de {analysis.channelName} ({analysis.handle})
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Blueprint para Criar Canal Igual
            </h2>
          </div>

          <button
            type="button"
            onClick={onGoToScripts}
            className="studio-gradient-bg rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Gerar 1º Roteiro
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="flex items-start gap-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                {!avatarBroken ? (
                  <img
                    src="/src/assets/images/creator_avatar_sample_1796169861951.jpg"
                    alt="Referência de enquadramento 1:1 para foto de perfil no YouTube"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarBroken(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="studio-gradient-bg flex h-full w-full items-center justify-center text-white">
                    <ImageIcon className="h-7 w-7" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-slate-900">Sugestões de Nome &amp; @Handle</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Opções sugeridas para o nicho analisado.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-slate-900">
                  {cloneBlueprint.channelNameIdeas.map((name, i) => (
                    <span key={i}>
                      {name}
                      {i < cloneBlueprint.channelNameIdeas.length - 1 && (
                        <span className="ml-3 text-slate-300" aria-hidden="true">·</span>
                      )}
                    </span>
                  ))}
                </div>
                <p className="mt-1.5 font-mono text-xs text-slate-500">
                  {cloneBlueprint.handleSuggestions.join(' · ')}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-700">Paleta Visual Recomendada</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                {cloneBlueprint.visualPalette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => copyText(`hex-${hex}`, hex)}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono text-slate-800 hover:bg-slate-100 cursor-pointer"
                    aria-label={`Copiar cor ${hex}`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-sm border border-black/10"
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                    {copiedId === `hex-${hex}` ? 'Copiado' : hex}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-200 rounded-lg bg-slate-50/80 lg:col-span-7">
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Prompt de Foto de Perfil (Avatar 1:1)</h3>
                <button
                  type="button"
                  onClick={() => copyText('avatar-prompt', cloneBlueprint.avatarPrompt)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  {copiedId === 'avatar-prompt' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copiar Prompt
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2 font-mono text-xs leading-relaxed text-slate-700">
                {cloneBlueprint.avatarPrompt}
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Prompt de Banner do Canal (2560×1440)</h3>
                <button
                  type="button"
                  onClick={() => copyText('banner-prompt', cloneBlueprint.bannerPrompt)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  {copiedId === 'banner-prompt' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copiar Prompt
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2 font-mono text-xs leading-relaxed text-slate-700">
                {cloneBlueprint.bannerPrompt}
              </p>
            </div>
          </div>
        </div>
      </section>

      {cloneBlueprint.editingPresetGuide && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-1 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <span className="studio-gradient-bg flex h-7 w-7 items-center justify-center rounded-lg text-white">
                <Scissors className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-semibold text-slate-900">
                Guia Prático de Edição &amp; Estilo de Imagem para Replicar
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Diretrizes exatas de timeline, software, legendas e pacote sonoro para reproduzir a retenção do canal original.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Film className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Software Recomendado
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-900">
                {cloneBlueprint.editingPresetGuide.recommendedSoftware}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Scissors className="h-4 w-4 text-rose-600" aria-hidden="true" />
                Regra de Ritmo (Pacing)
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                {cloneBlueprint.editingPresetGuide.pacingRule}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Type className="h-4 w-4 text-amber-600" aria-hidden="true" />
                Preset de Legendas
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                {cloneBlueprint.editingPresetGuide.captionPreset}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Layers className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Workflow de Imagens
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                {cloneBlueprint.editingPresetGuide.visualAssetWorkflow}
              </p>
            </div>
          </div>

          {cloneBlueprint.editingPresetGuide.sfxKit && cloneBlueprint.editingPresetGuide.sfxKit.length > 0 && (
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50/40 p-4">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-slate-700" aria-hidden="true" />
                <h4 className="text-xs font-semibold text-slate-900">
                  Kit de Efeitos Sonoros Essenciais (SFX)
                </h4>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {cloneBlueprint.editingPresetGuide.sfxKit.map((sfx, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono font-medium text-slate-800 shadow-2xs"
                  >
                    <span aria-hidden="true">🔊</span> {sfx}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-lg font-semibold text-slate-900">
          IAs Sugeridas para Criar Foto de Perfil &amp; Thumbnails
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Cole os prompts acima diretamente nestas plataformas.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="pb-3 pr-4">Ferramenta IA</th>
                <th className="pb-3 pr-4">Função Principal</th>
                <th className="pb-3 pr-4">Plano Gratuito</th>
                <th className="pb-3 pr-4">Indicado Para</th>
                <th className="pb-3 text-right">Acesso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cloneBlueprint.recommendedAITools.map((tool, i) => (
                <tr key={i} className="hover:bg-slate-50/70">
                  <td className="py-3.5 pr-4 font-semibold text-slate-900">{tool.name}</td>
                  <td className="py-3.5 pr-4 text-slate-700">{tool.role}</td>
                  <td className="py-3.5 pr-4 font-mono text-xs text-slate-600">{tool.freePlan}</td>
                  <td className="py-3.5 pr-4 text-xs text-slate-600">{tool.bestFor}</td>
                  <td className="py-3.5 text-right">
                    <a
                      href={tool.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Abrir
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Passo a Passo de Criação e Configuração do Canal
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Marque cada etapa conforme for configurando seu canal no YouTube Studio.
            </p>
          </div>
          <div className="text-right">
            <span className="font-mono text-sm font-semibold text-slate-900">{progressPct}% concluído</span>
            <p className="font-mono text-xs text-slate-500">
              {completedSteps.length}/{cloneBlueprint.stepByStepLaunch.length} etapas
            </p>
          </div>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="studio-gradient-bg h-full transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-5 divide-y divide-slate-100">
          {cloneBlueprint.stepByStepLaunch.map((item) => {
            const checked = completedSteps.includes(item.step);
            return (
              <div key={item.step} className="flex items-start gap-3.5 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleStep(item.step)}
                  aria-label={`Marcar etapa ${item.step}: ${item.title}`}
                  className="mt-0.5 text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  {checked ? (
                    <CheckSquare className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400" aria-hidden="true" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${checked ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                    <span className="font-mono text-xs text-slate-500 mr-2">0{item.step}.</span>
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
