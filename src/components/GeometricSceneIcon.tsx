import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { SceneIconId } from '../types';

const GOLD = '#F5C542';
const WHITE = '#FFFFFF';

interface GeometricSceneIconProps {
  icon: SceneIconId;
  sceneFrame: number;
  sceneDurationFrames: number;
}

export const GeometricSceneIcon: React.FC<GeometricSceneIconProps> = ({
  icon,
  sceneFrame,
  sceneDurationFrames,
}) => {
  const { fps } = useVideoConfig();
  const globalFrame = useCurrentFrame();

  const enter = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 15, stiffness: 85, mass: 0.9 },
  });

  const progress = interpolate(sceneFrame, [0, Math.max(1, sceneDurationFrames - 10)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const floatY = Math.sin(globalFrame / 28) * 7;

  return (
    <div
      style={{
        width: 460,
        height: 460,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `translateY(${floatY + interpolate(enter, [0, 1], [34, 0])}px) scale(${interpolate(enter, [0, 1], [0.84, 1])})`,
        opacity: interpolate(sceneFrame, [0, 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        }),
      }}
    >
      <svg width={460} height={460} viewBox="0 0 460 460" fill="none">
        {icon === 'spark' && <SparkIcon frame={sceneFrame} progress={progress} fps={fps} />}
        {icon === 'hourglass' && <HourglassIcon frame={sceneFrame} progress={progress} fps={fps} />}
        {icon === 'steps' && <StepsIcon frame={sceneFrame} progress={progress} fps={fps} />}
        {icon === 'bars' && <BarsIcon frame={sceneFrame} progress={progress} fps={fps} />}
        {icon === 'mountain' && <MountainIcon frame={sceneFrame} progress={progress} fps={fps} />}
        {icon === 'horizon' && <HorizonIcon frame={sceneFrame} progress={progress} fps={fps} />}
      </svg>
    </div>
  );
};

interface InnerIconProps {
  frame: number;
  progress: number;
  fps: number;
}

const SparkIcon: React.FC<InnerIconProps> = ({ frame, fps }) => {
  const pulse = 1 + Math.sin(frame / 18) * 0.08;
  const ring1 = spring({ frame, fps, config: { damping: 18, stiffness: 60 } });
  const ring2 = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 18, stiffness: 55 } });
  const rot = frame * 0.22;

  return (
    <g transform="translate(230 230)">
      {/* Anillos concéntricos minimalistas */}
      <circle
        r={170 * ring2}
        stroke={WHITE}
        strokeOpacity={0.14}
        strokeWidth={1.5}
        strokeDasharray="6 14"
        transform={`rotate(${-rot * 0.5})`}
      />
      <circle
        r={122 * ring1}
        stroke={WHITE}
        strokeOpacity={0.34}
        strokeWidth={2}
      />
      {/* Ejes de mira */}
      <g stroke={WHITE} strokeOpacity={0.28} strokeWidth={1.5}>
        <line x1={-195} y1={0} x2={-142} y2={0} />
        <line x1={142} y1={0} x2={195} y2={0} />
        <line x1={0} y1={-195} x2={0} y2={-142} />
        <line x1={0} y1={142} x2={0} y2={195} />
      </g>
      {/* Silueta geométrica central (chispa de inicio) */}
      <path
        d="M 0 -92 L 20 -20 L 92 0 L 20 20 L 0 92 L -20 20 L -92 0 L -20 -20 Z"
        fill={WHITE}
        fillOpacity={0.94}
        transform={`scale(${pulse})`}
      />
      <circle r={24 * pulse} fill={GOLD} opacity={0.28} />
      <circle r={12} fill={GOLD} />
    </g>
  );
};

const HourglassIcon: React.FC<InnerIconProps> = ({ frame, progress }) => {
  const tilt = Math.sin(frame / 42) * 2.5;
  const topSandHeight = interpolate(progress, [0, 1], [86, 18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bottomSandHeight = interpolate(progress, [0, 1], [14, 88], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dropOffset = (frame * 6) % 72;

  return (
    <g transform={`translate(230 230) rotate(${tilt})`}>
      {/* Tapas superior e inferior */}
      <rect x={-118} y={-152} width={236} height={14} rx={7} fill={WHITE} />
      <rect x={-118} y={138} width={236} height={14} rx={7} fill={WHITE} />

      {/* Silueta de cristal geométrico */}
      <path
        d="M -92 -138 L 92 -138 L 92 -102 L 16 0 L 92 102 L 92 138 L -92 138 L -92 102 L -16 0 L -92 -102 Z"
        stroke={WHITE}
        strokeWidth={5}
        strokeLinejoin="round"
        fill="rgba(255,255,255,0.03)"
      />

      {/* Arena superior (blanca minimalista) */}
      <clipPath id="hgTop">
        <path d="M -82 -128 L 82 -128 L 82 -100 L 10 -6 L -10 -6 L -82 -100 Z" />
      </clipPath>
      <rect
        x={-90}
        y={-12 - topSandHeight}
        width={180}
        height={topSandHeight}
        fill={WHITE}
        fillOpacity={0.85}
        clipPath="url(#hgTop)"
      />

      {/* Arena inferior acumulándose en dorado */}
      <clipPath id="hgBottom">
        <path d="M -82 128 L 82 128 L 82 100 L 10 6 L -10 6 L -82 100 Z" />
      </clipPath>
      <rect
        x={-90}
        y={128 - bottomSandHeight}
        width={180}
        height={bottomSandHeight}
        fill={GOLD}
        fillOpacity={0.92}
        clipPath="url(#hgBottom)"
      />

      {/* Flujo dorado cayendo */}
      <line x1={0} y1={-4} x2={0} y2={122} stroke={GOLD} strokeWidth={3} strokeOpacity={0.65} />
      <circle cx={0} cy={12 + dropOffset} r={4.5} fill={GOLD} />
      <circle cx={0} cy={12 + ((dropOffset + 36) % 72)} r={3.5} fill={WHITE} opacity={0.9} />
    </g>
  );
};

const StepsIcon: React.FC<InnerIconProps> = ({ frame, progress, fps }) => {
  const stepCount = 5;
  const activeStep = Math.min(stepCount - 1, Math.floor(progress * stepCount));

  return (
    <g transform="translate(56 64)">
      {/* Base horizontal */}
      <line x1={0} y1={328} x2={348} y2={328} stroke={WHITE} strokeOpacity={0.3} strokeWidth={2} />

      {/* Escalones geométricos con entrada spring escalonada */}
      {Array.from({ length: stepCount }, (_, i) => {
        const s = spring({
          frame: Math.max(0, frame - i * 8),
          fps,
          config: { damping: 14, stiffness: 95 },
        });
        const barW = 54;
        const gap = 14;
        const x = 12 + i * (barW + gap);
        const h = (i + 1) * 52;
        const y = 328 - h * s;
        const isLast = i === stepCount - 1;
        const isReached = i <= activeStep;

        return (
          <g key={`step-${i}`}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={Math.max(0, h * s)}
              rx={5}
              fill={isLast ? GOLD : WHITE}
              fillOpacity={isLast ? 0.96 : isReached ? 0.88 : 0.25}
            />
            {isLast && (
              <circle
                cx={x + barW / 2}
                cy={y - 34 + Math.sin(frame / 16) * 4}
                r={13}
                fill={WHITE}
              />
            )}
          </g>
        );
      })}

      {/* Esfera que asciende sobre los escalones */}
      {(() => {
        const t = interpolate(progress, [0.1, 0.85], [0, stepCount - 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const idx = Math.floor(t);
        const frac = t - idx;
        const barW = 54;
        const gap = 14;
        const currentX = 12 + idx * (barW + gap) + barW / 2;
        const nextX = 12 + Math.min(stepCount - 1, idx + 1) * (barW + gap) + barW / 2;
        const currentY = 328 - (idx + 1) * 52 - 18;
        const nextY = 328 - (Math.min(stepCount - 1, idx + 1) + 1) * 52 - 18;
        const arc = Math.sin(frac * Math.PI) * 38;
        const ballX = currentX + (nextX - currentX) * frac;
        const ballY = currentY + (nextY - currentY) * frac - arc;

        return (
          <g>
            <circle cx={ballX} cy={ballY} r={19} fill={GOLD} opacity={0.25} />
            <circle cx={ballX} cy={ballY} r={11} fill={GOLD} />
          </g>
        );
      })()}
    </g>
  );
};

const BarsIcon: React.FC<InnerIconProps> = ({ frame, progress, fps }) => {
  const heights = [48, 66, 92, 128, 174, 232, 296];
  const barW = 34;
  const gap = 18;
  const startX = 56;
  const baseY = 376;

  return (
    <g>
      {/* Líneas guía horizontales sutiles */}
      {[120, 205, 290, 376].map((y) => (
        <line
          key={`gl-${y}`}
          x1={42}
          y1={y}
          x2={418}
          y2={y}
          stroke={WHITE}
          strokeOpacity={y === 376 ? 0.45 : 0.1}
          strokeWidth={y === 376 ? 2.5 : 1}
        />
      ))}

      {heights.map((h, i) => {
        const s = spring({
          frame: Math.max(0, frame - i * 7),
          fps,
          config: { damping: 14, stiffness: 88 },
        });
        const isTop = i === heights.length - 1;
        const x = startX + i * (barW + gap);
        const curH = h * s;

        return (
          <g key={`bar-${i}`}>
            <rect
              x={x}
              y={baseY - curH}
              width={barW}
              height={Math.max(0, curH)}
              rx={4}
              fill={isTop ? GOLD : WHITE}
              fillOpacity={isTop ? 0.98 : 0.25 + (i / heights.length) * 0.65}
            />
            <circle
              cx={x + barW / 2}
              cy={baseY - curH - 14}
              r={isTop ? 7 : 4}
              fill={isTop ? GOLD : WHITE}
              opacity={s}
            />
          </g>
        );
      })}

      {/* Curva exponencial de constancia */}
      <path
        d={`M ${startX + 17} ${baseY - 62} Q 220 302 ${startX + 6 * (barW + gap) + 17} ${baseY - 310}`}
        stroke={GOLD}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeOpacity={interpolate(progress, [0.15, 0.7], [0, 0.95], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })}
        strokeDasharray="460"
        strokeDashoffset={interpolate(progress, [0.15, 0.7], [460, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })}
      />
    </g>
  );
};

const MountainIcon: React.FC<InnerIconProps> = ({ frame, progress, fps }) => {
  const reveal = spring({ frame, fps, config: { damping: 16, stiffness: 75 } });
  const beaconPulse = 1 + Math.sin(frame / 14) * 0.2;

  return (
    <g transform={`translate(0 ${interpolate(reveal, [0, 1], [32, 0])})`}>
      {/* Montaña trasera secundaria */}
      <polygon
        points="68,364 176,192 284,364"
        fill="rgba(255,255,255,0.08)"
        stroke={WHITE}
        strokeOpacity={0.38}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* Montaña principal */}
      <polygon
        points="118,364 256,118 396,364"
        fill="rgba(255,255,255,0.12)"
        stroke={WHITE}
        strokeWidth={4.5}
        strokeLinejoin="round"
      />
      {/* Cara iluminada de la cumbre */}
      <polygon
        points="256,118 308,210 264,200 242,226 218,186"
        fill={WHITE}
        fillOpacity={0.92}
      />
      {/* Ruta ascendente hacia la cima */}
      <path
        d="M 180 364 C 215 322, 275 316, 250 272 C 232 242, 282 224, 256 146"
        stroke={GOLD}
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray="10 12"
        strokeDashoffset={interpolate(progress, [0, 1], [360, 0])}
      />
      {/* Señal / Faro en la cima */}
      <defs>
        <radialGradient id="beaconGlow">
          <stop offset="0%" stopColor={GOLD} stopOpacity="0.65" />
          <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={256} cy={62} r={34 * beaconPulse} fill="url(#beaconGlow)" />
      <line x1={256} y1={118} x2={256} y2={62} stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
      <polygon points="256,62 308,78 256,94" fill={GOLD} />
      {/* Base */}
      <line x1={44} y1={364} x2={416} y2={364} stroke={WHITE} strokeOpacity={0.5} strokeWidth={3} />
    </g>
  );
};

const HorizonIcon: React.FC<InnerIconProps> = ({ frame, progress, fps }) => {
  const rise = spring({ frame, fps, config: { damping: 18, stiffness: 55 } });
  const sunY = interpolate(rise, [0, 1], [312, 246]);
  const rays = 12;
  const rot = frame * 0.14;
  const haloScale = 1 + Math.sin(frame / 22) * 0.06;

  return (
    <g>
      <defs>
        <clipPath id="aboveHorizon">
          <rect x={0} y={0} width={460} height={290} />
        </clipPath>
        <radialGradient id="sunHaloGrad">
          <stop offset="0%" stopColor={GOLD} stopOpacity="0.38" />
          <stop offset="55%" stopColor={GOLD} stopOpacity="0.14" />
          <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Halo dorado suave */}
      <g clipPath="url(#aboveHorizon)">
        <circle
          cx={230}
          cy={sunY}
          r={186 * haloScale}
          fill="url(#sunHaloGrad)"
        />
        {/* Rayos geométricos */}
        <g transform={`translate(230 ${sunY}) rotate(${rot})`}>
          {Array.from({ length: rays }, (_, i) => {
            const angle = (i / rays) * Math.PI * 2;
            const inner = 104;
            const outer = i % 2 === 0 ? 168 : 142;
            return (
              <line
                key={`ray-${i}`}
                x1={Math.cos(angle) * inner}
                y1={Math.sin(angle) * inner}
                x2={Math.cos(angle) * outer}
                y2={Math.sin(angle) * outer}
                stroke={i % 3 === 0 ? GOLD : WHITE}
                strokeOpacity={i % 3 === 0 ? 0.9 : 0.45}
                strokeWidth={i % 2 === 0 ? 3.5 : 2}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Sol geométrico blanco con aro dorado */}
        <circle cx={230} cy={sunY} r={82} fill={WHITE} />
        <circle
          cx={230}
          cy={sunY}
          r={92}
          stroke={GOLD}
          strokeWidth={4}
          strokeOpacity={0.9}
        />
      </g>

      {/* Línea de horizonte */}
      <line x1={38} y1={290} x2={422} y2={290} stroke={WHITE} strokeWidth={4} strokeLinecap="round" />

      {/* Reflejos minimalistas bajo el horizonte */}
      {[124, 92, 60, 34].map((w, i) => (
        <line
          key={`ref-${i}`}
          x1={230 - w * (0.9 + progress * 0.12)}
          y1={314 + i * 24}
          x2={230 + w * (0.9 + progress * 0.12)}
          y2={314 + i * 24}
          stroke={i === 0 ? GOLD : WHITE}
          strokeWidth={i === 0 ? 4 : 2.5}
          strokeOpacity={0.75 - i * 0.16}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
};
