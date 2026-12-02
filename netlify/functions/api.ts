import {
  analyzeChannelWithAI,
  fetchViralTrendsWithAI,
  generateViralScriptWithAI,
  getHealthStatus,
  searchYouTubeWithAI,
} from '../../src/server/aiService.ts';
import type { VideoFormat } from '../../src/types/studio.ts';

interface NetlifyEvent {
  path: string;
  httpMethod: string;
  body: string | null;
}

export const handler = async (event: NetlifyEvent) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const route = event.path.replace(/^\/\.netlify\/functions\/api/, '').replace(/^\/api/, '');

  try {
    if (event.httpMethod === 'GET' && route === '/health') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(getHealthStatus()),
      };
    }

    const body = event.body ? (JSON.parse(event.body) as Record<string, string>) : {};

    if (event.httpMethod === 'POST' && route === '/analyze-channel') {
      const result = await analyzeChannelWithAI({
        urlOrHandle: body.urlOrHandle || '',
        niche: body.niche,
      });
      return { statusCode: 200, headers, body: JSON.stringify(result) };
    }

    if (event.httpMethod === 'POST' && route === '/search-youtube') {
      const result = await searchYouTubeWithAI({
        query: body.query || '',
        format: body.format,
      });
      return { statusCode: 200, headers, body: JSON.stringify(result) };
    }

    if (event.httpMethod === 'POST' && route === '/generate-script') {
      const result = await generateViralScriptWithAI({
        niche: body.niche || '',
        topic: body.topic || '',
        format: (body.format as VideoFormat) || 'long',
        referenceChannel: body.referenceChannel,
      });
      return { statusCode: 200, headers, body: JSON.stringify(result) };
    }

    if (event.httpMethod === 'POST' && route === '/trends') {
      const result = await fetchViralTrendsWithAI({
        niche: body.niche || '',
        region: body.region,
      });
      return { statusCode: 200, headers, body: JSON.stringify(result) };
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: `Rota não encontrada: ${route}` }),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro interno na função Netlify.';
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: message }),
    };
  }
};
