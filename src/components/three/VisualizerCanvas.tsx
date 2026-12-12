import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { RotateCcw, Box, Maximize2, Minimize2 } from 'lucide-react';

interface VisualizerCanvasProps {
  children: React.ReactNode;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
  isDark: boolean;
  caption?: string;
  emptyMessage?: string;
  isEmpty?: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function StudioEnvironment({ isDark }: { isDark: boolean }) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    room.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene]);

  const bgColor = isDark ? '#040814' : '#e2e8f0';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[bgColor, 18, 44]} />
      <hemisphereLight
        args={[isDark ? '#38bdf8' : '#f8fafc', isDark ? '#0f172a' : '#94a3b8', isDark ? 0.75 : 1.05]}
      />
      <directionalLight
        position={[8, 12, 9]}
        intensity={isDark ? 1.55 : 1.35}
        color="#fff7ed"
      />
      <directionalLight
        position={[-9, 6, -7]}
        intensity={isDark ? 0.85 : 0.6}
        color="#38bdf8"
      />
      <pointLight position={[0, 6, 4]} intensity={isDark ? 1.1 : 0.6} color="#a855f7" distance={22} />
      <Grid
        position={[0, -1.65, 0]}
        args={[40, 40]}
        cellSize={1}
        cellThickness={0.6}
        cellColor={isDark ? '#1e293b' : '#cbd5e1'}
        sectionSize={4}
        sectionThickness={1.2}
        sectionColor={isDark ? '#0ea5e9' : '#64748b'}
        fadeDistance={28}
        fadeStrength={1.6}
        infiniteGrid
      />
    </>
  );
}

function CameraController({
  position,
  target,
  resetSignal,
  isSoftwareGl,
}: {
  position: [number, number, number];
  target: [number, number, number];
  resetSignal: number;
  isSoftwareGl: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    if (controlsRef.current) {
      controlsRef.current.target.set(target[0], target[1], target[2]);
      controlsRef.current.update();
    }
  }, [camera, position, target, resetSignal]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.07}
      minDistance={3.5}
      maxDistance={32}
      maxPolarAngle={Math.PI * 0.48}
      minPolarAngle={0.12}
    />
  );
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({
  children,
  cameraPosition = [0, 3.8, 10.5],
  cameraTarget = [0, 0.3, 0],
  isDark,
  caption,
  emptyMessage = 'Add elements using the toolbar above to begin.',
  isEmpty = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        // Keep overlay mode only if native fullscreen was exited externally when using native
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  async function toggleFullscreen() {
    if (isFullscreen) {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore iframe fullscreen restriction
        }
      }
      setIsFullscreen(false);
      return;
    }

    setIsFullscreen(true);
    try {
      if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Fixed inset overlay remains active cleanly inside iframe
    }
  }

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen bg-slate-100 dark:bg-[#040814] overflow-hidden'
          : 'relative w-full h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 dark:border-cyan-500/20 bg-slate-100 dark:bg-[#040814]'
      }
    >
      {contextLost ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
          <Box className="w-10 h-10 text-cyan-500" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            WebGL rendering context was interrupted.
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-600 text-white hover:bg-cyan-500 transition-colors cursor-pointer"
          >
            Restore 3D Viewport
          </button>
        </div>
      ) : (
        <Canvas
          dpr={isSoftwareGl ? 1 : [1, 1.75]}
          camera={{ position: cameraPosition, fov: 44, near: 0.1, far: 120 }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', handleLost);
            canvas.addEventListener('webglcontextrestored', handleRestored);
          }}
        >
          <StudioEnvironment isDark={isDark} />
          <CameraController
            position={cameraPosition}
            target={cameraTarget}
            resetSignal={resetSignal}
            isSoftwareGl={isSoftwareGl}
          />
          {children}
        </Canvas>
      )}

      {isEmpty && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="px-5 py-3 rounded-xl border border-slate-300 dark:border-cyan-500/30 bg-white/92 dark:bg-slate-950/92 text-center max-w-sm">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{emptyMessage}</p>
          </div>
        </div>
      )}

      {/* Top-right compact camera reset + Fullscreen 3D toggle */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setResetSignal((s) => s + 1)}
          title="Reset 3D camera"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white/92 dark:bg-slate-900/92 text-slate-700 dark:text-slate-200 hover:border-cyan-400 hover:text-cyan-500 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="whitespace-nowrap">Reset View</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen 3D (Esc)' : 'Fullscreen 3D visualizer'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-cyan-500/35 bg-white/92 dark:bg-slate-900/92 text-slate-700 dark:text-cyan-300 hover:border-cyan-400 transition-colors cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span className="whitespace-nowrap">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen 3D'}</span>
        </button>
      </div>

      {/* Bottom-left step caption (solid translucent surface, no backdrop-blur over WebGL) */}
      {caption && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex justify-start">
          <div className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-cyan-500/25 bg-white/92 dark:bg-[#070d1f]/92 max-w-2xl">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
              {caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
