'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Compass,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { Button } from '@/components/tm-ui/Button';
import { resolveVisualAsset } from '@/lib/assetRegistry';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

const BLOCK_ACCENTS = [
  0x38bdf8, // sky
  0x34d399, // emerald
  0xfbbf24, // amber
  0xf472b6, // pink
  0xa78bfa, // violet
];

interface RoundSpec {
  target: MemoryPairItem;
  blocks: MemoryPairItem[];
}

function seededShuffle<T>(list: T[], seed: number): T[] {
  const copy = [...list];
  let s = seed * 73 + 29;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function build3DRounds(items: MemoryPairItem[], seed: number): RoundSpec[] {
  const usable = items.filter((item) => item.assetRef);
  if (usable.length < 2) return [];
  const targets = seededShuffle(usable, seed).slice(
    0,
    Math.min(6, Math.max(4, usable.length))
  );
  return targets.map((target, idx) => {
    const others = seededShuffle(
      usable.filter((it) => it.id !== target.id),
      seed + idx * 19
    ).slice(0, Math.min(4, usable.length - 1));
    return {
      target,
      blocks: seededShuffle([target, ...others], seed + idx * 31),
    };
  });
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const str = String(
      gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? ''
    ).toLowerCase();
    return /swiftshader|llvmpipe|mesa|software/.test(str);
  } catch {
    return false;
  }
}

/**
 * Draws a crisp 512x512 illustrated face card onto an offscreen canvas and
 * upgrades it when the local `/images/...` asset finishes loading.
 */
function createBlockFaceTexture(
  item: MemoryPairItem,
  accentHex: number,
  showLabel: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const accentCss = `#${accentHex.toString(16).padStart(6, '0')}`;

  const paint = (img?: HTMLImageElement) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 512);

    // Warm ivory ceramic tile backdrop
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle colored border frame
    ctx.strokeStyle = accentCss;
    ctx.lineWidth = 22;
    ctx.strokeRect(18, 18, 476, 476);

    // Inner soft card inset
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(42, 42, 428, showLabel ? 344 : 428);

    if (img && img.naturalWidth > 0) {
      const boxX = 56;
      const boxY = 56;
      const boxW = 400;
      const boxH = showLabel ? 316 : 400;
      const scale = Math.min(
        boxW / img.naturalWidth,
        boxH / img.naturalHeight
      );
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      ctx.drawImage(
        img,
        boxX + (boxW - drawW) / 2,
        boxY + (boxH - drawH) / 2,
        drawW,
        drawH
      );
    } else {
      // Crisp monogram badge while image loads
      ctx.fillStyle = accentCss;
      ctx.beginPath();
      ctx.arc(256, showLabel ? 214 : 256, 84, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 84px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        (item.term[0] || '?').toUpperCase(),
        256,
        showLabel ? 218 : 260
      );
    }

    if (showLabel) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(42, 392, 428, 78);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.term, 256, 432, 400);
    }

    texture.needsUpdate = true;
  };

  paint();

  const resolved = resolveVisualAsset(item.assetRef);
  if (resolved.src && typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => paint(img);
    img.src = resolved.src;
  }

  return texture;
}

interface InteractiveBlockEntry {
  item: MemoryPairItem;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  finialMesh: THREE.Mesh;
  bodyMaterial: THREE.MeshStandardMaterial;
  faceTexture: THREE.CanvasTexture;
  baseAngle: number;
  baseY: number;
  shakeTime: number;
  popTime: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface WordBlocks3DActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  preschoolAssist?: boolean;
  onComplete?: (solvedCount: number) => void;
}

/**
 * Interactive 3D Word Island mini-game built with Three.js.
 * Learners orbit a sunlit floating studio island and tap the 3D composite
 * illustrated word block that matches the spoken prompt.
 */
export function WordBlocks3DActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.88,
  voiceProfile = null,
  accent,
  preschoolAssist = true,
  onComplete,
}: WordBlocks3DActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);
  const [roundIndex, setRoundIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [showLabels, setShowLabels] = useState(preschoolAssist);
  const [autoSpin, setAutoSpin] = useState(true);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'good' | 'bad';
    text: string;
  } | null>(null);
  const [completedNotified, setCompletedNotified] = useState(false);

  const rounds = useMemo(
    () => build3DRounds(items, roundSeed),
    [items, roundSeed]
  );

  const isGameOver = rounds.length > 0 && roundIndex >= rounds.length;
  const current = isGameOver ? undefined : rounds[roundIndex];

  const mountRef = useRef<HTMLDivElement | null>(null);
  const autoSpinRef = useRef(autoSpin);
  const lockedRef = useRef(false);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  const speakCurrentTarget = useCallback(() => {
    if (!current) return;
    speakText({
      text: current.target.term,
      locale: learningLocale,
      accent,
      rate: audioSpeed,
      audioUrl: current.target.audioUrl,
      voiceProfile,
    });
  }, [current, learningLocale, accent, audioSpeed, voiceProfile]);

  useEffect(() => {
    if (!current || isGameOver) return;
    lockedRef.current = false;
    speakCurrentTarget();
  }, [current, isGameOver, speakCurrentTarget]);

  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, score));
  }, [isGameOver, completedNotified, score, onComplete]);

  useEffect(() => {
    return () => {
      clearAdvanceTimer();
      stopSpeaking();
    };
  }, [clearAdvanceTimer]);

  const handleSelectBlock = useCallback(
    (chosen: MemoryPairItem): boolean => {
      if (!current || lockedRef.current || isGameOver) return false;
      if (chosen.id === current.target.id) {
        lockedRef.current = true;
        playSuccessChime();
        setScore((s) => s + 1);
        setFeedback({
          tone: 'good',
          text: isVi
            ? `Chính xác! ${chosen.term}`
            : `Spot on! ${chosen.term}`,
        });
        clearAdvanceTimer();
        advanceTimerRef.current = window.setTimeout(() => {
          advanceTimerRef.current = null;
          setFeedback(null);
          setRoundIndex((idx) => idx + 1);
        }, 1050);
        return true;
      }

      playGentleTryAgain();
      setMisses((m) => m + 1);
      setFeedback({
        tone: 'bad',
        text: isVi
          ? `Khối này là "${chosen.term}" — thử xoay tìm tiếp nhé!`
          : `That block is "${chosen.term}" — keep orbiting!`,
      });
      speakText({
        text: chosen.term,
        locale: learningLocale,
        accent,
        rate: audioSpeed,
        audioUrl: chosen.audioUrl,
        voiceProfile,
      });
      return false;
    },
    [
      current,
      isGameOver,
      isVi,
      clearAdvanceTimer,
      learningLocale,
      accent,
      audioSpeed,
      voiceProfile,
    ]
  );

  const selectRef = useRef(handleSelectBlock);
  useEffect(() => {
    selectRef.current = handleSelectBlock;
  }, [handleSelectBlock]);

  // Isolated Three.js WebGL scene lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !current || isGameOver) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x0f172a);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0x0f172a, 0.038);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 4.6, 8.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // IBL Studio Environment via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;

    // Warm key sun + cool hemisphere sky/ground bounce
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.9);
    keyLight.position.set(6, 11, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 28;
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.6);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    // OrbitControls with smooth damping & constrained polar angle
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 5.4;
    controls.maxDistance = 12.5;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = Math.PI / 2.22;
    controls.target.set(0, 1.05, 0);
    controls.update();

    resetCameraRef.current = () => {
      camera.position.set(0, 4.6, 8.2);
      controls.target.set(0, 1.05, 0);
      controls.update();
    };

    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposableGeometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposableMaterials.push(m);
      return m;
    };

    // --- Composite Central Floating Island Stage (7 distinct parts) ---
    const islandGroup = new THREE.Group();
    scene.add(islandGroup);

    const baseDeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.15, 3.65, 0.55, 48)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.62,
          metalness: 0.18,
        })
      )
    );
    baseDeck.position.y = -0.28;
    baseDeck.receiveShadow = true;
    islandGroup.add(baseDeck);

    const upperTurf = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.85, 3.95, 0.14, 48)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0f766e,
          roughness: 0.8,
          metalness: 0.05,
        })
      )
    );
    upperTurf.position.y = 0.04;
    upperTurf.receiveShadow = true;
    islandGroup.add(upperTurf);

    const rimRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(4.02, 0.09, 14, 64)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.45,
          roughness: 0.3,
          metalness: 0.6,
        })
      )
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.08;
    islandGroup.add(rimRing);

    const centerTotemBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.55, 0.72, 0.42, 24)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.4,
          metalness: 0.25,
        })
      )
    );
    centerTotemBase.position.y = 0.26;
    centerTotemBase.castShadow = true;
    centerTotemBase.receiveShadow = true;
    islandGroup.add(centerTotemBase);

    const centerCrystal = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.5,
          roughness: 0.18,
          metalness: 0.35,
        })
      )
    );
    centerCrystal.position.y = 1.05;
    centerCrystal.castShadow = true;
    islandGroup.add(centerCrystal);

    // 4 subtle corner lantern bollards around the rim
    const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 12));
    const lanternCapGeo = trackGeo(new THREE.SphereGeometry(0.11, 14, 14));
    const bollardMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.45,
        metalness: 0.5,
      })
    );
    const lanternMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.7,
        roughness: 0.25,
      })
    );
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = new THREE.Mesh(bollardGeo, bollardMat);
      post.position.set(Math.cos(a) * 3.55, 0.32, Math.sin(a) * 3.55);
      post.castShadow = true;
      islandGroup.add(post);

      const orb = new THREE.Mesh(lanternCapGeo, lanternMat);
      orb.position.set(Math.cos(a) * 3.55, 0.62, Math.sin(a) * 3.55);
      islandGroup.add(orb);
    }

    // --- Composite 3D Word Blocks Carousel ---
    const carouselGroup = new THREE.Group();
    scene.add(carouselGroup);

    const blockEntries: InteractiveBlockEntry[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const radius = current.blocks.length <= 3 ? 2.15 : 2.5;

    const cubeGeo = trackGeo(new THREE.BoxGeometry(1.48, 1.48, 1.48));
    const capPlateGeo = trackGeo(new THREE.BoxGeometry(1.56, 0.12, 1.56));
    const finialCollarGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.26, 0.14, 16));
    const finialGemGeo = trackGeo(new THREE.OctahedronGeometry(0.22, 0));
    const haloGeo = trackGeo(new THREE.RingGeometry(0.76, 0.96, 32));

    current.blocks.forEach((item, idx) => {
      const angle = (idx / current.blocks.length) * Math.PI * 2;
      const accentHex = BLOCK_ACCENTS[idx % BLOCK_ACCENTS.length];

      const group = new THREE.Group();
      const baseY = 1.28;
      group.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
      group.lookAt(0, baseY, 0);
      group.rotateY(Math.PI); // face outward toward viewer

      const faceTexture = createBlockFaceTexture(item, accentHex, showLabels);
      disposableTextures.push(faceTexture);

      const sideMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: accentHex,
          roughness: 0.42,
          metalness: 0.18,
          emissive: 0x000000,
          emissiveIntensity: 0,
        })
      );
      const faceMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: faceTexture,
          roughness: 0.35,
          metalness: 0.05,
        })
      );

      // Show illustrated card on all 4 vertical sides so rotating from any angle is readable!
      const cube = new THREE.Mesh(cubeGeo, [
        faceMat,
        faceMat,
        sideMat,
        sideMat,
        faceMat,
        faceMat,
      ]);
      cube.castShadow = true;
      cube.receiveShadow = true;
      cube.userData.blockIndex = idx;
      group.add(cube);

      // Top & bottom beveled trim caps (composite silhouette!)
      const trimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          roughness: 0.32,
          metalness: 0.28,
        })
      );
      const topCap = new THREE.Mesh(capPlateGeo, trimMat);
      topCap.position.y = 0.78;
      topCap.castShadow = true;
      topCap.userData.blockIndex = idx;
      group.add(topCap);

      const bottomCap = new THREE.Mesh(capPlateGeo, trimMat);
      bottomCap.position.y = -0.78;
      bottomCap.userData.blockIndex = idx;
      group.add(bottomCap);

      // Finial collar + floating gem
      const collar = new THREE.Mesh(finialCollarGeo, sideMat);
      collar.position.y = 0.91;
      group.add(collar);

      const finial = new THREE.Mesh(
        finialGemGeo,
        trackMat(
          new THREE.MeshStandardMaterial({
            color: accentHex,
            emissive: accentHex,
            emissiveIntensity: 0.35,
            roughness: 0.2,
            metalness: 0.35,
          })
        )
      );
      finial.position.y = 1.24;
      group.add(finial);

      // Ground hover halo ring under the block
      const halo = new THREE.Mesh(
        haloGeo,
        trackMat(
          new THREE.MeshBasicMaterial({
            color: accentHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.45,
          })
        )
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -1.14;
      group.add(halo);

      carouselGroup.add(group);
      hitMeshes.push(cube, topCap, bottomCap);

      blockEntries.push({
        item,
        group,
        hitMesh: cube,
        haloMesh: halo,
        finialMesh: finial,
        bodyMaterial: sideMat,
        faceTexture,
        baseAngle: angle,
        baseY,
        shakeTime: 0,
        popTime: 0,
      });
    });

    // Celebratory 3D burst particles pool
    const burstParticles: BurstParticle[] = [];
    const particleGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));

    const spawnBurst = (worldOrigin: THREE.Vector3) => {
      for (let i = 0; i < 18; i += 1) {
        const mat = trackMat(
          new THREE.MeshStandardMaterial({
            color: BLOCK_ACCENTS[i % BLOCK_ACCENTS.length],
            emissive: BLOCK_ACCENTS[i % BLOCK_ACCENTS.length],
            emissiveIntensity: 0.6,
            roughness: 0.3,
          })
        );
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.copy(worldOrigin);
        scene.add(mesh);
        const theta = Math.random() * Math.PI * 2;
        const speed = 2.2 + Math.random() * 2.8;
        burstParticles.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(theta) * speed,
            3.2 + Math.random() * 3.0,
            Math.sin(theta) * speed
          ),
          life: 1.0,
        });
      }
    };

    // Raycasting & click-vs-orbit discrimination
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let hoveredIndex = -1;
    let pointerDownPos: { x: number; y: number } | null = null;
    let lastHoverCast = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const pickBlockIndex = (clientX: number, clientY: number): number => {
      updateNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return -1;
      const idx = hits[0].object.userData.blockIndex;
      return typeof idx === 'number' ? idx : -1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCast < 45) return;
      lastHoverCast = now;
      hoveredIndex = pickBlockIndex(e.clientX, e.clientY);
      renderer.domElement.style.cursor =
        hoveredIndex >= 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      pointerDownPos = null;
      if (dist >= 8) return; // User was orbiting camera, not tapping a block

      const idx = pickBlockIndex(e.clientX, e.clientY);
      if (idx < 0 || idx >= blockEntries.length) return;
      const entry = blockEntries[idx];
      const matched = selectRef.current(entry.item);
      if (matched) {
        entry.popTime = 1.0;
        const worldPos = new THREE.Vector3();
        entry.group.getWorldPosition(worldPos);
        spawnBurst(worldPos);
      } else {
        entry.shakeTime = 0.45;
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Responsive ResizeObserver
    const onResize = () => {
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // Paced animation loop (software-GL safe)
    let disposed = false;
    let frameTimerId = 0;
    const afterDraw = (fn: () => void) => {
      if (disposed) return;
      if (isSoftwareGl) {
        frameTimerId = window.setTimeout(fn, 80);
      } else {
        frameTimerId = window.requestAnimationFrame(fn);
      }
    };

    const clock = new THREE.Clock();
    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (autoSpinRef.current) {
        carouselGroup.rotation.y += dt * 0.22;
      }

      centerCrystal.rotation.y = elapsed * 0.9;
      centerCrystal.position.y = 1.05 + Math.sin(elapsed * 2.2) * 0.08;

      for (let i = 0; i < blockEntries.length; i += 1) {
        const entry = blockEntries[i];
        const isHovered = hoveredIndex === i;

        const targetScale =
          entry.popTime > 0 ? 1.2 : isHovered ? 1.09 : 1.0;
        entry.group.scale.lerp(
          new THREE.Vector3(targetScale, targetScale, targetScale),
          Math.min(1, dt * 10)
        );

        let yOffset = Math.sin(elapsed * 2.0 + entry.baseAngle * 2) * 0.08;
        if (entry.popTime > 0) {
          entry.popTime = Math.max(0, entry.popTime - dt * 1.4);
          yOffset += Math.sin((1 - entry.popTime) * Math.PI) * 0.85;
          entry.group.rotation.y += dt * 5.2;
        }
        entry.group.position.y = entry.baseY + yOffset;

        if (entry.shakeTime > 0) {
          entry.shakeTime = Math.max(0, entry.shakeTime - dt);
          entry.group.rotation.z = Math.sin(entry.shakeTime * 42) * 0.16;
        } else {
          entry.group.rotation.z *= 0.82;
        }

        entry.finialMesh.rotation.y = elapsed * 1.6 + i;
        entry.bodyMaterial.emissiveIntensity = isHovered ? 0.35 : 0;
        const haloMat = entry.haloMesh.material as THREE.MeshBasicMaterial;
        haloMat.opacity = isHovered ? 0.85 : 0.4;
      }

      // Update burst particles
      for (let i = burstParticles.length - 1; i >= 0; i -= 1) {
        const p = burstParticles[i];
        p.life -= dt * 1.25;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          burstParticles.splice(i, 1);
          continue;
        }
        p.vel.y -= 9.5 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += dt * 4;
        p.mesh.rotation.y += dt * 3;
        const s = Math.max(0.01, p.life);
        p.mesh.scale.set(s, s, s);
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      if (isSoftwareGl) {
        window.clearTimeout(frameTimerId);
      } else {
        window.cancelAnimationFrame(frameTimerId);
      }
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      for (const tex of disposableTextures) tex.dispose();
      for (const mat of disposableMaterials) mat.dispose();
      for (const geo of disposableGeometries) geo.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [current, isGameOver, showLabels]);

  const handleRestart = () => {
    clearAdvanceTimer();
    stopSpeaking();
    lockedRef.current = false;
    setRoundSeed((s) => s + 1);
    setRoundIndex(0);
    setScore(0);
    setMisses(0);
    setFeedback(null);
    setCompletedNotified(false);
  };

  if (rounds.length === 0) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (isGameOver) {
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4 my-auto">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.blocks3dOverTitle}</h3>
          <p className="text-sm text-muted">{t.blocks3dOverBody}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.correctAnswers}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {score}/{rounds.length}
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {isVi ? 'Chạm thử lại' : 'Retries'}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {misses}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleRestart}
          icon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
        >
          {t.playAgain}
        </Button>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="relative flex-1 min-h-[340px] w-full rounded-2xl overflow-hidden border border-hairline bg-[#0f172a]">
      {/* Dedicated Three.js WebGL Viewport */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Top-Left Minimal Solid HUD (zero backdrop-filter over WebGL!) */}
      <div className="absolute top-3 left-3 right-3 sm:right-auto z-10 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#0f172a]/90 border border-white/15 text-white shadow-soft max-w-md">
        <button
          type="button"
          onClick={speakCurrentTarget}
          aria-label={t.listen}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0ea5e9] hover:bg-[#0284c7] text-white shrink-0 cursor-pointer transition-colors"
        >
          <Volume2 className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-300 leading-none">
            {isVi ? 'Xoay & chạm khối 3D' : 'Orbit & tap 3D block'} · {roundIndex + 1}/{rounds.length}
          </p>
          <p className="text-base font-bold text-white leading-tight truncate pt-0.5">
            {current.target.term}
            {current.target.translation && (
              <span className="text-xs font-normal text-white/70 ml-1.5">
                ({current.target.translation})
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`absolute top-18 sm:top-3 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-3 z-10 px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shadow-soft ${
            feedback.tone === 'good'
              ? 'bg-[#064e3b]/95 border-[#34d399]/50 text-[#a7f3d0]'
              : 'bg-[#78350f]/95 border-[#fbbf24]/50 text-[#fde68a]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Bottom-Left Subtle Gesture Hint */}
      <div className="hidden sm:flex absolute bottom-3 left-3 z-10 px-2.5 py-1.5 rounded-lg bg-[#0f172a]/85 border border-white/10 text-[11px] text-white/75 items-center gap-1.5 pointer-events-none">
        <Box className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
        <span>
          {isVi
            ? 'Kéo để xoay đảo 3D · Chạm vào khối đúng'
            : 'Drag to orbit 3D island · Tap the matching block'}
        </span>
      </div>

      {/* Bottom-Right Collapsible Controls Dock */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
        {controlsOpen && (
          <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-[#0f172a]/92 border border-white/15 text-white">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
            >
              {showLabels ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{showLabels ? (isVi ? 'Ẩn chữ' : 'Hide') : (isVi ? 'Hiện chữ' : 'Labels')}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{autoSpin ? (isVi ? 'Dừng xoay' : 'Pause spin') : (isVi ? 'Tự xoay' : 'Auto spin')}</span>
            </button>

            <button
              type="button"
              onClick={() => resetCameraRef.current?.()}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
              title={isVi ? 'Đặt lại góc nhìn' : 'Reset camera'}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setControlsOpen((v) => !v)}
          aria-label={isVi ? 'Tùy chỉnh 3D' : '3D controls'}
          className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#0f172a]/92 border border-white/15 text-white hover:bg-[#1e293b] cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
