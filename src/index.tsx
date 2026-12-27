import React from 'react';
import {
  AbsoluteFill,
  Composition,
  Easing,
  interpolate,
  registerRoot,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

const MainVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Entrada con resorte para el título principal
  const titleSpring = spring({
    frame,
    fps,
    config: {
      damping: 14,
      stiffness: 90,
      mass: 0.8,
    },
  });

  const titleOpacity = interpolate(frame, [0, 25], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const titleTranslateY = interpolate(titleSpring, [0, 1], [60, 0]);
  const titleScale = interpolate(titleSpring, [0, 1], [0.85, 1]);

  // Entrada escalonada para la línea decorativa
  const lineWidth = interpolate(frame, [18, 55], [0, 260], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Entrada escalonada para el subtítulo
  const subtitleOpacity = interpolate(frame, [28, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const subtitleTranslateY = interpolate(frame, [28, 58], [32, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Movimiento continuo suave durante todo el video
  const floatY = Math.sin(frame / 28) * 12;
  const glowScale = 1 + Math.sin(frame / 45) * 0.08;

  // Fundido de salida al final de la composición
  const exitOpacity = interpolate(
    frame,
    [durationInFrames - 30, durationInFrames],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    },
  );

  return (
    <AbsoluteFill
      style={{
        background:
          'linear-gradient(180deg, #0b1120 0%, #1e1b4b 50%, #0b1120 100%)',
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily:
          'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Resplandor ambiental animado */}
      <div
        style={{
          position: 'absolute',
          width: 760,
          height: 760,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(99, 102, 241, 0.35) 0%, rgba(15, 23, 42, 0) 70%)',
          transform: `scale(${glowScale})`,
          opacity: exitOpacity,
        }}
      />

      {/* Bloque de texto centrado */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '0 80px',
          opacity: exitOpacity,
          transform: `translateY(${floatY}px)`,
        }}
      >
        <h1
          style={{
            margin: 0,
            color: '#f8fafc',
            fontSize: 96,
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
            opacity: titleOpacity,
            transform: `translateY(${titleTranslateY}px) scale(${titleScale})`,
            textShadow: '0 10px 40px rgba(0, 0, 0, 0.45)',
          }}
        >
          Hola Remotion
        </h1>

        <div
          style={{
            height: 8,
            width: lineWidth,
            borderRadius: 999,
            background: 'linear-gradient(90deg, #38bdf8 0%, #818cf8 100%)',
            marginTop: 40,
            marginBottom: 40,
          }}
        />

        <p
          style={{
            margin: 0,
            color: '#cbd5e1',
            fontSize: 44,
            fontWeight: 500,
            lineHeight: 1.4,
            maxWidth: 820,
            opacity: subtitleOpacity,
            transform: `translateY(${subtitleTranslateY}px)`,
          }}
        >
          Video vertical 1080×1920 a 30 fps
        </p>
      </div>
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MainVideo"
      component={MainVideo}
      durationInFrames={1800}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};

registerRoot(RemotionRoot);
