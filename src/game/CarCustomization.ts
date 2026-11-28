// CarCustomization.ts — Sistem Kustomisasi Skin, Cat PBR, Velg, Kaliper, dan Tinta Jendela

import * as THREE from 'three';
import type {
  BodyColorOption,
  CalipersHolder,
  CarCustomization,
  CaliperColorOption,
  RimDesignOption,
  WindowTintOption,
} from './types_internal';

// 27 Pilihan Warna Bodi: 12 Dasar + 8 Metalik + 4 Mutiara + 3 Matte
export const BODY_COLORS: BodyColorOption[] = [
  // 12 Warna Dasar (Solid)
  { id: 'solid_white', name: 'Putih Alpin', hex: '#F1F5F9', finish: 'solid' },
  { id: 'solid_black', name: 'Hitam Obsidian', hex: '#11151C', finish: 'solid' },
  { id: 'solid_red', name: 'Merah Balap', hex: '#B91C1C', finish: 'solid' },
  { id: 'solid_blue', name: 'Biru Kobalt', hex: '#1D4ED8', finish: 'solid' },
  { id: 'solid_yellow', name: 'Kuning Sirkuit', hex: '#EAB308', finish: 'solid' },
  { id: 'solid_orange', name: 'Oranye Sunset', hex: '#EA580C', finish: 'solid' },
  { id: 'solid_green', name: 'Hijau Britania', hex: '#15803D', finish: 'solid' },
  { id: 'solid_gray', name: 'Abu Beton', hex: '#64748B', finish: 'solid' },
  { id: 'solid_navy', name: 'Biru Dongker', hex: '#1E293B', finish: 'solid' },
  { id: 'solid_burgundy', name: 'Merah Marun', hex: '#7F1D1D', finish: 'solid' },
  { id: 'solid_cream', name: 'Krem Klasik', hex: '#E7DEC8', finish: 'solid' },
  { id: 'solid_teal', name: 'Hijau Toska', hex: '#0F766E', finish: 'solid' },

  // 8 Warna Metalik
  { id: 'met_silver', name: 'Perak Titanium', hex: '#B8C2CE', finish: 'metallic' },
  { id: 'met_gunmetal', name: 'Grafit Metalik', hex: '#3B4252', finish: 'metallic' },
  { id: 'met_sapphire', name: 'Biru Safir', hex: '#1E40AF', finish: 'metallic' },
  { id: 'met_crimson', name: 'Merah Karmin', hex: '#991B1B', finish: 'metallic' },
  { id: 'met_champagne', name: 'Emas Sampanye', hex: '#C6A664', finish: 'metallic' },
  { id: 'met_emerald', name: 'Zamrud Metalik', hex: '#065F46', finish: 'metallic' },
  { id: 'met_bronze', name: 'Perunggu Hangat', hex: '#7C4A2D', finish: 'metallic' },
  { id: 'met_midnight', name: 'Biru Tengah Malam', hex: '#0F172A', finish: 'metallic' },

  // 4 Warna Mutiara (Iridescence PBR)
  { id: 'pearl_white', name: 'Mutiara Salju', hex: '#F8FAFC', finish: 'pearl', pearlTint: '#BAE6FD' },
  { id: 'pearl_ocean', name: 'Mutiara Samudra', hex: '#0369A1', finish: 'pearl', pearlTint: '#67E8F9' },
  { id: 'pearl_sunset', name: 'Mutiara Lembayung', hex: '#9D174D', finish: 'pearl', pearlTint: '#FDBA74' },
  { id: 'pearl_emerald', name: 'Mutiara Giok', hex: '#047857', finish: 'pearl', pearlTint: '#A7F3D0' },

  // 3 Warna Matte
  { id: 'matte_stealth', name: 'Hitam Matte Stealth', hex: '#181A1F', finish: 'matte' },
  { id: 'matte_slate', name: 'Abu Matte Taktis', hex: '#334155', finish: 'matte' },
  { id: 'matte_olive', name: 'Zaitun Matte', hex: '#3F4E3A', finish: 'matte' },
];

// 10 Desain Velg Unik
export const RIM_DESIGNS: RimDesignOption[] = [
  { id: 0, name: 'Palang 5 Klasik', spokes: 5, style: 'classic' },
  { id: 1, name: 'Bintang Y-Spoke', spokes: 5, style: 'yspoke' },
  { id: 2, name: 'Multi-Spoke Balap', spokes: 10, style: 'multispoke' },
  { id: 3, name: 'Turbin Aero', spokes: 8, style: 'turbine' },
  { id: 4, name: 'Deep Dish Sport', spokes: 6, style: 'deepdish' },
  { id: 5, name: 'Mesh Jaring GT', spokes: 12, style: 'mesh' },
  { id: 6, name: 'Palang 6 Tangguh', spokes: 6, style: 'offroad' },
  { id: 7, name: 'Monoblok Forged', spokes: 7, style: 'forged' },
  { id: 8, name: 'Karbon Split', spokes: 5, style: 'carbon' },
  { id: 9, name: 'Palang Ganda LMP', spokes: 10, style: 'gt' },
];

// 5 Warna Kaliper Rem
export const CALIPER_COLORS: CaliperColorOption[] = [
  { id: 'red', name: 'Merah Brembo', hex: '#DC2626' },
  { id: 'blue', name: 'Biru Elektrik', hex: '#2563EB' },
  { id: 'yellow', name: 'Kuning Balap', hex: '#EAB308' },
  { id: 'black', name: 'Hitam Anodized', hex: '#1E293B' },
  { id: 'silver', name: 'Perak Aluminium', hex: '#CBD5E1' },
];

// 3 Tingkat Tinta Jendela
export const WINDOW_TINTS: WindowTintOption[] = [
  { id: 'clear', name: 'Bening', opacity: 0.28, color: '#94A3B8' },
  { id: 'light', name: 'Sedikit Gelap', opacity: 0.56, color: '#1E293B' },
  { id: 'dark', name: 'Sangat Gelap', opacity: 0.82, color: '#090D16' },
];

export function getDefaultCustomization(defaultColorId = 'met_silver'): CarCustomization {
  return {
    colorId: defaultColorId,
    rimDesignId: 1,
    rimSize: 19,
    caliperColorId: 'red',
    windowTintId: 'light',
  };
}

// Membuat atau memperbarui material cat mobil PBR sesuai pilihan finish
export function applyPaintMaterial(
  mat: THREE.MeshPhysicalMaterial,
  colorOption: BodyColorOption
): void {
  mat.color.set(colorOption.hex);
  if (colorOption.finish === 'solid') {
    mat.metalness = 0.12;
    mat.roughness = 0.22;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.06;
    mat.iridescence = 0.0;
    mat.envMapIntensity = 1.25;
  } else if (colorOption.finish === 'metallic') {
    mat.metalness = 0.86;
    mat.roughness = 0.24;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.05;
    mat.iridescence = 0.0;
    mat.envMapIntensity = 1.6;
  } else if (colorOption.finish === 'pearl') {
    mat.metalness = 0.65;
    mat.roughness = 0.2;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.04;
    mat.iridescence = 0.75;
    mat.iridescenceIOR = 1.35;
    mat.iridescenceThicknessRange = [180, 420];
    mat.envMapIntensity = 1.65;
  } else {
    // matte
    mat.metalness = 0.25;
    mat.roughness = 0.68;
    mat.clearcoat = 0.08;
    mat.clearcoatRoughness = 0.55;
    mat.iridescence = 0.0;
    mat.envMapIntensity = 0.85;
  }
  mat.needsUpdate = true;
}

// Membangun geometri 3D velg detail untuk 10 desain berbeda
export function buildRimGroup(
  design: RimDesignOption,
  rimRadius: number,
  rimWidth: number,
  rimMat: THREE.Material
): THREE.Group {
  const rimGroup = new THREE.Group();
  rimGroup.name = 'rim_assembly';

  // Bibir luar velg (barrel)
  const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, rimWidth * 0.82, 28, 1, true);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrelMesh = new THREE.Mesh(barrelGeo, rimMat);
  rimGroup.add(barrelMesh);

  // Cincin bibir luar (outer lip)
  const lipRadius = design.style === 'deepdish' ? rimRadius * 0.98 : rimRadius * 0.96;
  const lipGeo = new THREE.TorusGeometry(lipRadius, rimRadius * 0.075, 10, 28);
  lipGeo.rotateY(Math.PI / 2);
  const lipMesh = new THREE.Mesh(lipGeo, rimMat);
  lipMesh.position.x = rimWidth * 0.36;
  rimGroup.add(lipMesh);

  // Hub tengah + 5 baut roda
  const hubGeo = new THREE.CylinderGeometry(rimRadius * 0.24, rimRadius * 0.26, rimWidth * 0.48, 18);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMesh = new THREE.Mesh(hubGeo, rimMat);
  hubMesh.position.x = rimWidth * 0.14;
  rimGroup.add(hubMesh);

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    metalness: 0.95,
    roughness: 0.15,
  });
  const boltGeo = new THREE.CylinderGeometry(rimRadius * 0.028, rimRadius * 0.028, rimWidth * 0.14, 6);
  boltGeo.rotateZ(Math.PI / 2);
  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.set(
      rimWidth * 0.36,
      Math.cos(ba) * rimRadius * 0.15,
      Math.sin(ba) * rimRadius * 0.15
    );
    rimGroup.add(bolt);
  }

  // Jari-jari velg sesuai desain
  const spokeCount = design.spokes;
  const spokeLen = rimRadius * 0.76;
  const spokeThickness =
    design.style === 'offroad'
      ? rimRadius * 0.14
      : design.style === 'multispoke' || design.style === 'mesh'
        ? rimRadius * 0.055
        : rimRadius * 0.088;

  const xOffset = design.style === 'deepdish' ? rimWidth * 0.12 : rimWidth * 0.28;

  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2;
    if (design.style === 'yspoke' || design.style === 'gt') {
      // Dua cabang membentuk huruf Y atau palang ganda
      for (const spread of [-0.17, 0.17]) {
        const spokeGeo = new THREE.BoxGeometry(rimWidth * 0.12, spokeLen, spokeThickness * 0.68);
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        const a = angle + spread * 0.55;
        spoke.position.set(
          xOffset,
          Math.cos(a) * (rimRadius * 0.54),
          Math.sin(a) * (rimRadius * 0.54)
        );
        spoke.rotation.x = a + spread * 0.45;
        rimGroup.add(spoke);
      }
    } else if (design.style === 'turbine') {
      // Bilah miring aerodinamis
      const spokeGeo = new THREE.BoxGeometry(rimWidth * 0.14, spokeLen, spokeThickness * 1.15);
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.set(
        xOffset,
        Math.cos(angle) * (rimRadius * 0.52),
        Math.sin(angle) * (rimRadius * 0.52)
      );
      spoke.rotation.x = angle + 0.32;
      rimGroup.add(spoke);
    } else {
      const spokeGeo = new THREE.BoxGeometry(rimWidth * 0.13, spokeLen, spokeThickness);
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.set(
        xOffset,
        Math.cos(angle) * (rimRadius * 0.52),
        Math.sin(angle) * (rimRadius * 0.52)
      );
      spoke.rotation.x = angle;
      rimGroup.add(spoke);
    }
  }

  return rimGroup;
}

// Antarmuka internal referensi part mobil untuk update real-time
export interface CarRigReferences {
  root: THREE.Group;
  bodyPaintMat: THREE.MeshPhysicalMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  caliperMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  wheelPivots: THREE.Group[]; // [FL, FR, RL, RR]
  wheelSpinGroups: THREE.Group[]; // Grup roda yang berputar
  rimSlots: THREE.Group[]; // Slot untuk menukar desain velg
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightSpots: THREE.SpotLight[];
  headlightLenses: THREE.Mesh[];
  windshieldMesh: THREE.Mesh;
  frontBumperMesh: THREE.Mesh;
  smokeEmitterPos: THREE.Vector3;
  baseWheelRadius: number;
  baseWheelWidth: number;
}

// Terapkan seluruh kustomisasi ke rig mobil yang sedang aktif secara real-time
export function applyCarCustomization(
  rig: CarRigReferences,
  customization: CarCustomization,
  _calipers?: CalipersHolder
): void {
  const colorOpt = BODY_COLORS.find((c) => c.id === customization.colorId) ?? BODY_COLORS[0];
  applyPaintMaterial(rig.bodyPaintMat, colorOpt);

  const caliperOpt =
    CALIPER_COLORS.find((c) => c.id === customization.caliperColorId) ?? CALIPER_COLORS[0];
  rig.caliperMat.color.set(caliperOpt.hex);
  rig.caliperMat.needsUpdate = true;

  const tintOpt =
    WINDOW_TINTS.find((t) => t.id === customization.windowTintId) ?? WINDOW_TINTS[1];
  rig.glassMat.color.set(tintOpt.color);
  rig.glassMat.opacity = tintOpt.opacity;
  rig.glassMat.needsUpdate = true;

  const rimOpt = RIM_DESIGNS.find((r) => r.id === customization.rimDesignId) ?? RIM_DESIGNS[0];
  // Warna velg menyesuaikan gaya (karbon gelap vs aluminium terang)
  if (rimOpt.style === 'carbon' || rimOpt.style === 'gt') {
    rig.rimMat.color.set('#222731');
    rig.rimMat.roughness = 0.26;
    rig.rimMat.metalness = 0.82;
  } else {
    rig.rimMat.color.set('#D8E0EA');
    rig.rimMat.roughness = 0.16;
    rig.rimMat.metalness = 0.94;
  }

  // Skala velg proporsional terhadap ukuran inci (17..21)
  const sizeRatio = 0.62 + ((customization.rimSize - 17) / 4) * 0.14;
  const rimRadius = rig.baseWheelRadius * sizeRatio;

  rig.rimSlots.forEach((slot, idx) => {
    while (slot.children.length > 0) {
      const child = slot.children.pop()!;
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
    }
    const newRim = buildRimGroup(rimOpt, rimRadius, rig.baseWheelWidth, rig.rimMat);
    // Sisi kiri dan kanan mobil dicerminkan agar baut dan bibir velg menghadap keluar
    if (idx % 2 === 0) {
      newRim.rotation.y = Math.PI;
    }
    slot.add(newRim);
  });
}
