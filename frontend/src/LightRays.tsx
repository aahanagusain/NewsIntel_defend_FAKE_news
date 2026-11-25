import { useMemo, type CSSProperties } from "react";

interface LightRaysProps {
  color?: string;
  rays?: number;
  intensity?: number;
  spread?: number;
  speed?: number;
  grain?: number;
  style?: CSSProperties;
}

const GRAIN_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>"
  );

function seeded(i: number) {
  const x = Math.sin(i * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/**
 * Soft light beams falling from the top, with a film-grain veil.
 * Ported from the Framer spotlight so it can run in this app.
 */
export function LightRays({
  color = "#F5B544",
  rays = 7,
  intensity = 0.7,
  spread = 72,
  speed = 0.65,
  grain = 0.08,
  style,
}: LightRaysProps) {
  const beams = useMemo(
    () =>
      Array.from({ length: rays }, (_, i) => {
        const t = rays === 1 ? 0.5 : i / (rays - 1);
        return {
          angle: (t - 0.5) * spread,
          width: 3 + seeded(i) * 6,
          opacity: (0.35 + seeded(i + 7) * 0.65) * intensity,
          duration: (6 + seeded(i + 3) * 6) / Math.max(speed, 0.05),
          delay: seeded(i + 11) * 4,
          sway: 2 + seeded(i + 5) * 4,
        };
      }),
    [rays, spread, intensity, speed]
  );

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 0,
        WebkitMaskImage: "linear-gradient(to bottom, #000 0%, #000 40%, transparent 85%)",
        maskImage: "linear-gradient(to bottom, #000 0%, #000 40%, transparent 85%)",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "-30%",
          width: "70%",
          height: "60%",
          transform: "translateX(-50%)",
          background: `radial-gradient(closest-side, ${color}, transparent)`,
          opacity: 0.18 * intensity * 2,
          filter: "blur(40px)",
        }}
      />
      {beams.map((b, i) => (
        <div
          key={i}
          style={
            {
              position: "absolute",
              left: "50%",
              top: "-10%",
              width: `${b.width}%`,
              height: "160%",
              marginLeft: `-${b.width / 2}%`,
              transformOrigin: "50% 0%",
              background: `linear-gradient(180deg, ${color} 0%, transparent 75%)`,
              filter: "blur(16px)",
              mixBlendMode: "screen",
              ["--o-lo" as string]: b.opacity * 0.45,
              ["--o-hi" as string]: b.opacity,
              ["--r-lo" as string]: `${b.angle - b.sway}deg`,
              ["--r-hi" as string]: `${b.angle + b.sway}deg`,
              animation: `ray-sway ${b.duration}s ease-in-out ${b.delay}s infinite`,
            } as CSSProperties
          }
        />
      ))}
      {grain > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url("${GRAIN_SVG}")`,
            backgroundSize: "220px 220px",
            opacity: grain,
            mixBlendMode: "overlay",
          }}
        />
      )}
    </div>
  );
}
