import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

interface CinematicBackgroundProps {
  impactStrength: number;
}

// Partículas deterministas (sin Math.random) para mantener el render reproducible
const DUST_PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const seed = (i * 9301 + 49297) % 233280;
  const seed2 = ((i + 7) * 7919 + 104729) % 233280;
  const x = 110 + (seed / 233280) * 860;
  const baseY = 140 + (seed2 / 233280) * 1500;
  const size = 2 + (i % 3) * 1.4;
  const speed = 0.25 + (i % 5) * 0.12;
  const phase = i * 1.15;
  return { x, baseY, size, speed, phase };
});

export const CinematicBackground: React.FC<CinematicBackgroundProps> = ({
  impactStrength,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  // Respiración muy sutil del foco radial superior
  const spotBreath = 1 + Math.sin(frame / 55) * 0.045;
  const spotOpacity = 0.2 + Math.sin(frame / 70) * 0.025 + impactStrength * 0.06;

  // Movimiento lento hacia adelante de la cuadrícula de perspectiva
  const gridOffset = (frame * 0.0085) % 1;
  const horizonY = 1130;
  const vanishX = width / 2;
  const vanishY = horizonY - 80;

  // Líneas verticales en perspectiva desde el punto de fuga hacia el borde inferior
  const rayCount = 14;
  const verticalRays = Array.from({ length: rayCount + 1 }, (_, i) => {
    const t = i / rayCount - 0.5; // -0.5 .. 0.5
    const bottomX = vanishX + t * width * 3.1;
    const topX = vanishX + (bottomX - vanishX) * 0.08;
    const topY = horizonY;
    return { x1: topX, y1: topY, x2: bottomX, y2: height };
  });

  // Líneas horizontales con espaciado cuadrático para simular profundidad 3D
  const hLineCount = 11;
  const horizontalLines = Array.from({ length: hLineCount }, (_, i) => {
    const raw = (i + gridOffset) / hLineCount;
    const depth = raw * raw; // más densidad cerca del horizonte
    const y = horizonY + depth * (height - horizonY);
    const opacity = interpolate(raw, [0, 0.25, 0.9, 1], [0, 0.95, 0.7, 0.25]);
    return { y, opacity };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
      {/* Foco de luz radial cinematográfico desde arriba */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse ${68 * spotBreath}% ${46 * spotBreath}% at 50% 0%, rgba(255, 255, 255, ${spotOpacity.toFixed(3)}) 0%, rgba(255, 255, 255, ${(spotOpacity * 0.34).toFixed(3)}) 34%, rgba(0, 0, 0, 0) 72%)`,
        }}
      />

      {/* Pulso radial dorado sutil en los cambios clave */}
      {impactStrength > 0.001 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 44%, rgba(245, 197, 66, ${(impactStrength * 0.14).toFixed(3)}) 0%, rgba(245, 197, 66, 0) 58%)`,
          }}
        />
      )}

      {/* Haz superior difuso */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', inset: 0 }}
      >
        <defs>
          <filter id="softBeamBlur" x="-30%" y="-10%" width="160%" height="130%">
            <feGaussianBlur stdDeviation="48" />
          </filter>

          <linearGradient id="topBeamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="gridFade" x1="0" y1={horizonY} x2="0" y2={height} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="28%" stopColor="#ffffff" stopOpacity="0.17" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.05" />
          </linearGradient>

          <linearGradient id="horizonLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Cono suave de luz descendente (difuminado volumétrico) */}
        <polygon
          points={`${vanishX - 170},-40 ${vanishX + 170},-40 ${vanishX + 540},1180 ${vanishX - 540},1180`}
          fill="url(#topBeamGrad)"
          filter="url(#softBeamBlur)"
        />

        {/* Línea sutil de horizonte */}
        <line
          x1={80}
          y1={horizonY}
          x2={width - 80}
          y2={horizonY}
          stroke="url(#horizonLineGrad)"
          strokeWidth={1.5}
        />

        {/* Cuadrícula de perspectiva sutil */}
        <g stroke="url(#gridFade)" strokeWidth={1.25}>
          {verticalRays.map((ray, idx) => (
            <line
              key={`v-${idx}`}
              x1={ray.x1}
              y1={ray.y1}
              x2={ray.x2}
              y2={ray.y2}
            />
          ))}
          {horizontalLines.map((line, idx) => (
            <line
              key={`h-${idx}`}
              x1={0}
              y1={line.y}
              x2={width}
              y2={line.y}
              strokeOpacity={line.opacity}
            />
          ))}
        </g>

        {/* Motas de luz mínimas flotando en la escena */}
        {DUST_PARTICLES.map((p, idx) => {
          const y = ((p.baseY - frame * p.speed * 1.4) % (height - 200) + (height - 200)) % (height - 200) + 100;
          const x = p.x + Math.sin(frame / 45 + p.phase) * 14;
          const opacity = 0.08 + (Math.sin(frame / 30 + p.phase) * 0.5 + 0.5) * 0.16;
          return (
            <circle
              key={`d-${idx}`}
              cx={x}
              cy={y}
              r={p.size}
              fill={idx % 6 === 0 ? '#F5C542' : '#FFFFFF'}
              opacity={opacity}
            />
          );
        })}

        {/* Línea guía mínima superior desde el foco */}
        <line
          x1={vanishX}
          y1={0}
          x2={vanishX}
          y2={110}
          stroke="#FFFFFF"
          strokeWidth={1}
          strokeOpacity={0.22}
        />

        {/* Punto de fuga invisible de referencia (mantiene SVG consistente) */}
        <circle cx={vanishX} cy={vanishY} r={0} fill="none" />
      </svg>

      {/* Viñeta lateral cinematográfica */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.68) 100%)',
        }}
      />

      {/* Marco editorial ultradelgado */}
      <div
        style={{
          position: 'absolute',
          top: 56,
          right: 56,
          bottom: 56,
          left: 56,
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 4,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
