export type SceneIconId =
  | 'spark'
  | 'hourglass'
  | 'steps'
  | 'bars'
  | 'mountain'
  | 'horizon';

export interface WordTiming {
  index: number;
  text: string;
  sceneId: string;
  isKeyword: boolean;
  startMs: number;
  endMs: number;
}

export interface SubtitleChunk {
  sceneId: string;
  startMs: number;
  endMs: number;
  words: WordTiming[];
}

export interface SceneTiming {
  id: string;
  icon: SceneIconId;
  headlineTop: string;
  headlineAccent: string;
  headlineBottom: string;
  startMs: number;
  endMs: number;
  startFrame: number;
  endFrame: number;
}

export interface TimingsData {
  voice: string;
  rate: string;
  pitch: string;
  audioFile: string;
  audioDurationSec: number;
  outroSeconds: number;
  totalDurationSec: number;
  fps: number;
  durationInFrames: number;
  scenes: SceneTiming[];
  subtitleChunks: SubtitleChunk[];
  words: WordTiming[];
}
