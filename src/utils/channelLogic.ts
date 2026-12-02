export interface ParsedYouTubeInput {
  kind: 'channel' | 'video' | 'handle' | 'query';
  identifier: string;
  normalizedUrl: string;
  valid: boolean;
}

export interface TitleStructureResult {
  criteriaMet: number;
  totalCriteria: number;
  triggers: string[];
  lengthStatus: 'ideal' | 'short' | 'long';
  charCount: number;
}

export type ToolCategory = 'all' | 'pc-fraco' | 'celular' | 'profissional';

export interface EditingTool {
  id: string;
  name: string;
  category: Exclude<ToolCategory, 'all'>;
  platforms: string;
  learningCurve: string;
  watermark: string;
  bestFor: string;
  strengths: string[];
  url: string;
}

export interface AutomationPayload {
  channelName: string;
  title: string;
  description: string;
  tags: string[];
  avatarPrompt: string;
  aiToolUrl: string;
}

export function parseYouTubeInput(raw: string): ParsedYouTubeInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: 'query', identifier: '', normalizedUrl: '', valid: false };
  }

  if (/^@[a-zA-Z0-9._-]{2,}$/.test(trimmed)) {
    return {
      kind: 'handle',
      identifier: trimmed,
      normalizedUrl: `https://www.youtube.com/${trimmed}`,
      valid: true,
    };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (candidate.includes('youtube.com') || candidate.includes('youtu.be')) {
    try {
      const url = new URL(candidate);
      if (url.hostname.includes('youtu.be')) {
        const videoId = url.pathname.replace(/^\/+/, '').split('/')[0];
        if (videoId) {
          return {
            kind: 'video',
            identifier: videoId,
            normalizedUrl: `https://www.youtube.com/watch?v=${videoId}`,
            valid: true,
          };
        }
      }

      const vParam = url.searchParams.get('v');
      if (vParam) {
        return {
          kind: 'video',
          identifier: vParam,
          normalizedUrl: `https://www.youtube.com/watch?v=${vParam}`,
          valid: true,
        };
      }

      const shortsMatch = url.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
      if (shortsMatch?.[1]) {
        return {
          kind: 'video',
          identifier: shortsMatch[1],
          normalizedUrl: `https://www.youtube.com/shorts/${shortsMatch[1]}`,
          valid: true,
        };
      }

      const handleMatch = url.pathname.match(/^\/(@[a-zA-Z0-9._-]+)/);
      if (handleMatch?.[1]) {
        return {
          kind: 'channel',
          identifier: handleMatch[1],
          normalizedUrl: `https://www.youtube.com/${handleMatch[1]}`,
          valid: true,
        };
      }

      const channelMatch = url.pathname.match(/^\/(channel|c|user)\/([^/?#]+)/);
      if (channelMatch?.[2]) {
        return {
          kind: 'channel',
          identifier: channelMatch[2],
          normalizedUrl: `https://www.youtube.com/${channelMatch[1]}/${channelMatch[2]}`,
          valid: true,
        };
      }
    } catch {
      // Fallback to query below
    }
  }

  return {
    kind: 'query',
    identifier: trimmed,
    normalizedUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmed)}`,
    valid: true,
  };
}

export function analyzeTitleStructure(title: string): TitleStructureResult {
  const clean = title.trim();
  const charCount = clean.length;
  const triggers: string[] = [];

  const lengthStatus: TitleStructureResult['lengthStatus'] =
    charCount >= 36 && charCount <= 62 ? 'ideal' : charCount < 36 ? 'short' : 'long';

  if (lengthStatus === 'ideal') {
    triggers.push('Comprimento ideal para feed mobile (36–62 caracteres)');
  }

  if (/\d+/.test(clean)) {
    triggers.push('Contém número específico');
  }

  if (/[?!]/.test(clean) || /(como|por que|porque|segredo|revelado|verdade|nunca|ninguém)/i.test(clean)) {
    triggers.push('Contém pergunta ou lacuna de curiosidade');
  }

  if (/(erro|pare|pior|impossível|antes|sem|vs|contra|mudou)/i.test(clean)) {
    triggers.push('Contém contraste direto');
  }

  if (/(2025|2026|agora|hoje|novo|passo a passo)/i.test(clean)) {
    triggers.push('Indica atualidade ou método prático');
  }

  return {
    criteriaMet: triggers.length,
    totalCriteria: 5,
    triggers,
    lengthStatus,
    charCount,
  };
}

export function formatCompactNumber(rawCount: string | number | undefined): string {
  const num = Number(rawCount);
  if (!Number.isFinite(num) || num < 0) return 'Não informado';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace('.0', '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace('.0', '')} mil`;
  return String(num);
}

export function filterEditingTools(tools: EditingTool[], category: ToolCategory): EditingTool[] {
  if (category === 'all') {
    return tools;
  }
  return tools.filter((tool) => tool.category === category);
}

export function formatSocialAdapters(title: string, summary: string, tags: string[]) {
  const cleanTags = tags
    .slice(0, 6)
    .map((t) => `#${t.replace(/[^a-zA-Z0-9À-ÿ]/g, '')}`)
    .filter((t) => t.length > 1)
    .join(' ');

  return {
    youtubeShorts: `${title.slice(0, 92)}\n\n${summary.slice(0, 140)}\n\n#Shorts ${cleanTags}`.trim(),
    tiktok: `${title.slice(0, 80)} — Assista até o final.\n\n${cleanTags} #fyp`.trim(),
    instagramReels: `${title}\n\nSalve este Reels para aplicar no seu próximo vídeo.\n\n${cleanTags}`.trim(),
    xThread: `1/ ${title}\n\n${summary.slice(0, 180)}`.slice(0, 280),
  };
}

export function buildPlaywrightAutomationScript(payload: AutomationPayload): string {
  const safeTitle = JSON.stringify(payload.title);
  const safeDesc = JSON.stringify(payload.description);
  const safeTags = JSON.stringify(payload.tags.join(', '));
  const safePrompt = JSON.stringify(payload.avatarPrompt);
  const safeAiUrl = JSON.stringify(payload.aiToolUrl || 'https://ideogram.ai');

  return `// Agente Local de Automação Multi-Abas — Pulso Studio
// Instale uma vez: npm install playwright
// Execute: node agente-pulso.mjs
import { chromium } from 'playwright';

const DADOS_CAMPANHA = {
  titulo: ${safeTitle},
  descricao: ${safeDesc},
  tags: ${safeTags},
  promptImagem: ${safePrompt},
  urlGeradorIA: ${safeAiUrl},
};

async function iniciarAutomacao() {
  const browser = await chromium.launchPersistentContext('./perfil-google-pulso', {
    headless: false,
    viewport: { width: 1440, height: 900 },
  });

  const abaYouTube = await browser.newPage();
  await abaYouTube.goto('https://studio.youtube.com');

  const abaIA = await browser.newPage();
  await abaIA.goto(DADOS_CAMPANHA.urlGeradorIA);
  await abaIA.evaluate((texto) => navigator.clipboard?.writeText(texto).catch(() => {}), DADOS_CAMPANHA.promptImagem);

  const abaTrends = await browser.newPage();
  await abaTrends.goto('https://trends.google.com/trends/explore?geo=BR');

  console.log('TÍTULO:', DADOS_CAMPANHA.titulo);
  console.log('TAGS:', DADOS_CAMPANHA.tags);
  console.log('DESCRIÇÃO:\\n', DADOS_CAMPANHA.descricao);
}

iniciarAutomacao().catch(console.error);
`;
}
