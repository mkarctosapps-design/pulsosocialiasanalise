export type StudioTab =
  | 'analyzer'
  | 'blueprint'
  | 'scripts'
  | 'trends'
  | 'automation';

export type VideoFormat = 'long' | 'shorts' | 'documentary';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface VisualImageStyle {
  imageTypes: string;
  colorGrading: string;
  overlaysAndGraphics: string;
  thumbnailAesthetics: string;
}

export interface EditingDNA {
  cutPacing: string;
  cameraAndZooms: string;
  soundDesignAndSFX: string;
  captionsAndText: string;
  brollRatio: string;
}

export interface EditingPresetGuide {
  recommendedSoftware: string;
  pacingRule: string;
  captionPreset: string;
  sfxKit: string[];
  visualAssetWorkflow: string;
}

export interface AnalyzedVideo {
  title: string;
  videoUrl: string;
  views: string;
  likes: string;
  hookAnalysis: string;
  whyItWentViral: string;
  retentionTrigger: string;
  visualStyle?: string;
  editingStyle?: string;
}

export interface RecommendedAITool {
  name: string;
  role: string;
  freePlan: string;
  url: string;
  bestFor: string;
}

export interface LaunchStep {
  step: number;
  title: string;
  detail: string;
}

export interface ChannelAnalysisResult {
  channelName: string;
  handle: string;
  niche: string;
  subscriberCount: string;
  totalViews: string;
  videoCount: string;
  dataSource: 'youtube-api' | 'google-search';
  summary: string;
  winningFormula: {
    hookStyle: string;
    pacing: string;
    retentionDrivers: string[];
    thumbnailPattern: string;
    uploadCadence: string;
    visualImageStyle: VisualImageStyle;
    editingDNA: EditingDNA;
  };
  analyzedVideos: AnalyzedVideo[];
  cloneBlueprint: {
    channelNameIdeas: string[];
    handleSuggestions: string[];
    avatarPrompt: string;
    bannerPrompt: string;
    visualPalette: string[];
    recommendedAITools: RecommendedAITool[];
    stepByStepLaunch: LaunchStep[];
    editingPresetGuide: EditingPresetGuide;
  };
  sources: GroundingSource[];
  modelUsed: string;
}

export interface YouTubeSearchResult {
  query: string;
  dataSource: 'youtube-api' | 'google-search';
  channels: Array<{
    name: string;
    handle: string;
    niche: string;
    whyWatch: string;
    url: string;
  }>;
  videos: Array<{
    title: string;
    channel: string;
    views: string;
    angle: string;
    viralTrigger: string;
    url: string;
  }>;
  contentGaps: string[];
  sources: GroundingSource[];
  modelUsed: string;
}

export interface ScriptSegment {
  timecode: string;
  section: string;
  spokenScript: string;
  visualBroll: string;
  editingCue: string;
  retentionHook: string;
}

export interface GeneratedScriptResult {
  topic: string;
  niche: string;
  format: VideoFormat;
  titleOptions: Array<{
    title: string;
    trigger: string;
    rationale: string;
  }>;
  description: string;
  tags: string[];
  retentionTarget: {
    hookSeconds: string;
    firstMinuteGoal: string;
    avgViewDurationTarget: string;
  };
  timeline: ScriptSegment[];
  boostIdeas: Array<{
    phase: string;
    action: string;
    expectedEffect: string;
  }>;
  socialDistribution: {
    tiktok: string;
    reels: string;
    xThread: string;
    shorts: string;
  };
  modelUsed: string;
}

export interface TrendRadarResult {
  niche: string;
  region: string;
  trends: Array<{
    topic: string;
    momentumSignal: string;
    whyNow: string;
    suggestedTitle: string;
    angleToStandOut: string;
    searchContext: string;
  }>;
  optimizedTitles: Array<{
    title: string;
    trigger: string;
    rationale: string;
  }>;
  beyondAlgorithmMoves: string[];
  sources: GroundingSource[];
  modelUsed: string;
}

export interface ModelOption {
  id: string;
  label: string;
  provider: 'gemini' | 'openrouter';
  available: boolean;
  tier: string;
}

export interface HealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  youtubeApiConfigured: boolean;
  openRouterConfigured: boolean;
}
