import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeTitleStructure,
  buildPlaywrightAutomationScript,
  filterEditingTools,
  formatCompactNumber,
  formatSocialAdapters,
  parseYouTubeInput,
  type EditingTool,
} from './channelLogic.ts';

test('parseYouTubeInput identifies channel handle, channel URL, video URL, and query', () => {
  const handle = parseYouTubeInput('@manualdomundo');
  assert.equal(handle.valid, true);
  assert.equal(handle.kind, 'handle');
  assert.equal(handle.normalizedUrl, 'https://www.youtube.com/@manualdomundo');

  const channelUrl = parseYouTubeInput('https://www.youtube.com/@mkbhd/videos');
  assert.equal(channelUrl.valid, true);
  assert.equal(channelUrl.kind, 'channel');
  assert.equal(channelUrl.identifier, '@mkbhd');

  const shortUrl = parseYouTubeInput('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(shortUrl.valid, true);
  assert.equal(shortUrl.kind, 'video');
  assert.equal(shortUrl.identifier, 'dQw4w9WgXcQ');

  const empty = parseYouTubeInput('   ');
  assert.equal(empty.valid, false);
});

test('analyzeTitleStructure evaluates objective structural criteria accurately', () => {
  const strong = analyzeTitleStructure('Como Criei Um Canal Novo Sem Aparecer em 7 Dias?');
  assert.equal(strong.lengthStatus, 'ideal');
  assert.ok(strong.criteriaMet >= 3);
  assert.ok(strong.triggers.includes('Contém número específico'));

  const weak = analyzeTitleStructure('Vídeo teste');
  assert.equal(weak.lengthStatus, 'short');
  assert.ok(weak.criteriaMet < strong.criteriaMet);
});

test('formatCompactNumber formats real YouTube API counts cleanly', () => {
  assert.equal(formatCompactNumber('19400000'), '19.4M');
  assert.equal(formatCompactNumber(1500), '1.5 mil');
  assert.equal(formatCompactNumber(undefined), 'Não informado');
});

test('filterEditingTools filters by category cleanly', () => {
  const sampleTools: EditingTool[] = [
    {
      id: 'capcut',
      name: 'CapCut',
      category: 'pc-fraco',
      platforms: 'Windows, macOS, Web',
      learningCurve: 'Muito fácil',
      watermark: 'Sem marca d’água (plano grátis)',
      bestFor: 'Shorts e ritmo dinâmico',
      strengths: ['Legenda automática'],
      url: 'https://www.capcut.com',
    },
    {
      id: 'davinci',
      name: 'DaVinci Resolve',
      category: 'profissional',
      platforms: 'Windows, macOS, Linux',
      learningCurve: 'Intermediária',
      watermark: 'Zero marca d’água',
      bestFor: 'Documentários e cor',
      strengths: ['Color grading cinema'],
      url: 'https://www.blackmagicdesign.com',
    },
  ];

  assert.equal(filterEditingTools(sampleTools, 'all').length, 2);
  assert.equal(filterEditingTools(sampleTools, 'pc-fraco').length, 1);
  assert.equal(filterEditingTools(sampleTools, 'profissional')[0].id, 'davinci');
});

test('formatSocialAdapters produces bounded platform copy and buildPlaywrightAutomationScript embeds title', () => {
  const social = formatSocialAdapters(
    'Estrutura de Roteiro para Vídeos Longos',
    'Como organizar os primeiros 15 segundos para manter a audiência.',
    ['youtube', 'roteiro', 'edicao']
  );
  assert.ok(social.youtubeShorts.includes('#Shorts'));
  assert.ok(social.xThread.length <= 280);

  const script = buildPlaywrightAutomationScript({
    channelName: 'Pulso Lab',
    title: 'Teste Real 2026',
    description: 'Descrição SEO',
    tags: ['roteiro', 'youtube'],
    avatarPrompt: 'minimalist creator portrait',
    aiToolUrl: 'https://ideogram.ai',
  });
  assert.ok(script.includes('Teste Real 2026'));
  assert.ok(script.includes('https://studio.youtube.com'));
});
