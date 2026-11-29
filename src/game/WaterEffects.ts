// WaterEffects.ts — Efek Air & Genangan Jalan Basah Menggunakan Three.js Water.js

import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';

// Menghasilkan peta normal gelombang air secara prosedural (nol ketergantungan file eksternal)
function createProceduralWaterNormals(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const h =
        Math.sin(u * 2 + v * 1) * 0.35 +
        Math.cos(u * 3 - v * 2) * 0.25 +
        Math.sin(u * 5 + v * 4) * 0.16 +
        Math.cos(u * 8 - v * 7) * 0.09 +
        Math.sin(u * 13 + v * 11) * 0.05;
      heights[y * size + x] = h;
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;

      const dx = (heights[y * size + xp] - heights[y * size + xm]) * 2.1;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * 2.1;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.floor(((-dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.floor(((-dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.floor(((dz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

interface RippleInstance {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  active: boolean;
}

export class WaterEffects {
  private scene: THREE.Scene;
  private normalTexture: THREE.CanvasTexture;
  private roadWater: Water | null = null;
  private oceanWater: Water | null = null;
  private fallbackWater: THREE.Mesh | null = null;
  private ripples: RippleInstance[] = [];
  private rippleSpawnCooldown = 0;
  private wetness = 0;
  private isSoftwareGl: boolean;
  private supportsHalfFloatFbo: boolean;
  private origRoadBeforeRender: THREE.Object3D['onBeforeRender'] | null = null;
  private origOceanBeforeRender: THREE.Object3D['onBeforeRender'] | null = null;

  constructor(scene: THREE.Scene, isSoftwareGl: boolean, supportsHalfFloatFbo = true) {
    this.scene = scene;
    this.isSoftwareGl = isSoftwareGl;
    this.supportsHalfFloatFbo = supportsHalfFloatFbo;
    this.normalTexture = createProceduralWaterNormals();
    this.initRipplePool();
  }

  private initRipplePool(): void {
    const geo = new THREE.RingGeometry(0.18, 0.34, 24);
    geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.ripples.push({ mesh, age: 0, maxAge: 0.65, active: false });
    }
  }

  // Bangun satu permukaan Water.js aktif per lintasan (dengan fallback aman bila GPU mobile membatasi FBO HalfFloat)
  public setupForTrack(options: {
    hasOcean: boolean;
    oceanOffsetX?: number;
    oceanSideZ?: number;
    sunDirection: THREE.Vector3;
    sunColor: number;
    waterColor: number;
    initialWetness: number;
  }): void {
    this.clearTrackWater();
    this.wetness = options.initialWetness;

    const isMobileDevice =
      Math.min(window.innerWidth, window.innerHeight) < 768 ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    const texRes = this.isSoftwareGl || isMobileDevice ? 128 : 256;

    if (!this.supportsHalfFloatFbo) {
      this.createFallbackSurface(options);
      return;
    }

    try {
      if (options.hasOcean) {
        // Lautan luas Water.js untuk lintasan Jalan Pantai — Sore Senja
        const oceanGeo = new THREE.PlaneGeometry(2400, 2400);
        const oceanWater = new Water(oceanGeo, {
          textureWidth: texRes,
          textureHeight: texRes,
          waterNormals: this.normalTexture,
          sunDirection: options.sunDirection.clone().normalize(),
          sunColor: options.sunColor,
          waterColor: 0x0b3b4e,
          distortionScale: 3.4,
          alpha: 0.96,
          fog: true,
        });
        oceanWater.rotation.x = -Math.PI / 2;
        oceanWater.position.set(options.oceanOffsetX ?? 0, -0.45, options.oceanSideZ ?? 480);
        oceanWater.material.uniforms['size'].value = 1.4;
        this.origOceanBeforeRender = oceanWater.onBeforeRender;
        this.scene.add(oceanWater);
        this.oceanWater = oceanWater;
      } else {
        // Bidang refleksi air Water.js dinamis untuk genangan aspal basah di kota
        const roadPuddleGeo = new THREE.PlaneGeometry(160, 160);
        const roadWater = new Water(roadPuddleGeo, {
          textureWidth: texRes,
          textureHeight: texRes,
          waterNormals: this.normalTexture,
          sunDirection: options.sunDirection.clone().normalize(),
          sunColor: options.sunColor,
          waterColor: options.waterColor,
          distortionScale: 1.25,
          alpha: 0.0,
          fog: true,
        });
        roadWater.rotation.x = -Math.PI / 2;
        roadWater.position.y = 0.042;
        roadWater.material.transparent = true;
        roadWater.material.depthWrite = false;
        roadWater.material.uniforms['size'].value = 3.2;
        roadWater.visible = options.initialWetness > 0.12;
        this.origRoadBeforeRender = roadWater.onBeforeRender;
        this.scene.add(roadWater);
        this.roadWater = roadWater;
      }
    } catch {
      this.roadWater = null;
      this.oceanWater = null;
      this.createFallbackSurface(options);
    }
  }

  public setMirrorPass(active: boolean): void {
    const noop = () => {};
    if (this.oceanWater && this.origOceanBeforeRender) {
      this.oceanWater.onBeforeRender = active ? noop : this.origOceanBeforeRender;
    }
    if (this.roadWater && this.origRoadBeforeRender) {
      this.roadWater.onBeforeRender = active ? noop : this.origRoadBeforeRender;
    }
  }

  private createFallbackSurface(options: {
    hasOcean: boolean;
    oceanOffsetX?: number;
    oceanSideZ?: number;
    waterColor: number;
    initialWetness: number;
  }): void {
    const geo = options.hasOcean
      ? new THREE.PlaneGeometry(2400, 2400)
      : new THREE.PlaneGeometry(160, 160);
    const mat = new THREE.MeshPhysicalMaterial({
      color: options.hasOcean ? 0x0b3b4e : options.waterColor,
      normalMap: this.normalTexture,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.08,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: !options.hasOcean,
      opacity: options.hasOcean ? 0.96 : THREE.MathUtils.clamp(options.initialWetness * 0.48, 0, 0.48),
      depthWrite: options.hasOcean,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    if (options.hasOcean) {
      mesh.position.set(options.oceanOffsetX ?? 0, -0.45, options.oceanSideZ ?? 480);
    } else {
      mesh.position.y = 0.042;
      mesh.visible = options.initialWetness > 0.12;
    }
    this.scene.add(mesh);
    this.fallbackWater = mesh;
  }

  public clearTrackWater(): void {
    if (this.roadWater) {
      this.scene.remove(this.roadWater);
      this.roadWater.geometry.dispose();
      this.roadWater.material.dispose();
      this.roadWater = null;
    }
    if (this.oceanWater) {
      this.scene.remove(this.oceanWater);
      this.oceanWater.geometry.dispose();
      this.oceanWater.material.dispose();
      this.oceanWater = null;
    }
    if (this.fallbackWater) {
      this.scene.remove(this.fallbackWater);
      this.fallbackWater.geometry.dispose();
      (this.fallbackWater.material as THREE.Material).dispose();
      this.fallbackWater = null;
    }
    for (const r of this.ripples) {
      r.active = false;
      r.mesh.visible = false;
    }
  }

  public spawnTireRipple(x: number, z: number): void {
    const slot = this.ripples.find((r) => !r.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.mesh.position.set(x, 0.055, z);
    slot.mesh.scale.setScalar(0.6);
    slot.mesh.visible = true;
    (slot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * this.wetness;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerSpeedMs: number,
    playerHeading: number,
    wetnessLevel: number,
    sunDir: THREE.Vector3,
    sunColor: THREE.Color
  ): void {
    this.wetness = THREE.MathUtils.clamp(wetnessLevel, 0, 1);

    if (this.roadWater) {
      const showPuddle = this.wetness > 0.12;
      this.roadWater.visible = showPuddle;
      if (showPuddle) {
        this.roadWater.position.x = playerPos.x + Math.sin(playerHeading) * 35;
        this.roadWater.position.z = playerPos.z + Math.cos(playerHeading) * 35;

        const u = this.roadWater.material.uniforms;
        u['time'].value += dt * (0.45 + this.wetness * 0.55);
        u['alpha'].value = THREE.MathUtils.clamp(this.wetness * 0.55, 0, 0.55);
        u['distortionScale'].value = 0.5 + this.wetness * 1.35;
        u['sunDirection'].value.copy(sunDir).normalize();
        u['sunColor'].value.copy(sunColor);
      }
    }

    if (this.oceanWater) {
      const u = this.oceanWater.material.uniforms;
      u['time'].value += dt * 0.72;
      u['sunDirection'].value.copy(sunDir).normalize();
      u['sunColor'].value.copy(sunColor);
    }

    if (this.fallbackWater) {
      this.normalTexture.offset.x = (this.normalTexture.offset.x + dt * 0.025) % 1;
      this.normalTexture.offset.y = (this.normalTexture.offset.y + dt * 0.018) % 1;
      const mat = this.fallbackWater.material as THREE.MeshPhysicalMaterial;
      if (mat.transparent) {
        this.fallbackWater.visible = this.wetness > 0.12;
        this.fallbackWater.position.x = playerPos.x + Math.sin(playerHeading) * 35;
        this.fallbackWater.position.z = playerPos.z + Math.cos(playerHeading) * 35;
        mat.opacity = THREE.MathUtils.clamp(this.wetness * 0.48, 0, 0.48);
      }
    }

    this.rippleSpawnCooldown -= dt;
    if (this.wetness > 0.25 && playerSpeedMs > 5 && this.rippleSpawnCooldown <= 0) {
      this.rippleSpawnCooldown = Math.max(0.06, 0.22 - playerSpeedMs * 0.003);
      const sideX = Math.cos(playerHeading) * 0.85;
      const sideZ = -Math.sin(playerHeading) * 0.85;
      this.spawnTireRipple(playerPos.x + sideX, playerPos.z + sideZ);
      this.spawnTireRipple(playerPos.x - sideX, playerPos.z - sideZ);
    }

    for (const r of this.ripples) {
      if (!r.active) continue;
      r.age += dt;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        const s = 0.6 + t * 2.8;
        r.mesh.scale.setScalar(s);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.36 * this.wetness;
      }
    }
  }

  public dispose(): void {
    this.clearTrackWater();
    this.normalTexture.dispose();
    for (const r of this.ripples) {
      this.scene.remove(r.mesh);
      r.mesh.geometry.dispose();
      (r.mesh.material as THREE.Material).dispose();
    }
    this.ripples = [];
  }
}
