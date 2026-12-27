import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  Easing,
  interpolate,
  registerRoot,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import timingsRaw from './generated/timings.json';
import { CinematicBackground } from './components/CinematicBackground';
import { GeometricSceneIcon } from './components/GeometricSceneIcon';
import type { SceneTiming, SubtitleChunk, TimingsData } from './types';

const { fontFamily } = loadFont('normal', {
  weights: ['500', '700', '800', '900'],
  subsets: ['latin'],
});

const timings = timingsRaw as TimingsData;

const GOLD = '#F5C542';
const WHITE = '#FFFFFF';

const findActiveScene = (frame: number): { scene: SceneTiming; index: number } => {
  for (let i = 0; i < timings.scenes.length; i++) {
    const scene = timings.scenes[i];
    if (frame >= scene.startFrame && frame < scene.endFrame) {
      return { scene, index: i };
    }
  }
  const lastIdx = timings.scenes.length - 1;
  return { scene: timings.scenes[lastIdx], index: lastIdx };
};

const findActiveSubtitleChunk = (currentMs: number): SubtitleChunk | null => {
  for (let i = 0; i < timings.subtitleChunks.length; i++) {
    const chunk = timings.subtitleChunks[i];
    const nextStart =
      i + 1 < timings.subtitleChunks.length
        ? timings.subtitleChunks[i + 1].startMs
        : chunk.endMs + 900;

    // Mantener ligeramente el bloque hasta justo antes del siguiente (salvo pausas largas)
    const holdEnd = Math.min(chunk.endMs + 420, nextStart - 20);
    if (currentMs >= chunk.startMs - 70 && currentMs <= holdEnd) {
      return chunk;
    }
  }
  return null;
};

const MainVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const { scene, index: sceneIndex } = findActiveScene(frame);
  const sceneFrame = Math.max(0, frame - scene.startFrame);
  const sceneDuration = Math.max(1, scene.endFrame - scene.startFrame);
  const framesLeftInScene = scene.endFrame - frame;
  const isLastScene = sceneIndex === timings.scenes.length - 1;

  // Entrada y salida suave del titular de escena
  const headlineSpring = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 14, stiffness: 105, mass: 0.85 },
  });

  const headlineExit = isLastScene
    ? 1
    : interpolate(framesLeftInScene, [0, 12], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.in(Easing.cubic),
      });

  const headlineOpacity =
    interpolate(sceneFrame, [0, 12], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) * headlineExit;

  // Pulso dorado sutil al iniciar cada escena o acento
  const impactStrength = interpolate(sceneFrame, [0, 6, 32], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  // Línea horizontal decorativa bajo el titular
  const accentBarWidth = interpolate(sceneFrame, [4, 28], [0, 118], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Subtítulo sincronizado palabra por palabra
  const activeChunk = findActiveSubtitleChunk(currentMs);
  const chunkAgeMs = activeChunk ? Math.max(0, currentMs - activeChunk.startMs) : 0;
  const chunkFadeIn = activeChunk
    ? interpolate(chunkAgeMs, [0, 110], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;
  const chunkLift = activeChunk
    ? interpolate(chunkAgeMs, [0, 130], [14, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      })
    : 0;

  // Progreso general del video
  const progress = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Fundido final cinematográfico
  const globalFadeOut = interpolate(frame, [durationInFrames - 26, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

  const sceneLabel = String(sceneIndex + 1).padStart(2, '0');
  const totalScenesLabel = String(timings.scenes.length).padStart(2, '0');

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', fontFamily }}>
      <Audio src={staticFile(timings.audioFile)} />

      <div style={{ position: 'absolute', inset: 0, opacity: globalFadeOut }}>
        <CinematicBackground impactStrength={impactStrength} />

        {/* Indicador minimalista de capítulo */}
        <div
          style={{
            position: 'absolute',
            top: 146,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 14,
            letterSpacing: '0.28em',
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          <span style={{ color: GOLD }}>{sceneLabel}</span>
          <span style={{ color: 'rgba(255, 255, 255, 0.28)' }}>—</span>
          <span style={{ color: 'rgba(255, 255, 255, 0.48)' }}>{totalScenesLabel}</span>
        </div>

        {/* Titular principal en parte superior/media */}
        <div
          style={{
            position: 'absolute',
            top: 256,
            left: 84,
            right: 84,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            opacity: headlineOpacity,
            transform: `translateY(${interpolate(headlineSpring, [0, 1], [34, 0])}px) scale(${interpolate(headlineSpring, [0, 1], [0.94, 1])})`,
          }}
        >
          {scene.headlineTop && (
            <div
              style={{
                color: WHITE,
                fontSize: 64,
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: '-0.025em',
                textTransform: 'uppercase',
              }}
            >
              {scene.headlineTop}
            </div>
          )}

          <div
            style={{
              color: GOLD,
              fontSize: scene.headlineBottom ? 78 : 82,
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              textTransform: 'uppercase',
              marginTop: 6,
              textShadow: '0 0 42px rgba(245, 197, 66, 0.34)',
            }}
          >
            {scene.headlineAccent}
          </div>

          {scene.headlineBottom && (
            <div
              style={{
                color: WHITE,
                fontSize: 58,
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: '-0.02em',
                textTransform: 'uppercase',
                marginTop: 8,
              }}
            >
              {scene.headlineBottom}
            </div>
          )}

          <div
            style={{
              marginTop: 34,
              height: 4,
              width: accentBarWidth,
              borderRadius: 999,
              backgroundColor: GOLD,
              boxShadow: '0 0 18px rgba(245, 197, 66, 0.5)',
              opacity: 0.92,
            }}
          />
        </div>

        {/* Silueta / ícono geométrico minimalista centrado */}
        <div
          style={{
            position: 'absolute',
            top: 678,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            opacity: headlineExit,
          }}
        >
          <GeometricSceneIcon
            icon={scene.icon}
            sceneFrame={sceneFrame}
            sceneDurationFrames={sceneDuration}
          />
        </div>

        {/* Subtítulos sincronizados al ritmo real de la voz */}
        <div
          style={{
            position: 'absolute',
            bottom: 278,
            left: 96,
            right: 96,
            minHeight: 180,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          {activeChunk && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'baseline',
                columnGap: 18,
                rowGap: 10,
                opacity: chunkFadeIn,
                transform: `translateY(${chunkLift}px)`,
                textShadow: '0 6px 26px rgba(0, 0, 0, 0.92)',
              }}
            >
              {activeChunk.words.map((word) => {
                const isActive =
                  currentMs >= word.startMs - 25 && currentMs <= word.endMs + 95;
                const isPast = currentMs > word.endMs + 95;

                const wordColor = word.isKeyword
                  ? isActive || isPast
                    ? GOLD
                    : 'rgba(245, 197, 66, 0.52)'
                  : isActive
                    ? WHITE
                    : isPast
                      ? 'rgba(255, 255, 255, 0.88)'
                      : 'rgba(255, 255, 255, 0.36)';

                return (
                  <span
                    key={word.index}
                    style={{
                      display: 'inline-block',
                      fontSize: word.isKeyword ? 56 : 50,
                      fontWeight: word.isKeyword ? 900 : 700,
                      lineHeight: 1.24,
                      letterSpacing: '-0.02em',
                      color: wordColor,
                      transform: isActive ? 'scale(1.07)' : 'scale(1)',
                      textShadow:
                        word.isKeyword && isActive
                          ? '0 0 28px rgba(245, 197, 66, 0.55), 0 6px 24px rgba(0,0,0,0.95)'
                          : '0 6px 24px rgba(0, 0, 0, 0.95)',
                    }}
                  >
                    {word.text}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Barra de progreso minimalista */}
        <div
          style={{
            position: 'absolute',
            bottom: 132,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 240,
            height: 3,
            borderRadius: 999,
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress * 100}%`,
              backgroundColor: GOLD,
              boxShadow: '0 0 10px rgba(245, 197, 66, 0.65)',
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MainVideo"
      component={MainVideo}
      durationInFrames={timings.durationInFrames}
      fps={timings.fps}
      width={1080}
      height={1920}
    />
  );
};

registerRoot(RemotionRoot);
