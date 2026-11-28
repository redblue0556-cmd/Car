// SkillSystem.ts — 4 Sistem Kemampuan Khusus & Efek Visual 3D

import * as THREE from 'three';
import type { SkillId, SkillState } from './types';

export class SkillSystem {
  private scene: THREE.Scene;
  private skills: SkillState[] = [];

  // Elemen visual 3D di dunia permainan
  private repairAuraMesh: THREE.Mesh;
  private turboFlames: THREE.Mesh[] = [];
  private racingLineMesh: THREE.Mesh;
  private slipstreamRing: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.reset();

    // 1. Visual Perbaikan Cepat: Cincin & aura cahaya hijau lembut mengelilingi mobil
    const auraGeo = new THREE.CylinderGeometry(1.75, 2.05, 1.35, 28, 1, true);
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.repairAuraMesh = new THREE.Mesh(auraGeo, auraMat);
    this.repairAuraMesh.visible = false;
    this.scene.add(this.repairAuraMesh);

    // 2. Visual Dorongan Turbo: Api menyembur dari knalpot belakang
    const flameGeo = new THREE.ConeGeometry(0.14, 0.95, 10);
    flameGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const fMat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const flame = new THREE.Mesh(flameGeo, fMat);
      flame.visible = false;
      this.scene.add(flame);
      this.turboFlames.push(flame);
    }

    // 3. Visual Jalur Terbaik: Garis panah bercahaya di atas aspal memandu tikungan
    const lineGeo = new THREE.PlaneGeometry(1.4, 34, 1, 16);
    lineGeo.rotateX(-Math.PI / 2);
    const lineMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.racingLineMesh = new THREE.Mesh(lineGeo, lineMat);
    this.racingLineMesh.visible = false;
    this.scene.add(this.racingLineMesh);

    // 4. Visual Potong Jalan: Cincin aerodinamis mengurangi hambatan angin
    const slipGeo = new THREE.TorusGeometry(1.35, 0.04, 8, 28);
    const slipMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.slipstreamRing = new THREE.Mesh(slipGeo, slipMat);
    this.slipstreamRing.visible = false;
    this.scene.add(this.slipstreamRing);
  }

  public reset(): void {
    this.skills = [
      {
        id: 'repair',
        name: 'Perbaikan Cepat',
        keyHint: '1',
        description: 'Memulihkan kondisi kendaraan sebesar 40%',
        cooldownTotal: 30,
        cooldownRemaining: 0,
        activeRemaining: 0,
        duration: 2.2,
      },
      {
        id: 'turbo',
        name: 'Dorongan Turbo',
        keyHint: '2',
        description: 'Kecepatan & tenaga naik +25% selama 5 detik',
        cooldownTotal: 45,
        cooldownRemaining: 0,
        activeRemaining: 0,
        duration: 5.0,
      },
      {
        id: 'racing_line',
        name: 'Jalur Terbaik',
        keyHint: '3',
        description: 'Menyoroti jalur optimal di aspal saat mendekati tikungan',
        cooldownTotal: 20,
        cooldownRemaining: 0,
        activeRemaining: 0,
        duration: 8.0,
      },
      {
        id: 'slipstream',
        name: 'Potong Jalan',
        keyHint: '4',
        description: 'Mengurangi hambatan angin selama 6 detik',
        cooldownTotal: 60,
        cooldownRemaining: 0,
        activeRemaining: 0,
        duration: 6.0,
      },
    ];
  }

  public activate(id: SkillId): { activated: boolean; healAmount: number } {
    const skill = this.skills.find((s) => s.id === id);
    if (!skill || skill.cooldownRemaining > 0) {
      return { activated: false, healAmount: 0 };
    }
    skill.cooldownRemaining = skill.cooldownTotal;
    skill.activeRemaining = skill.duration;

    return {
      activated: true,
      healAmount: id === 'repair' ? 40 : 0,
    };
  }

  public isActive(id: SkillId): boolean {
    const s = this.skills.find((sk) => sk.id === id);
    return !!s && s.activeRemaining > 0;
  }

  public update(
    dt: number,
    carPos: THREE.Vector3,
    carHeading: number,
    curve: THREE.CatmullRomCurve3 | null,
    currentT: number
  ): void {
    for (const s of this.skills) {
      if (s.cooldownRemaining > 0) {
        s.cooldownRemaining = Math.max(0, s.cooldownRemaining - dt);
      }
      if (s.activeRemaining > 0) {
        s.activeRemaining = Math.max(0, s.activeRemaining - dt);
      }
    }

    // 1. Efek aura hijau Perbaikan Cepat
    const repairSkill = this.skills[0];
    if (repairSkill.activeRemaining > 0) {
      this.repairAuraMesh.visible = true;
      this.repairAuraMesh.position.set(carPos.x, 0.72, carPos.z);
      this.repairAuraMesh.rotation.y += dt * 3.5;
      const ratio = repairSkill.activeRemaining / repairSkill.duration;
      (this.repairAuraMesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(ratio * Math.PI) * 0.55;
    } else {
      this.repairAuraMesh.visible = false;
    }

    // 2. Efek api knalpot Dorongan Turbo
    const turboActive = this.skills[1].activeRemaining > 0;
    const sinH = Math.sin(carHeading);
    const cosH = Math.cos(carHeading);
    this.turboFlames.forEach((flame, idx) => {
      flame.visible = turboActive;
      if (turboActive) {
        const side = idx === 0 ? -0.42 : 0.42;
        const fx = carPos.x - sinH * 2.55 + cosH * side;
        const fz = carPos.z - cosH * 2.55 - sinH * side;
        flame.position.set(fx, 0.34, fz);
        flame.rotation.y = carHeading;
        const flicker = 0.85 + Math.random() * 0.55;
        flame.scale.set(1, 1, flicker);
      }
    });

    // 3. Efek Jalur Terbaik: lengkungkan garis bercahaya mengikuti kurva di depan mobil
    const lineActive = this.skills[2].activeRemaining > 0 && curve !== null;
    this.racingLineMesh.visible = lineActive;
    if (lineActive && curve) {
      const posAttr = this.racingLineMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      const rows = 17;
      for (let r = 0; r < rows; r++) {
        const frac = r / (rows - 1);
        const sampleT = (currentT + frac * 0.045) % 1;
        const pt = curve.getPointAt(sampleT);
        const tan = curve.getTangentAt(sampleT).normalize();
        const rx = -tan.z;
        const rz = tan.x;
        const halfW = 0.52 * (1 - frac * 0.35);

        const idxL = r * 2;
        const idxR = r * 2 + 1;
        posAttr.setXYZ(idxL, pt.x - rx * halfW, 0.06, pt.z - rz * halfW);
        posAttr.setXYZ(idxR, pt.x + rx * halfW, 0.06, pt.z + rz * halfW);
      }
      posAttr.needsUpdate = true;
      this.racingLineMesh.position.set(0, 0, 0);
    }

    // 4. Efek Potong Jalan (Aero Slipstream)
    const slipActive = this.skills[3].activeRemaining > 0;
    this.slipstreamRing.visible = slipActive;
    if (slipActive) {
      this.slipstreamRing.position.set(carPos.x + sinH * 1.4, 0.72, carPos.z + cosH * 1.4);
      this.slipstreamRing.rotation.y = carHeading;
    }
  }

  public getStates(): SkillState[] {
    return this.skills.map((s) => ({ ...s }));
  }

  public dispose(): void {
    this.scene.remove(this.repairAuraMesh);
    this.repairAuraMesh.geometry.dispose();
    (this.repairAuraMesh.material as THREE.Material).dispose();

    for (const f of this.turboFlames) {
      this.scene.remove(f);
      f.geometry.dispose();
      (f.material as THREE.Material).dispose();
    }

    this.scene.remove(this.racingLineMesh);
    this.racingLineMesh.geometry.dispose();
    (this.racingLineMesh.material as THREE.Material).dispose();

    this.scene.remove(this.slipstreamRing);
    this.slipstreamRing.geometry.dispose();
    (this.slipstreamRing.material as THREE.Material).dispose();
  }
}
