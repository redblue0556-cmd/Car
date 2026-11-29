// WeatherSystem.ts — Sistem Cuaca, Pencahayaan Realistis (Siang/Sore/Malam/Hujan), Kabut, & Awan

import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { WeatherMode } from './types';

export interface WeatherSnapshot {
  wetness: number;
  rainIntensity: number;
  sunDirection: THREE.Vector3;
  sunColor: THREE.Color;
  isNightOrRain: boolean;
}

export class WeatherSystem {
  private scene: THREE.Scene;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private studioSoftboxes: THREE.RectAreaLight[] = [];

  private skyMesh: THREE.Mesh;
  private skyTexture: THREE.CanvasTexture | null = null;
  private cloudGroup: THREE.Group;
  private rainPoints: THREE.Points | null = null;
  private rainVelocities: Float32Array | null = null;

  private currentMode: WeatherMode = 'golden_sunset';
  private wetness = 0.15;
  private targetWetness = 0.15;
  private rainIntensity = 0;
  private targetRainIntensity = 0;
  private elapsedTime = 0;

  // Variabel bantu tanpa alokasi baru di loop
  private sunDir = new THREE.Vector3(0.6, 0.5, 0.4).normalize();
  private sunColor = new THREE.Color(0xfff1d6);

  constructor(scene: THREE.Scene, isSoftwareGl: boolean) {
    this.scene = scene;
    this.isSoftwareGl = isSoftwareGl;

    // 1. Rig Pencahayaan 3-Titik + HemisphereLight (hangat vs sejuk)
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x262932, 0.85);
    this.scene.add(this.hemiLight);

    const isMobileDevice =
      Math.min(window.innerWidth, window.innerHeight) < 768 ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    const shadowRes = isMobileDevice ? 512 : 1024;

    this.sunLight = new THREE.DirectionalLight(0xffeed6, 2.1);
    this.sunLight.position.set(45, 65, 35);
    this.sunLight.castShadow = !isSoftwareGl;
    this.sunLight.shadow.mapSize.width = shadowRes;
    this.sunLight.shadow.mapSize.height = shadowRes;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 200;
    const d = 42;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Rim / Backlight agar kontur bodi mobil selalu terpisah tegas dari latar
    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    this.rimLight.position.set(-40, 28, -50);
    this.scene.add(this.rimLight);

    // 2. Studio Softbox (RectAreaLight) khusus desktop GPU agar ringan di perangkat mobile
    if (!isSoftwareGl && !isMobileDevice) {
      RectAreaLightUniformsLib.init();
      const box1 = new THREE.RectAreaLight(0xfff5e6, 3.0, 8, 2.5);
      box1.position.set(0, 4.6, 2.2);
      box1.lookAt(0, 0.6, 0);
      this.scene.add(box1);
      this.studioSoftboxes.push(box1);

      const box2 = new THREE.RectAreaLight(0xbae6fd, 2.2, 7, 2.2);
      box2.position.set(-4.5, 3.2, -2.5);
      box2.lookAt(0, 0.7, 0);
      this.scene.add(box2);
      this.studioSoftboxes.push(box2);
    }

    // 3. Kubah Langit Gradasi Prosedural
    const skyGeo = new THREE.SphereGeometry(1500, 32, 20);
    const skyMat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    // 4. Kelompok Awan Realistis Bergerak Pelan
    this.cloudGroup = new THREE.Group();
    this.buildClouds();
    this.scene.add(this.cloudGroup);

    // 5. Sistem Partikel Hujan
    this.buildRainParticles();

    this.applyWeather('golden_sunset', true);
  }

  private buildSkyTexture(topHex: string, midHex: string, horizonHex: string, glowHex?: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, topHex);
    grad.addColorStop(0.38, midHex);
    grad.addColorStop(0.54, horizonHex);
    grad.addColorStop(1.0, '#10141c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    if (glowHex) {
      const sunGrad = ctx.createRadialGradient(340, 128, 4, 340, 128, 120);
      sunGrad.addColorStop(0, glowHex);
      sunGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, 512, 256);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildClouds(): void {
    const cloudMat = new THREE.MeshLambertMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const puffGeo = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < 26; i++) {
      const cluster = new THREE.Group();
      const angle = (i / 26) * Math.PI * 2;
      const dist = 260 + (i % 4) * 140;
      cluster.position.set(Math.cos(angle) * dist, 110 + (i % 3) * 28, Math.sin(angle) * dist);
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set((p - 1.5) * 18, (p % 2) * 5, ((p * 7) % 5) * 3);
        puff.scale.set(28 + p * 4, 9 + (p % 2) * 3, 20);
        cluster.add(puff);
      }
      this.cloudGroup.add(cluster);
    }
  }

  private buildRainParticles(): void {
    const count = 1600;
    const positions = new Float32Array(count * 3);
    this.rainVelocities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 42;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
      this.rainVelocities[i] = 28 + Math.random() * 14;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });

    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  public setStudioMode(enabled: boolean): void {
    for (const sb of this.studioSoftboxes) {
      sb.intensity = enabled ? 2.8 : 0;
    }
  }

  public applyWeather(mode: WeatherMode, instant = false): void {
    this.currentMode = mode;
    if (this.skyTexture) {
      this.skyTexture.dispose();
    }

    let fogColor = 0x94a3b8;
    let fogDensity = 0.0022;

    if (mode === 'clear_day') {
      this.skyTexture = this.buildSkyTexture('#1d4ed8', '#60a5fa', '#dbeafe', 'rgba(255,250,230,0.45)');
      this.sunLight.color.setHex(0xfff7e6);
      this.sunLight.intensity = 2.4;
      this.sunDir.set(0.55, 0.72, 0.42).normalize();
      this.hemiLight.color.setHex(0x93c5fd);
      this.hemiLight.groundColor.setHex(0x3f444e);
      this.hemiLight.intensity = 0.95;
      this.rimLight.color.setHex(0xdbeafe);
      this.rimLight.intensity = 0.75;
      fogColor = 0xcbdcf0;
      fogDensity = 0.0016;
      this.targetRainIntensity = 0;
      this.targetWetness = 0.02;
    } else if (mode === 'golden_sunset') {
      this.skyTexture = this.buildSkyTexture('#1e293b', '#7c3f58', '#f59e0b', 'rgba(255,180,85,0.65)');
      this.sunLight.color.setHex(0xffb469);
      this.sunLight.intensity = 2.55;
      this.sunDir.set(0.75, 0.22, -0.62).normalize();
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x1f2430);
      this.hemiLight.intensity = 0.85;
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 0.95;
      fogColor = 0x87584c;
      fogDensity = 0.0021;
      this.targetRainIntensity = 0;
      this.targetWetness = 0.14;
    } else if (mode === 'cloudy_mountain') {
      this.skyTexture = this.buildSkyTexture('#334155', '#64748b', '#cbd5e1', 'rgba(255,255,255,0.28)');
      this.sunLight.color.setHex(0xf1f5f9);
      this.sunLight.intensity = 1.75;
      this.sunDir.set(-0.45, 0.68, 0.58).normalize();
      this.hemiLight.color.setHex(0xcbd5e1);
      this.hemiLight.groundColor.setHex(0x2d3730);
      this.hemiLight.intensity = 1.0;
      this.rimLight.color.setHex(0xe2e8f0);
      this.rimLight.intensity = 0.7;
      fogColor = 0x9aa6b5;
      fogDensity = 0.0036;
      this.targetRainIntensity = 0;
      this.targetWetness = 0.1;
    } else if (mode === 'clear_night') {
      this.skyTexture = this.buildSkyTexture('#030712', '#0f172a', '#1e293b', 'rgba(147,197,253,0.16)');
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.62;
      this.sunDir.set(-0.4, 0.55, 0.7).normalize();
      this.hemiLight.color.setHex(0x3b82f6);
      this.hemiLight.groundColor.setHex(0x090d16);
      this.hemiLight.intensity = 0.45;
      this.rimLight.color.setHex(0xf59e0b);
      this.rimLight.intensity = 0.85;
      fogColor = 0x0b1120;
      fogDensity = 0.003;
      this.targetRainIntensity = 0;
      this.targetWetness = 0.48; // Aspal kota malam agak lembap memantulkan lampu kota
    } else {
      // heavy_rain
      this.skyTexture = this.buildSkyTexture('#0f172a', '#1e293b', '#334155');
      this.sunLight.color.setHex(0x94a3b8);
      this.sunLight.intensity = 0.78;
      this.sunDir.set(0.3, 0.62, 0.65).normalize();
      this.hemiLight.color.setHex(0x64748b);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.hemiLight.intensity = 0.68;
      this.rimLight.color.setHex(0x60a5fa);
      this.rimLight.intensity = 0.9;
      fogColor = 0x1e293b;
      fogDensity = 0.0048;
      this.targetRainIntensity = 1.0;
      this.targetWetness = 0.96;
    }

    const skyMat = this.skyMesh.material as THREE.MeshBasicMaterial;
    skyMat.map = this.skyTexture;
    skyMat.needsUpdate = true;

    this.sunColor.copy(this.sunLight.color);
    this.scene.fog = new THREE.FogExp2(fogColor, fogDensity);
    this.scene.background = new THREE.Color(fogColor);

    if (instant) {
      this.wetness = this.targetWetness;
      this.rainIntensity = this.targetRainIntensity;
    }
  }

  public update(dt: number, focusPos: THREE.Vector3): WeatherSnapshot {
    this.elapsedTime += dt;

    // Awan bergerak perlahan mengelilingi horizon kota
    this.cloudGroup.rotation.y += dt * 0.006;
    this.skyMesh.position.copy(focusPos);

    // Arahkan bayangan matahari agar selalu tajam di sekitar mobil
    this.sunLight.position.copy(focusPos).addScaledVector(this.sunDir, 90);
    this.sunLight.target.position.copy(focusPos);

    // Transisi tingkat kebasahan & penguapan jalan secara realistis
    const wetRate = this.targetWetness > this.wetness ? 0.16 : 0.06;
    this.wetness = THREE.MathUtils.lerp(this.wetness, this.targetWetness, Math.min(1, dt * wetRate));
    this.rainIntensity = THREE.MathUtils.lerp(
      this.rainIntensity,
      this.targetRainIntensity,
      Math.min(1, dt * 0.6)
    );

    // Animasi hujan jatuh di sekitar kamera/mobil
    if (this.rainPoints && this.rainVelocities) {
      const showRain = this.rainIntensity > 0.04;
      this.rainPoints.visible = showRain;
      if (showRain) {
        this.rainPoints.position.set(focusPos.x, 0, focusPos.z);
        const posAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const count = this.rainVelocities.length;
        for (let i = 0; i < count; i++) {
          let y = arr[i * 3 + 1] - this.rainVelocities[i] * dt;
          if (y < 0) {
            y = 38 + Math.random() * 6;
          }
          arr[i * 3 + 1] = y;
        }
        posAttr.needsUpdate = true;
        (this.rainPoints.material as THREE.PointsMaterial).opacity = 0.58 * this.rainIntensity;
      }
    }

    return {
      wetness: this.wetness,
      rainIntensity: this.rainIntensity,
      sunDirection: this.sunDir,
      sunColor: this.sunColor,
      isNightOrRain:
        this.currentMode === 'clear_night' ||
        this.currentMode === 'heavy_rain' ||
        this.currentMode === 'golden_sunset',
    };
  }

  public dispose(): void {
    if (this.skyTexture) this.skyTexture.dispose();
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
    if (this.rainPoints) {
      this.rainPoints.geometry.dispose();
      (this.rainPoints.material as THREE.Material).dispose();
    }
  }
}
