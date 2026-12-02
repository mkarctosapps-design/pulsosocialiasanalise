import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  analyzeChannelWithAI,
  fetchViralTrendsWithAI,
  generateViralScriptWithAI,
  getHealthStatus,
  searchYouTubeWithAI,
} from './src/server/aiService.ts';
import type { VideoFormat } from './src/types/studio.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApiRouter() {
  const router = express.Router();
  router.use(express.json({ limit: '1mb' }));

  router.get('/health', (_req, res) => {
    res.json(getHealthStatus());
  });

  router.post('/analyze-channel', async (req, res) => {
    try {
      const { urlOrHandle, niche } = req.body as {
        urlOrHandle?: string;
        niche?: string;
      };
      if (!urlOrHandle || typeof urlOrHandle !== 'string' || !urlOrHandle.trim()) {
        res.status(400).json({ error: 'Informe o link ou @handle do canal ou vídeo do YouTube.' });
        return;
      }
      const result = await analyzeChannelWithAI({
        urlOrHandle: urlOrHandle.trim(),
        niche: niche?.trim(),
      });
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao analisar canal.';
      res.status(500).json({ error: message });
    }
  });

  router.post('/search-youtube', async (req, res) => {
    try {
      const { query, format } = req.body as {
        query?: string;
        format?: string;
      };
      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Informe um termo para buscar no YouTube.' });
        return;
      }
      const result = await searchYouTubeWithAI({
        query: query.trim(),
        format,
      });
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao buscar no YouTube.';
      res.status(500).json({ error: message });
    }
  });

  router.post('/generate-script', async (req, res) => {
    try {
      const { niche, topic, format, referenceChannel } = req.body as {
        niche?: string;
        topic?: string;
        format?: VideoFormat;
        referenceChannel?: string;
      };
      if (!niche?.trim() || !topic?.trim()) {
        res.status(400).json({ error: 'Informe o nicho e o tema do vídeo.' });
        return;
      }
      const result = await generateViralScriptWithAI({
        niche: niche.trim(),
        topic: topic.trim(),
        format: format || 'long',
        referenceChannel: referenceChannel?.trim(),
      });
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao gerar roteiro viral.';
      res.status(500).json({ error: message });
    }
  });

  router.post('/trends', async (req, res) => {
    try {
      const { niche, region } = req.body as {
        niche?: string;
        region?: string;
      };
      if (!niche?.trim()) {
        res.status(400).json({ error: 'Informe um nicho para monitorar tendências.' });
        return;
      }
      const result = await fetchViralTrendsWithAI({
        niche: niche.trim(),
        region: region?.trim() || 'Brasil & Global',
      });
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao buscar tendências.';
      res.status(500).json({ error: message });
    }
  });

  return router;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use('/api', createApiRouter());

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      plugins: disableHmr
        ? [
            {
              name: 'disable-hmr-client-websocket',
              enforce: 'post',
              transform(code, id) {
                const cleanId = id.split('?')[0].replace(/\\/g, '/');
                if (cleanId.endsWith('/vite/dist/client/client.mjs')) {
                  return code.replace(
                    /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
                    'const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });'
                  );
                }
                return null;
              },
            },
          ]
        : [],
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Pulso Studio server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
