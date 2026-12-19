import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line, OrbitControls, Outlines, Stars } from "@react-three/drei";
import type { Group } from "three";
import type { Planet } from "@nasa-explorer/shared";

/*
 * Stylized view: orbits are evenly spaced and sizes compressed (sqrt) so every planet is
 * visible. True proportions are in the charts below the scene.
 */
const INK = "#1E1B2E";
const SUN_RADIUS = 2.2;
const orbitRadius = (order: number) => 3.6 + order * 2.7;
const planetRadius = (diameterKm: number) => 0.22 + Math.sqrt(diameterKm / 142_984) * 1.05;
/** Earth goes round in ~20 s */
const angularSpeed = (periodDays: number) => ((2 * Math.PI) / 20) * (365.2 / periodDays);

interface Props {
  planets: Planet[];
  selected: string;
  onSelect: (slug: string) => void;
  onHover: (slug: string | null) => void;
  paused: boolean;
}

export default function SolarScene({ planets, selected, onSelect, onHover, paused }: Props) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Paused or scrolled away, nothing moves on its own: draw only when something changes
  // (dragging, hovering, a new selection) instead of every frame.
  const frameloop = paused || !onScreen ? "demand" : "always";

  return (
    <div ref={wrapper} className="h-full w-full">
      <Canvas camera={{ position: [0, 30, 42], fov: 45 }} dpr={[1, 2]} frameloop={frameloop}>
        <color attach="background" args={[INK]} />
        <ambientLight intensity={0.35} />
        <pointLight position={[0, 0, 0]} intensity={600} decay={2} />
        <Stars radius={120} depth={40} count={2500} factor={4} fade speed={0} />

        <mesh
          onClick={(e) => {
            e.stopPropagation();
            onSelect("sun");
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover("sun");
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            onHover(null);
            document.body.style.cursor = "";
          }}
        >
          <sphereGeometry args={[SUN_RADIUS, 48, 48]} />
          <meshBasicMaterial color="#F0A92B" />
          <Outlines thickness={selected === "sun" ? 5 : 3} color={selected === "sun" ? "#F3E9D7" : INK} />
        </mesh>

        {planets.map((p) => (
          <Orbit key={p.slug} planet={p} selected={p.slug === selected} onSelect={onSelect} onHover={onHover} paused={paused} />
        ))}

        <FitCamera />
        <OrbitControls enablePan={false} minDistance={8} maxDistance={140} maxPolarAngle={Math.PI * 0.49} />
      </Canvas>
    </div>
  );
}

interface OrbitProps {
  planet: Planet;
  selected: boolean;
  onSelect: (s: string) => void;
  onHover: (s: string | null) => void;
  paused: boolean;
}

/** Moves the camera back on tall (portrait) viewports so the outer orbits stay in frame. */
function FitCamera() {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const k = Math.min(2.6, Math.max(1, 1.5 / aspect));
    camera.position.set(0, 30 * k, 42 * k);
    camera.lookAt(0, 0, 0);
    invalidate(); // needed when drawing on demand
  }, [camera, aspect, invalidate]);
  return null;
}

function Orbit({ planet, selected, onSelect, onHover, paused }: OrbitProps) {
  const pivot = useRef<Group>(null);
  const r = orbitRadius(planet.order);
  const size = planetRadius(planet.diameterKm);
  const speed = angularSpeed(planet.orbitalPeriodDays);

  // Spread the planets around their orbits so they don't start in a line.
  const startAngle = useMemo(() => planet.order * 2.399, [planet.order]);
  const ring = useMemo(
    () => Array.from({ length: 129 }, (_, i) => {
      const a = (i / 128) * Math.PI * 2;
      return [Math.cos(a) * r, 0, Math.sin(a) * r] as [number, number, number];
    }),
    [r],
  );

  useFrame((_, delta) => {
    if (!pivot.current) return;
    if (!paused) pivot.current.rotation.y += speed * Math.min(delta, 0.1);
  });

  return (
    <>
      <Line points={ring} color={selected ? "#F0A92B" : "#F3E9D7"} lineWidth={selected ? 2 : 1} transparent opacity={selected ? 0.9 : 0.25} />
      <group ref={pivot} rotation={[0, startAngle, 0]}>
        <group position={[r, 0, 0]}>
          <mesh
            onClick={(e) => {
              e.stopPropagation();
              onSelect(planet.slug);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(planet.slug);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              onHover(null);
              document.body.style.cursor = "";
            }}
          >
            <sphereGeometry args={[size, 32, 32]} />
            <meshToonMaterial color={planet.color} />
            <Outlines thickness={selected ? 4 : 2} color={selected ? "#F0A92B" : INK} />
          </mesh>
          {planet.slug === "saturn" && (
            <mesh rotation={[Math.PI / 2.4, 0, 0]}>
              <ringGeometry args={[size * 1.35, size * 2.1, 64]} />
              <meshBasicMaterial color="#F3E9D7" side={2} transparent opacity={0.75} />
            </mesh>
          )}
        </group>
      </group>
    </>
  );
}
