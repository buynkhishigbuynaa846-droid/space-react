import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BODIES } from '../data/bodies';
import {
  applyPlanetMapsWithFallback,
  createRingTexture,
  createSoftGlowTexture,
} from '../utils/proceduralTextures';

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 44, 98);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getBumpScaleForBody(bodyId) {
  if (bodyId === 'mercury' || bodyId === 'mars') return 0.085;
  if (bodyId === 'earth') return 0.05;
  return 0.035;
}

export default function SolarSystemCanvas({
  selectedId,
  hoveredId,
  onSelectBody,
  onHoverBody,
  showOrbits,
  timeScale,
  resetSignal,
}) {
  const containerRef = useRef(null);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    selectedId,
    hoveredId,
    showOrbits,
    timeScale,
  });

  useEffect(() => {
    stateRef.current = {
      selectedId,
      hoveredId,
      showOrbits,
      timeScale,
    };
  }, [selectedId, hoveredId, showOrbits, timeScale]);

  const navRef = useRef({
    currentPos: DEFAULT_CAMERA_POS.clone(),
    currentTarget: DEFAULT_TARGET.clone(),
    desiredTarget: DEFAULT_TARGET.clone(),
    spherical: {
      radius: 98,
      theta: 0.25,
      phi: 1.08,
      targetRadius: 98,
      targetTheta: 0.25,
      targetPhi: 1.08,
    },
    isDragging: false,
    lastPointer: { x: 0, y: 0 },
    pointerDownPos: { x: 0, y: 0 },
  });

  useEffect(() => {
    if (resetSignal === 0) return;
    const nav = navRef.current;
    nav.spherical.targetRadius = DEFAULT_CAMERA_POS.length();
    nav.spherical.targetTheta = Math.atan2(DEFAULT_CAMERA_POS.x, DEFAULT_CAMERA_POS.z);
    nav.spherical.targetPhi = Math.acos(
      clamp(DEFAULT_CAMERA_POS.y / DEFAULT_CAMERA_POS.length(), -0.99, 0.99)
    );
    nav.desiredTarget.copy(DEFAULT_TARGET);
  }, [resetSignal]);

  useEffect(() => {
    const nav = navRef.current;
    if (!selectedId) {
      nav.spherical.targetRadius = 98;
      nav.desiredTarget.copy(DEFAULT_TARGET);
      return;
    }

    const body = BODIES.find((b) => b.id === selectedId);
    if (!body) return;

    const ringFactor = body.rings ? body.rings.outer * 1.45 : body.radius * 3.4;
    nav.spherical.targetRadius = clamp(ringFactor, body.radius * 2.6, 22);
    nav.spherical.targetPhi = clamp(nav.spherical.targetPhi, 0.22, Math.PI - 0.22);
  }, [selectedId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    let scene;
    let camera;
    let animationFrameId = 0;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    if (!renderer.getContext()) {
      setWebglError(true);
      return;
    }

    const getDeviceDpr = () => {
      const hardwareCores = navigator.hardwareConcurrency || 4;
      const maxDpr = hardwareCores <= 4 ? 1.5 : 2;
      return Math.min(window.devicePixelRatio || 1, maxDpr);
    };

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setPixelRatio(getDeviceDpr());
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#03050a');

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 900);
    camera.position.copy(DEFAULT_CAMERA_POS);

    const ambientLight = new THREE.AmbientLight('#8fb4e8', 0.24);
    scene.add(ambientLight);

    const sunLight = new THREE.PointLight('#fff1d0', 3.4, 360, 0.45);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const starCount =
      navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 ? 2200 : 4200;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starPalette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#cfe4ff'),
      new THREE.Color('#ffe8c2'),
      new THREE.Color('#b8ccff'),
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 170 + Math.random() * 250;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = starPalette[i % starPalette.length];
      const brightness = 0.45 + Math.random() * 0.55;
      starColors[i * 3] = c.r * brightness;
      starColors[i * 3 + 1] = c.g * brightness;
      starColors[i * 3 + 2] = c.b * brightness;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 0.95,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    const glowTex = createSoftGlowTexture();
    const nebulaSprites = [];
    const nebulaConfigs = [
      { pos: [-95, 26, -130], scale: 120, color: '#2b4c8c', opacity: 0.09 },
      { pos: [110, -22, -120], scale: 135, color: '#6b3f78', opacity: 0.08 },
      { pos: [15, 58, -155], scale: 140, color: '#235a78', opacity: 0.07 },
    ];
    nebulaConfigs.forEach((cfg) => {
      const mat = new THREE.SpriteMaterial({
        map: glowTex,
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(...cfg.pos);
      sprite.scale.set(cfg.scale, cfg.scale, 1);
      scene.add(sprite);
      nebulaSprites.push(sprite);
    });

    const textureLoader = new THREE.TextureLoader();
    const bodyEntries = [];
    const pickableMeshes = [];

    BODIES.forEach((body, idx) => {
      const angle0 = idx * 0.85;
      const orbitGroup = new THREE.Group();
      scene.add(orbitGroup);

      let orbitLine = null;
      let orbitMat = null;
      if (body.distance > 0) {
        const segments = 180;
        const pts = [];
        for (let s = 0; s <= segments; s++) {
          const a = (s / segments) * Math.PI * 2;
          pts.push(
            new THREE.Vector3(Math.cos(a) * body.distance, 0, Math.sin(a) * body.distance)
          );
        }
        const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
        orbitMat = new THREE.LineBasicMaterial({
          color: body.orbitColor,
          transparent: true,
          opacity: 0.22,
        });
        orbitLine = new THREE.Line(orbitGeo, orbitMat);
        scene.add(orbitLine);
      }

      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = body.tilt;
      orbitGroup.add(tiltGroup);

      const sphereGeo = new THREE.SphereGeometry(body.radius, 64, 64);
      const sphereMat =
        body.id === 'sun'
          ? new THREE.MeshBasicMaterial()
          : new THREE.MeshStandardMaterial({
              bumpScale: getBumpScaleForBody(body.id),
              roughness: 0.78,
              metalness: 0.06,
            });

      applyPlanetMapsWithFallback(textureLoader, body, sphereMat);

      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.userData.bodyId = body.id;
      tiltGroup.add(mesh);
      pickableMeshes.push(mesh);

      let coronaSprite = null;
      if (body.id === 'sun') {
        const coronaMat = new THREE.SpriteMaterial({
          map: glowTex,
          color: '#ffbe55',
          transparent: true,
          opacity: 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        coronaSprite = new THREE.Sprite(coronaMat);
        coronaSprite.scale.set(body.radius * 4.4, body.radius * 4.4, 1);
        orbitGroup.add(coronaSprite);
      }

      let ringGroup = null;
      let ringMat = null;
      if (body.rings) {
        ringGroup = new THREE.Group();
        ringGroup.rotation.x = Math.PI / 2;
        const ringTex = createRingTexture(body.rings.type);
        const ringGeo = new THREE.RingGeometry(body.rings.inner, body.rings.outer, 128, 2);

        const posAttr = ringGeo.attributes.position;
        const uvAttr = ringGeo.attributes.uv;
        for (let i = 0; i < posAttr.count; i++) {
          const vx = posAttr.getX(i);
          const vy = posAttr.getY(i);
          const dist = Math.sqrt(vx * vx + vy * vy);
          const u = clamp(
            (dist - body.rings.inner) / (body.rings.outer - body.rings.inner),
            0,
            1
          );
          uvAttr.setXY(i, u, 0.5);
        }

        ringMat = new THREE.MeshStandardMaterial({
          map: ringTex,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          roughness: 0.85,
          metalness: 0.05,
          depthWrite: false,
        });

        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.userData.bodyId = body.id;
        ringGroup.add(ringMesh);
        pickableMeshes.push(ringMesh);
        tiltGroup.add(ringGroup);
      }

      const moonItems = (body.moons || []).map((m, mIdx) => {
        const mGeo = new THREE.SphereGeometry(m.radius, 28, 28);
        const mMat = new THREE.MeshStandardMaterial({
          color: m.color,
          roughness: 0.85,
          metalness: 0.04,
        });
        const mMesh = new THREE.Mesh(mGeo, mMat);
        orbitGroup.add(mMesh);
        return {
          config: m,
          mesh: mMesh,
          angle: mIdx * 1.9,
        };
      });

      const initialPos = new THREE.Vector3(
        Math.cos(angle0) * body.distance,
        0,
        Math.sin(angle0) * body.distance
      );
      orbitGroup.position.copy(initialPos);

      bodyEntries.push({
        config: body,
        angle: angle0,
        orbitGroup,
        tiltGroup,
        mesh,
        orbitLine,
        orbitMat,
        coronaSprite,
        ringMat,
        moonItems,
      });
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const updateNdc = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickBody = () => {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      return hits.length > 0 ? hits[0].object.userData.bodyId : null;
    };

    const handlePointerDown = (e) => {
      const nav = navRef.current;
      nav.isDragging = true;
      nav.lastPointer = { x: e.clientX, y: e.clientY };
      nav.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e) => {
      const nav = navRef.current;
      updateNdc(e.clientX, e.clientY);

      if (nav.isDragging) {
        const dx = e.clientX - nav.lastPointer.x;
        const dy = e.clientY - nav.lastPointer.y;
        nav.lastPointer = { x: e.clientX, y: e.clientY };

        nav.spherical.targetTheta -= dx * 0.0065;
        nav.spherical.targetPhi = clamp(
          nav.spherical.targetPhi - dy * 0.0065,
          0.14,
          Math.PI - 0.14
        );
      } else {
        const hitId = pickBody();
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        if (hitId !== stateRef.current.hoveredId) {
          onHoverBody(hitId);
        }
      }
    };

    const handlePointerUp = (e) => {
      const nav = navRef.current;
      const movedDist = Math.hypot(
        e.clientX - nav.pointerDownPos.x,
        e.clientY - nav.pointerDownPos.y
      );
      nav.isDragging = false;

      if (movedDist < 6) {
        updateNdc(e.clientX, e.clientY);
        const hitId = pickBody();
        if (hitId) {
          onSelectBody(hitId);
        }
      }
    };

    const handleWheel = (e) => {
      e.preventDefault();
      const nav = navRef.current;
      const delta = clamp(e.deltaY, -180, 180);
      const activeId = stateRef.current.selectedId;
      const isCloseUp = Boolean(activeId) && nav.spherical.targetRadius < 14;

      if (isCloseUp) {
        const targetEntry = bodyEntries.find((b) => b.config.id === activeId);
        if (e.shiftKey) {
          nav.spherical.targetTheta -= delta * 0.005;
          nav.spherical.targetPhi = clamp(
            nav.spherical.targetPhi + delta * 0.004,
            0.14,
            Math.PI - 0.14
          );
        } else {
          if (targetEntry) {
            targetEntry.mesh.rotation.y += delta * 0.0055;
          }
          nav.spherical.targetTheta -= delta * 0.0025;
        }
      } else {
        nav.spherical.targetRadius = clamp(
          nav.spherical.targetRadius + delta * 0.035,
          2.2,
          165
        );
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    domEl.addEventListener('wheel', handleWheel, { passive: false });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getDeviceDpr());
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const {
        selectedId: activeId,
        hoveredId: hoverId,
        showOrbits: orbitsVisible,
        timeScale: speed,
      } = stateRef.current;

      const nav = navRef.current;
      let focusedWorldPos = DEFAULT_TARGET;

      bodyEntries.forEach((entry) => {
        const {
          config,
          orbitGroup,
          mesh,
          orbitLine,
          orbitMat,
          coronaSprite,
          ringMat,
          moonItems,
        } = entry;

        if (config.distance > 0) {
          entry.angle += config.orbitSpeed * speed * (dt * 60);
          orbitGroup.position.set(
            Math.cos(entry.angle) * config.distance,
            0,
            Math.sin(entry.angle) * config.distance
          );
        }

        mesh.rotation.y += config.rotationSpeed * speed * (dt * 60);

        if (config.id === activeId) {
          focusedWorldPos = orbitGroup.position.clone();
        }

        if (coronaSprite) {
          const pulse = 1 + Math.sin(elapsed * 1.8) * 0.04;
          coronaSprite.scale.set(
            config.radius * 4.4 * pulse,
            config.radius * 4.4 * pulse,
            1
          );
        }

        if (ringMat) {
          const isSelected = config.id === activeId;
          const targetRingOpacity = isSelected ? 0.95 : 0.84;
          ringMat.opacity += (targetRingOpacity - ringMat.opacity) * Math.min(1, dt * 5);
        }

        moonItems.forEach((m) => {
          m.angle += m.config.speed * speed * (dt * 60);
          m.mesh.position.set(
            Math.cos(m.angle) * m.config.distance,
            Math.sin(m.angle * 0.5) * 0.12,
            Math.sin(m.angle) * m.config.distance
          );
          m.mesh.rotation.y += 0.015;
        });

        if (orbitLine && orbitMat) {
          orbitLine.visible = orbitsVisible;
          if (orbitsVisible) {
            const isSelected = config.id === activeId;
            const isHovered = config.id === hoverId;
            let desiredOpacity = 0.18;

            if (isSelected) {
              desiredOpacity = 0.72;
            } else if (isHovered) {
              desiredOpacity = 0.48;
            } else if (activeId) {
              desiredOpacity = 0.07;
            }

            orbitMat.opacity += (desiredOpacity - orbitMat.opacity) * Math.min(1, dt * 6);
          }
        }
      });

      nav.desiredTarget.lerp(focusedWorldPos, Math.min(1, dt * 5.2));
      nav.currentTarget.lerp(nav.desiredTarget, Math.min(1, dt * 6.5));

      const sp = nav.spherical;
      sp.radius += (sp.targetRadius - sp.radius) * Math.min(1, dt * 5.5);
      sp.theta += (sp.targetTheta - sp.theta) * Math.min(1, dt * 8.0);
      sp.phi += (sp.targetPhi - sp.phi) * Math.min(1, dt * 8.0);

      const sinPhi = Math.sin(sp.phi);
      const offset = new THREE.Vector3(
        sp.radius * sinPhi * Math.sin(sp.theta),
        sp.radius * Math.cos(sp.phi),
        sp.radius * sinPhi * Math.cos(sp.theta)
      );

      nav.currentPos.copy(nav.currentTarget).add(offset);
      camera.position.copy(nav.currentPos);
      camera.lookAt(nav.currentTarget);

      starField.rotation.y += 0.00012 * (dt * 60);
      nebulaSprites.forEach((spItem, idx) => {
        spItem.rotation.z += (idx % 2 === 0 ? 0.00015 : -0.00012) * (dt * 60);
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      window.addEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      domEl.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      glowTex.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [onSelectBody, onHoverBody]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#04060c] p-6 text-center text-slate-200">
        <div className="max-w-sm rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-md">
          <p className="text-sm font-medium">WebGL дэмжигдэхгүй эсвэл идэвхгүй байна.</p>
          <p className="mt-1 text-xs text-slate-400">
            WebGL context unavailable in this browser session.
          </p>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className="h-full w-full select-none" />;
}