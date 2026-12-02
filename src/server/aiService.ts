import { GoogleGenAI, Type } from '@google/genai';
import type {
  ChannelAnalysisResult,
  GeneratedScriptResult,
  GroundingSource,
  TrendRadarResult,
  VideoFormat,
  YouTubeSearchResult,
} from '../types/studio.ts';
import { formatCompactNumber, parseYouTubeInput } from '../utils/channelLogic.ts';

const AUTONOMOUS_ENGINE = 'Gemini Autonomous Growth Engine 4.0';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY não configurada no servidor. Verifique Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function getHealthStatus() {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  const hasYouTube = Boolean(process.env.YOUTUBE_API_KEY && process.env.YOUTUBE_API_KEY.trim().length > 0);
  return {
    ok: true,
    geminiConfigured: hasGemini,
    youtubeApiConfigured: hasYouTube,
    autonomousEngineActive: true,
  };
}

interface RealYouTubeChannelPayload {
  channelId: string;
  title: string;
  handle: string;
  description: string;
  subscriberCount: string;
  totalViews: string;
  videoCount: string;
  videos: Array<{
    id: string;
    title: string;
    url: string;
    views: string;
    likes: string;
    publishedAt: string;
  }>;
}

async function fetchRealYouTubeChannel(urlOrHandle: string): Promise<RealYouTubeChannelPayload | null> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) return null;

  const parsed = parseYouTubeInput(urlOrHandle);
  if (!parsed.valid) return null;

  let channelQueryParam = '';

  if (parsed.kind === 'video') {
    const vidRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(parsed.identifier)}&key=${encodeURIComponent(apiKey)}`
    );
    if (vidRes.ok) {
      const vidData = (await vidRes.json()) as {
        items?: Array<{ snippet?: { channelId?: string } }>;
      };
      const chId = vidData.items?.[0]?.snippet?.channelId;
      if (chId) {
        channelQueryParam = `id=${encodeURIComponent(chId)}`;
      }
    }
  } else if (parsed.identifier.startsWith('@')) {
    channelQueryParam = `forHandle=${encodeURIComponent(parsed.identifier)}`;
  } else if (parsed.identifier.startsWith('UC')) {
    channelQueryParam = `id=${encodeURIComponent(parsed.identifier)}`;
  } else {
    const searchRes = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&maxResults=1&q=${encodeURIComponent(parsed.identifier)}&key=${encodeURIComponent(apiKey)}`
    );
    if (searchRes.ok) {
      const sData = (await searchRes.json()) as {
        items?: Array<{ id?: { channelId?: string } }>;
      };
      const chId = sData.items?.[0]?.id?.channelId;
      if (chId) {
        channelQueryParam = `id=${encodeURIComponent(chId)}`;
      }
    }
  }

  if (!channelQueryParam) return null;

  const chRes = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&${channelQueryParam}&key=${encodeURIComponent(apiKey)}`
  );
  if (!chRes.ok) return null;

  const chData = (await chRes.json()) as {
    items?: Array<{
      id: string;
      snippet?: { title?: string; customUrl?: string; description?: string };
      statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string };
      contentDetails?: { relatedPlaylists?: { uploads?: string } };
    }>;
  };
  const channel = chData.items?.[0];
  if (!channel) return null;

  const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;
  const videos: RealYouTubeChannelPayload['videos'] = [];

  if (uploadsPlaylistId) {
    const plRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=6&key=${encodeURIComponent(apiKey)}`
    );
    if (plRes.ok) {
      const plData = (await plRes.json()) as {
        items?: Array<{ contentDetails?: { videoId?: string } }>;
      };
      const videoIds = (plData.items ?? [])
        .map((i) => i.contentDetails?.videoId)
        .filter((id): id is string => Boolean(id));

      if (videoIds.length > 0) {
        const statsRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(videoIds.join(','))}&key=${encodeURIComponent(apiKey)}`
        );
        if (statsRes.ok) {
          const statsData = (await statsRes.json()) as {
            items?: Array<{
              id: string;
              snippet?: { title?: string; publishedAt?: string };
              statistics?: { viewCount?: string; likeCount?: string };
            }>;
          };
          for (const v of statsData.items ?? []) {
            videos.push({
              id: v.id,
              title: v.snippet?.title || 'Sem título',
              url: `https://www.youtube.com/watch?v=${v.id}`,
              views: formatCompactNumber(v.statistics?.viewCount),
              likes: formatCompactNumber(v.statistics?.likeCount),
              publishedAt: v.snippet?.publishedAt?.slice(0, 10) || '',
            });
          }
        }
      }
    }
  }

  return {
    channelId: channel.id,
    title: channel.snippet?.title || parsed.identifier,
    handle: channel.snippet?.customUrl || parsed.identifier,
    description: channel.snippet?.description || '',
    subscriberCount: formatCompactNumber(channel.statistics?.subscriberCount),
    totalViews: formatCompactNumber(channel.statistics?.viewCount),
    videoCount: formatCompactNumber(channel.statistics?.videoCount),
    videos,
  };
}

async function fetchYouTubeOEmbed(rawUrl: string): Promise<{ title?: string; author_name?: string; author_url?: string } | null> {
  if (!rawUrl.includes('youtube.com') && !rawUrl.includes('youtu.be')) {
    return null;
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(rawUrl)}&format=json`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return null;
    return (await res.json()) as { title?: string; author_name?: string; author_url?: string };
  } catch {
    return null;
  }
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        uri,
        title: title || uri,
      });
    }
  }
  return sources.slice(0, 8);
}

async function groundedResearch(prompt: string): Promise<{ text: string; sources: GroundingSource[] }> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      systemInstruction:
        'Você é um motor de inteligência autônomo sênior de crescimento no YouTube. Use exclusivamente informações reais obtidas via busca do Google ou metadados fornecidos. Nunca invente números de inscritos, visualizações ou taxas percentuais.',
    },
  });

  return {
    text: response.text ?? '',
    sources: extractGroundingSources(response),
  };
}

export async function analyzeChannelWithAI(params: {
  urlOrHandle: string;
  niche?: string;
}): Promise<ChannelAnalysisResult> {
  const { urlOrHandle, niche } = params;

  const realYT = await fetchRealYouTubeChannel(urlOrHandle);
  const oembed = !realYT ? await fetchYouTubeOEmbed(urlOrHandle) : null;

  const realFactsContext = realYT
    ? `DADOS OFICIAIS DA YOUTUBE DATA API v3:
Canal: ${realYT.title} (${realYT.handle})
Inscritos: ${realYT.subscriberCount} | Views Totais: ${realYT.totalViews} | Vídeos: ${realYT.videoCount}
Descrição do canal: ${realYT.description.slice(0, 500)}
Vídeos reais recentes:
${realYT.videos.map((v) => `- "${v.title}" | URL: ${v.url} | Views: ${v.views} | Likes: ${v.likes} | Data: ${v.publishedAt}`).join('\n')}`
    : oembed
      ? `METADADOS REAIS VIA YOUTUBE OEMBED: Vídeo="${oembed.title ?? ''}", Canal="${oembed.author_name ?? ''}", URL="${oembed.author_url ?? ''}".`
      : '';

  let groundedText = '';
  let sources: GroundingSource[] = [];

  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
    const researchPrompt = `Analise o canal ou vídeo do YouTube: "${urlOrHandle}". ${niche ? `Nicho informado: ${niche}.` : ''}
${realFactsContext}
Pesquise informações reais sobre este canal/criador, temas abordados, estilo de edição, ganchos nos primeiros segundos e formato de thumbnails. NÃO invente estatísticas numéricas se não forem reais.`;
    const research = await groundedResearch(researchPrompt);
    groundedText = research.text;
    sources = research.sources;
  }

  if (realYT) {
    sources = [
      { title: `${realYT.title} — YouTube`, uri: `https://www.youtube.com/channel/${realYT.channelId}` },
      ...sources,
    ].slice(0, 8);
  }

  const synthesisPrompt = `Com base EXCLUSIVAMENTE nos dados reais coletados abaixo sobre "${urlOrHandle}":
${realFactsContext}
${groundedText}

Produza a análise estratégica em português do Brasil (pt-BR) sem inventar números falsos:
- Se subscriberCount, totalViews ou videoCount não estiverem disponíveis nos dados reais acima, preencha com "Disponível via YouTube API".
- Em analyzedVideos, liste apenas vídeos reais encontrados nos dados acima (com sua videoUrl real). Se views/likes não estiverem nos dados, preencha com "Via busca web".
- Em cloneBlueprint.avatarPrompt e bannerPrompt, escreva prompts detalhados em inglês prontos para geradores de imagem IA.
- Em recommendedAITools, liste 5 ferramentas reais gratuitas/freemium (Ideogram, Leonardo AI, Bing Image Creator, Canva, Playground) com URLs reais.
- Em stepByStepLaunch, liste 6 passos práticos para criar e configurar um canal semelhante do zero.`;

  const dataSource: ChannelAnalysisResult['dataSource'] = realYT ? 'youtube-api' : 'google-search';

  const ai = getGeminiClient();
  const structured = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: synthesisPrompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          channelName: { type: Type.STRING },
          handle: { type: Type.STRING },
          niche: { type: Type.STRING },
          subscriberCount: { type: Type.STRING },
          totalViews: { type: Type.STRING },
          videoCount: { type: Type.STRING },
          summary: { type: Type.STRING },
          winningFormula: {
            type: Type.OBJECT,
            properties: {
              hookStyle: { type: Type.STRING },
              pacing: { type: Type.STRING },
              retentionDrivers: { type: Type.ARRAY, items: { type: Type.STRING } },
              thumbnailPattern: { type: Type.STRING },
              uploadCadence: { type: Type.STRING },
            },
            required: ['hookStyle', 'pacing', 'retentionDrivers', 'thumbnailPattern', 'uploadCadence'],
          },
          analyzedVideos: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                videoUrl: { type: Type.STRING },
                views: { type: Type.STRING },
                likes: { type: Type.STRING },
                hookAnalysis: { type: Type.STRING },
                whyItWentViral: { type: Type.STRING },
                retentionTrigger: { type: Type.STRING },
              },
              required: ['title', 'videoUrl', 'views', 'likes', 'hookAnalysis', 'whyItWentViral', 'retentionTrigger'],
            },
          },
          cloneBlueprint: {
            type: Type.OBJECT,
            properties: {
              channelNameIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
              handleSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              avatarPrompt: { type: Type.STRING },
              bannerPrompt: { type: Type.STRING },
              visualPalette: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedAITools: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    role: { type: Type.STRING },
                    freePlan: { type: Type.STRING },
                    url: { type: Type.STRING },
                    bestFor: { type: Type.STRING },
                  },
                  required: ['name', 'role', 'freePlan', 'url', 'bestFor'],
                },
              },
              stepByStepLaunch: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    step: { type: Type.NUMBER },
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                  },
                  required: ['step', 'title', 'detail'],
                },
              },
            },
            required: [
              'channelNameIdeas',
              'handleSuggestions',
              'avatarPrompt',
              'bannerPrompt',
              'visualPalette',
              'recommendedAITools',
              'stepByStepLaunch',
            ],
          },
        },
        required: [
          'channelName',
          'handle',
          'niche',
          'subscriberCount',
          'totalViews',
          'videoCount',
          'summary',
          'winningFormula',
          'analyzedVideos',
          'cloneBlueprint',
        ],
      },
    },
  });

  const parsed = JSON.parse((structured.text ?? '{}').trim()) as Omit<
    ChannelAnalysisResult,
    'sources' | 'modelUsed' | 'dataSource'
  >;
  return {
    ...parsed,
    ...(realYT
      ? {
          channelName: realYT.title,
          handle: realYT.handle,
          subscriberCount: realYT.subscriberCount,
          totalViews: realYT.totalViews,
          videoCount: realYT.videoCount,
        }
      : {}),
    dataSource,
    sources,
    modelUsed: AUTONOMOUS_ENGINE,
  };
}

export async function searchYouTubeWithAI(params: {
  query: string;
  format?: string;
}): Promise<YouTubeSearchResult> {
  const { query, format } = params;
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  let ytApiSnippet = '';
  if (apiKey) {
    const searchRes = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&maxResults=8&key=${encodeURIComponent(apiKey)}`
    );
    if (searchRes.ok) {
      const sData = (await searchRes.json()) as {
        items?: Array<{
          id?: { kind?: string; videoId?: string; channelId?: string };
          snippet?: { title?: string; channelTitle?: string; description?: string };
        }>;
      };
      ytApiSnippet = (sData.items ?? [])
        .map((item) => {
          const url = item.id?.videoId
            ? `https://www.youtube.com/watch?v=${item.id.videoId}`
            : item.id?.channelId
              ? `https://www.youtube.com/channel/${item.id.channelId}`
              : '';
          return `- ${item.snippet?.title ?? ''} | Canal: ${item.snippet?.channelTitle ?? ''} | URL: ${url}`;
        })
        .join('\n');
    }
  }

  const research = await groundedResearch(
    `Busque no YouTube canais e vídeos reais sobre "${query}" ${format ? `(foco em ${format})` : ''}.
${ytApiSnippet ? `Resultados reais da YouTube Data API v3:\n${ytApiSnippet}` : ''}
Identifique canais reais, vídeos relevantes e lacunas de conteúdo para um novo criador.`
  );

  const ai = getGeminiClient();
  const structured = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Estruture os resultados reais desta busca sobre "${query}":\n${ytApiSnippet}\n${research.text}\nRetorne em português do Brasil sem inventar números falsos.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          query: { type: Type.STRING },
          channels: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                handle: { type: Type.STRING },
                niche: { type: Type.STRING },
                whyWatch: { type: Type.STRING },
                url: { type: Type.STRING },
              },
              required: ['name', 'handle', 'niche', 'whyWatch', 'url'],
            },
          },
          videos: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                channel: { type: Type.STRING },
                views: { type: Type.STRING },
                angle: { type: Type.STRING },
                viralTrigger: { type: Type.STRING },
                url: { type: Type.STRING },
              },
              required: ['title', 'channel', 'views', 'angle', 'viralTrigger', 'url'],
            },
          },
          contentGaps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['query', 'channels', 'videos', 'contentGaps'],
      },
    },
  });

  const parsed = JSON.parse((structured.text ?? '{}').trim()) as Omit<
    YouTubeSearchResult,
    'sources' | 'modelUsed' | 'dataSource'
  >;
  return {
    ...parsed,
    dataSource: ytApiSnippet ? 'youtube-api' : 'google-search',
    sources: research.sources,
    modelUsed: AUTONOMOUS_ENGINE,
  };
}

export async function generateViralScriptWithAI(params: {
  niche: string;
  topic: string;
  format: VideoFormat;
  referenceChannel?: string;
}): Promise<GeneratedScriptResult> {
  const { niche, topic, format, referenceChannel } = params;

  const prompt = `Crie um roteiro completo estruturado para alta retenção no YouTube.
Nicho: ${niche}
Tema do vídeo: ${topic}
Formato: ${format === 'shorts' ? 'YouTube Shorts / Reels (45-60s)' : format === 'documentary' ? 'Documentário / Storytelling (12-18min)' : 'Vídeo Longo Dinâmico (8-12min)'}
${referenceChannel ? `Canal de referência: ${referenceChannel}` : ''}

Regras de honestidade: NÃO invente percentuais falsos de CTR ou promessas numéricas garantidas; explique os gatilhos psicológicos e critérios editoriais reais.
Entregue em português do Brasil:
1. 5 títulos otimizados com gatilho psicológico (trigger) e justificativa editorial (rationale).
2. Descrição completa com SEO natural e capítulos.
3. 12 tags de busca relevantes.
4. Objetivos qualitativos de retenção por trecho (hookSeconds, firstMinuteGoal, avgViewDurationTarget).
5. Roteiro dividido em 5 blocos cronológicos (timeline) com fala pronta para gravar (spokenScript), indicação de B-Roll (visualBroll), instrução de edição/SFX (editingCue) e gancho para o próximo bloco (retentionHook).
6. 4 ações práticas pós-publicação (boostIdeas: phase, action, expectedEffect).
7. Adaptação nativa para TikTok, Instagram Reels, X/Threads e YouTube Shorts.`;

  const ai = getGeminiClient();
  const structured = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          niche: { type: Type.STRING },
          format: { type: Type.STRING },
          titleOptions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                trigger: { type: Type.STRING },
                rationale: { type: Type.STRING },
              },
              required: ['title', 'trigger', 'rationale'],
            },
          },
          description: { type: Type.STRING },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          retentionTarget: {
            type: Type.OBJECT,
            properties: {
              hookSeconds: { type: Type.STRING },
              firstMinuteGoal: { type: Type.STRING },
              avgViewDurationTarget: { type: Type.STRING },
            },
            required: ['hookSeconds', 'firstMinuteGoal', 'avgViewDurationTarget'],
          },
          timeline: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                timecode: { type: Type.STRING },
                section: { type: Type.STRING },
                spokenScript: { type: Type.STRING },
                visualBroll: { type: Type.STRING },
                editingCue: { type: Type.STRING },
                retentionHook: { type: Type.STRING },
              },
              required: ['timecode', 'section', 'spokenScript', 'visualBroll', 'editingCue', 'retentionHook'],
            },
          },
          boostIdeas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phase: { type: Type.STRING },
                action: { type: Type.STRING },
                expectedEffect: { type: Type.STRING },
              },
              required: ['phase', 'action', 'expectedEffect'],
            },
          },
          socialDistribution: {
            type: Type.OBJECT,
            properties: {
              tiktok: { type: Type.STRING },
              reels: { type: Type.STRING },
              xThread: { type: Type.STRING },
              shorts: { type: Type.STRING },
            },
            required: ['tiktok', 'reels', 'xThread', 'shorts'],
          },
        },
        required: [
          'topic',
          'niche',
          'format',
          'titleOptions',
          'description',
          'tags',
          'retentionTarget',
          'timeline',
          'boostIdeas',
          'socialDistribution',
        ],
      },
    },
  });

  const parsed = JSON.parse((structured.text ?? '{}').trim()) as Omit<GeneratedScriptResult, 'modelUsed'>;
  return {
    ...parsed,
    format,
    modelUsed: AUTONOMOUS_ENGINE,
  };
}

export async function fetchViralTrendsWithAI(params: {
  niche: string;
  region?: string;
}): Promise<TrendRadarResult> {
  const { niche, region = 'Brasil & Global' } = params;
  const research = await groundedResearch(
    `Pesquise quais são os assuntos reais em alta AGORA no YouTube e Google para o nicho "${niche}" na região "${region}". Não invente percentuais de crescimento.`
  );

  const ai = getGeminiClient();
  const structured = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Transforme esta pesquisa real para o nicho "${niche}" (${region}) em recomendações práticas em português do Brasil sem inventar métricas falsas:\n${research.text}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          niche: { type: Type.STRING },
          region: { type: Type.STRING },
          trends: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                momentumSignal: { type: Type.STRING },
                whyNow: { type: Type.STRING },
                suggestedTitle: { type: Type.STRING },
                angleToStandOut: { type: Type.STRING },
                searchContext: { type: Type.STRING },
              },
              required: ['topic', 'momentumSignal', 'whyNow', 'suggestedTitle', 'angleToStandOut', 'searchContext'],
            },
          },
          optimizedTitles: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                trigger: { type: Type.STRING },
                rationale: { type: Type.STRING },
              },
              required: ['title', 'trigger', 'rationale'],
            },
          },
          beyondAlgorithmMoves: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['niche', 'region', 'trends', 'optimizedTitles', 'beyondAlgorithmMoves'],
      },
    },
  });

  const parsed = JSON.parse((structured.text ?? '{}').trim()) as Omit<TrendRadarResult, 'sources' | 'modelUsed'>;
  return {
    ...parsed,
    sources: research.sources,
    modelUsed: AUTONOMOUS_ENGINE,
  };
}
