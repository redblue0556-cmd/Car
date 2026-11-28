// CarFleet.ts — Data 7 Jenis Mobil Realistis, Fisika Berkendara, & Pembangun Model 3D Multi-Part

import * as THREE from 'three';
import {
  applyCarCustomization,
  type CarRigReferences,
  getDefaultCustomization,
} from './CarCustomization';
import type { CarClassType, CarCustomization, CarSpec } from './types';

// Daftar 7 mobil resmi dengan spesifikasi fisika dan karakter suara unik
export const CAR_FLEET: CarSpec[] = [
  {
    id: 'sedan_elegan',
    index: 1,
    name: 'Aurelia E-350 Executive',
    codeName: 'Sedan Kota Elegan',
    category: 'Executive Sedan',
    classType: 'sedan_elegan',
    description:
      'Sedan mewah berdesain proporsional dengan suspensi empuk, pengendalian halus, dan akselerasi stabil untuk jalan raya kota.',
    topSpeedKmh: 235,
    accelScore: 76,
    handlingScore: 82,
    durabilityScore: 84,
    maxSpeedMs: 65.3,
    engineForce: 15500,
    brakeForce: 22000,
    massKg: 1580,
    turnRate: 2.35,
    grip: 0.92,
    suspensionStiffness: 0.85,
    rideHeight: 0.14,
    offroadStability: 0.72,
    baseRpmHz: 52,
    maxRpmHz: 205,
    cylinders: 6,
    length: 4.82,
    width: 1.88,
    height: 1.42,
    wheelRadius: 0.34,
    wheelWidth: 0.24,
    wheelbase: 2.86,
    trackWidth: 1.62,
    defaultColorId: 'met_silver',
  },
  {
    id: 'sedan_sport',
    index: 2,
    name: 'Valiant RS-4 TwinTurbo',
    codeName: 'Sedan Sport Cepat',
    category: 'Sport Sedan',
    classType: 'sedan_sport',
    description:
      'Sedan sport bertenaga twin-turbo dengan respons kemudi tajam, rasio gigi rapat, dan stabilitas tinggi di kecepatan puncak.',
    topSpeedKmh: 278,
    accelScore: 88,
    handlingScore: 89,
    durabilityScore: 78,
    maxSpeedMs: 77.2,
    engineForce: 19200,
    brakeForce: 25500,
    massKg: 1520,
    turnRate: 2.55,
    grip: 0.95,
    suspensionStiffness: 1.0,
    rideHeight: 0.12,
    offroadStability: 0.68,
    baseRpmHz: 62,
    maxRpmHz: 255,
    cylinders: 8,
    length: 4.74,
    width: 1.9,
    height: 1.36,
    wheelRadius: 0.34,
    wheelWidth: 0.26,
    wheelbase: 2.82,
    trackWidth: 1.66,
    defaultColorId: 'solid_red',
  },
  {
    id: 'suv_tangguh',
    index: 3,
    name: 'Atlas Terrain X-450',
    codeName: 'SUV Tangguh & Stabil',
    category: 'Performance SUV',
    classType: 'suv',
    description:
      'SUV premium dengan jarak pijak lebar, ketahanan bodi luar biasa, serta cengkeraman mantap saat melibas genangan air hujan.',
    topSpeedKmh: 228,
    accelScore: 74,
    handlingScore: 75,
    durabilityScore: 96,
    maxSpeedMs: 63.3,
    engineForce: 20500,
    brakeForce: 26500,
    massKg: 2150,
    turnRate: 2.08,
    grip: 0.91,
    suspensionStiffness: 0.78,
    rideHeight: 0.23,
    offroadStability: 0.95,
    baseRpmHz: 46,
    maxRpmHz: 185,
    cylinders: 8,
    length: 4.94,
    width: 2.02,
    height: 1.72,
    wheelRadius: 0.4,
    wheelWidth: 0.28,
    wheelbase: 2.94,
    trackWidth: 1.74,
    defaultColorId: 'met_gunmetal',
  },
  {
    id: 'supercar_aero',
    index: 4,
    name: 'Veloce GT-R9 Carbon',
    codeName: 'Supercar Aerodinamis',
    category: 'Hyper Supercar',
    classType: 'supercar',
    description:
      'Supercar bermesin tengah dengan profil bodi rendah, downforce aerodinamis besar, dan kecepatan puncak menembus 330 km/jam.',
    topSpeedKmh: 332,
    accelScore: 96,
    handlingScore: 93,
    durabilityScore: 68,
    maxSpeedMs: 92.2,
    engineForce: 23500,
    brakeForce: 30000,
    massKg: 1380,
    turnRate: 2.65,
    grip: 0.97,
    suspensionStiffness: 1.15,
    rideHeight: 0.09,
    offroadStability: 0.56,
    baseRpmHz: 75,
    maxRpmHz: 310,
    cylinders: 10,
    length: 4.58,
    width: 2.04,
    height: 1.16,
    wheelRadius: 0.34,
    wheelWidth: 0.3,
    wheelbase: 2.72,
    trackWidth: 1.76,
    defaultColorId: 'solid_orange',
  },
  {
    id: 'pickup_kuat',
    index: 5,
    name: 'Titan Hauler V8 4x4',
    codeName: 'Pickup Kuat Jalan Kasar',
    category: 'Utility Pickup V8',
    classType: 'pickup',
    description:
      'Truk pickup kabin ganda bertorsi raksasa. Tidak gentar menghadapi tanjakan pegunungan, trotoar, maupun tabrakan keras.',
    topSpeedKmh: 205,
    accelScore: 71,
    handlingScore: 70,
    durabilityScore: 99,
    maxSpeedMs: 56.9,
    engineForce: 21800,
    brakeForce: 27000,
    massKg: 2380,
    turnRate: 1.98,
    grip: 0.89,
    suspensionStiffness: 0.72,
    rideHeight: 0.27,
    offroadStability: 0.99,
    baseRpmHz: 40,
    maxRpmHz: 168,
    cylinders: 8,
    length: 5.26,
    width: 2.04,
    height: 1.78,
    wheelRadius: 0.42,
    wheelWidth: 0.29,
    wheelbase: 3.18,
    trackWidth: 1.76,
    defaultColorId: 'met_sapphire',
  },
  {
    id: 'hatchback_lincah',
    index: 6,
    name: 'Apex RS-200 HotHatch',
    codeName: 'Hatchback Lincah Tikungan',
    category: 'Hot Hatchback',
    classType: 'hatchback',
    description:
      'Hatchback ringan berjarak sumbu pendek yang sangat lincah melahap tikungan tajam pegunungan dan gang kota sempit.',
    topSpeedKmh: 248,
    accelScore: 84,
    handlingScore: 96,
    durabilityScore: 76,
    maxSpeedMs: 68.9,
    engineForce: 15800,
    brakeForce: 23500,
    massKg: 1260,
    turnRate: 2.95,
    grip: 0.98,
    suspensionStiffness: 1.05,
    rideHeight: 0.13,
    offroadStability: 0.78,
    baseRpmHz: 58,
    maxRpmHz: 245,
    cylinders: 4,
    length: 4.18,
    width: 1.84,
    height: 1.44,
    wheelRadius: 0.32,
    wheelWidth: 0.23,
    wheelbase: 2.58,
    trackWidth: 1.58,
    defaultColorId: 'solid_yellow',
  },
  {
    id: 'mobil_balap',
    index: 7,
    name: 'Proto LMP-1 Works GT',
    codeName: 'Mobil Balap Profesional',
    category: 'Track Prototype GT',
    classType: 'racecar',
    description:
      'Mobil balap sirkuit profesional bersayap belakang karbon penuh, suspensi kaku, dan cengkeraman maksimum di lintasan kering maupun basah.',
    topSpeedKmh: 345,
    accelScore: 99,
    handlingScore: 98,
    durabilityScore: 72,
    maxSpeedMs: 95.8,
    engineForce: 25600,
    brakeForce: 33000,
    massKg: 1210,
    turnRate: 2.85,
    grip: 1.02,
    suspensionStiffness: 1.25,
    rideHeight: 0.08,
    offroadStability: 0.6,
    baseRpmHz: 82,
    maxRpmHz: 340,
    cylinders: 12,
    length: 4.72,
    width: 2.06,
    height: 1.1,
    wheelRadius: 0.34,
    wheelWidth: 0.32,
    wheelbase: 2.84,
    trackWidth: 1.78,
    defaultColorId: 'pearl_white',
  },
];

// Cache tekstur prosedural agar hemat memori
let cachedTireTreadTex: THREE.CanvasTexture | null = null;
let cachedTireBumpTex: THREE.CanvasTexture | null = null;
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
let cachedCrackGlassTex: THREE.CanvasTexture | null = null;

// Tekstur tapak ban karet realistis (Canvas prosedural, nol file eksternal)
function getTireTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  if (cachedTireTreadTex && cachedTireBumpTex) {
    return { map: cachedTireTreadTex, bumpMap: cachedTireBumpTex };
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14171c';
  ctx.fillRect(0, 0, 256, 256);

  // Alur tapak ban V-shape + garis drainase air hujan
  ctx.strokeStyle = '#090b0e';
  ctx.lineWidth = 6;
  for (let y = 0; y < 256; y += 24) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(128, y + 14);
    ctx.lineTo(236, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#07080a';
  ctx.fillRect(88, 0, 12, 256);
  ctx.fillRect(156, 0, 12, 256);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 5);

  const bump = new THREE.CanvasTexture(canvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(1, 5);

  cachedTireTreadTex = map;
  cachedTireBumpTex = bump;
  return { map, bumpMap: bump };
}

// Bayangan kontak lembut di bawah sasis agar mobil menapak sempurna di aspal
function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.42)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedContactShadowTex = tex;
  return tex;
}

// Tekstur retakan kaca saat mobil mengalami kerusakan benturan
function getCrackedGlassTexture(): THREE.CanvasTexture {
  if (cachedCrackGlassTex) return cachedCrackGlassTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.lineWidth = 1.6;
  const cx = 165;
  const cy = 115;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + (i % 2) * 0.14;
    const len = 35 + ((i * 29) % 75);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len * 0.5, cy + Math.sin(a) * len * 0.5 + 8);
    ctx.lineTo(cx + Math.cos(a + 0.08) * len, cy + Math.sin(a + 0.08) * len);
    ctx.stroke();
  }
  for (let r = 18; r <= 54; r += 18) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCrackGlassTex = tex;
  return tex;
}

interface CabinProportions {
  beltY: number;
  roofY: number;
  hoodFrontY: number;
  deckY: number;
  cowlX: number;
  roofFrontX: number;
  roofRearX: number;
  deckX: number;
}

function getCabinProportions(spec: CarSpec): CabinProportions {
  const hL = spec.length * 0.5;
  const wheelTopY = spec.wheelRadius * 2;
  const c: CarClassType = spec.classType;

  if (c === 'supercar' || c === 'racecar') {
    const beltY = wheelTopY + 0.14;
    return {
      beltY,
      roofY: spec.height,
      hoodFrontY: wheelTopY - 0.04,
      deckY: beltY + 0.05,
      cowlX: hL * 0.34,
      roofFrontX: hL * 0.02,
      roofRearX: -hL * 0.34,
      deckX: -hL * 0.86,
    };
  }
  if (c === 'suv') {
    const beltY = wheelTopY + 0.22;
    return {
      beltY,
      roofY: spec.height,
      hoodFrontY: beltY - 0.06,
      deckY: beltY + 0.02,
      cowlX: hL * 0.34,
      roofFrontX: hL * 0.1,
      roofRearX: -hL * 0.72,
      deckX: -hL * 0.94,
    };
  }
  if (c === 'pickup') {
    const beltY = wheelTopY + 0.2;
    return {
      beltY,
      roofY: spec.height,
      hoodFrontY: beltY - 0.04,
      deckY: beltY + 0.01,
      cowlX: hL * 0.34,
      roofFrontX: hL * 0.1,
      roofRearX: -hL * 0.24,
      deckX: -hL * 0.29,
    };
  }
  if (c === 'hatchback') {
    const beltY = wheelTopY + 0.22;
    return {
      beltY,
      roofY: spec.height,
      hoodFrontY: beltY - 0.1,
      deckY: beltY + 0.02,
      cowlX: hL * 0.34,
      roofFrontX: hL * 0.06,
      roofRearX: -hL * 0.66,
      deckX: -hL * 0.93,
    };
  }
  // Sedan Elegan & Sedan Sport
  const beltY = wheelTopY + 0.21;
  return {
    beltY,
    roofY: spec.height,
    hoodFrontY: beltY - 0.1,
    deckY: beltY + 0.01,
    cowlX: hL * 0.34,
    roofFrontX: hL * 0.05,
    roofRearX: -hL * 0.38,
    deckX: -hL * 0.78,
  };
}

// Menghasilkan profil bodi bawah (dengan potongan lengkung roda nyata agar ban & velg tidak tertutup bodi)
function createLowerBodyProfileShape(spec: CarSpec, prop: CabinProportions): THREE.Shape {
  const hL = spec.length * 0.5;
  const sillY = spec.rideHeight + 0.02;
  const wheelY = spec.wheelRadius;
  const archR = spec.wheelRadius + 0.065;
  const frontAxleX = spec.wheelbase * 0.5;
  const rearAxleX = -spec.wheelbase * 0.5;

  const s = new THREE.Shape();
  // Mulai dari bumper belakang bawah, telusuri tepi bawah & buat lengkungan ruang roda
  s.moveTo(-hL * 0.96, sillY + 0.05);
  s.lineTo(rearAxleX - archR, sillY + 0.01);
  s.lineTo(rearAxleX - archR, wheelY);
  s.absarc(rearAxleX, wheelY, archR, Math.PI, 0, true);
  s.lineTo(rearAxleX + archR, sillY);
  s.lineTo(frontAxleX - archR, sillY);
  s.lineTo(frontAxleX - archR, wheelY);
  s.absarc(frontAxleX, wheelY, archR, Math.PI, 0, true);
  s.lineTo(frontAxleX + archR, sillY + 0.01);
  s.lineTo(hL * 0.96, sillY + 0.02);

  // Hidung depan & kap mesin aerodinamis
  s.quadraticCurveTo(hL * 0.98, sillY + 0.16, hL * 0.94, prop.hoodFrontY);
  s.quadraticCurveTo(hL * 0.65, prop.beltY * 0.97, prop.cowlX, prop.beltY);

  // Garis bahu bodi (beltline) sampai dek belakang / bagasi
  s.lineTo(prop.deckX, prop.deckY);
  if (spec.classType === 'supercar' || spec.classType === 'racecar') {
    s.lineTo(-hL * 0.98, prop.deckY - 0.06);
  } else if (spec.classType === 'pickup') {
    s.lineTo(-hL * 0.97, prop.beltY + 0.02);
  } else {
    s.lineTo(-hL * 0.97, prop.beltY - 0.04);
  }
  s.lineTo(-hL * 0.99, sillY + 0.16);
  s.closePath();

  return s;
}

// Helper membuat pilar miring menghubungkan titik bawah (beltline) ke titik atap
function createPillarBetween(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  thicknessX: number,
  thicknessZ: number,
  mat: THREE.Material
): THREE.Mesh {
  const p1 = new THREE.Vector3(x1, y1, z1);
  const p2 = new THREE.Vector3(x2, y2, z2);
  const len = p1.distanceTo(p2);
  const geo = new THREE.BoxGeometry(thicknessX, len, thicknessZ);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  const dir = p2.clone().sub(p1).normalize();
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return mesh;
}

// Membangun model 3D lengkap satu mobil beserta ruang roda, kabin terbuka, kaca, interior, lampu, dan referensi animasi
export function buildCarModel(
  spec: CarSpec,
  customization?: CarCustomization,
  options?: { isAI?: boolean; isSoftwareGl?: boolean }
): CarRigReferences {
  const custom = customization ?? getDefaultCustomization(spec.defaultColorId);
  const root = new THREE.Group();
  root.name = `car_${spec.id}`;
  const prop = getCabinProportions(spec);

  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: '#cbd5e1',
    metalness: 0.82,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const trimDarkMat = new THREE.MeshStandardMaterial({
    color: 0x151922,
    roughness: 0.62,
    metalness: 0.22,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e26,
    roughness: 0.34,
    metalness: 0.45,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.95,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.48,
    roughness: 0.05,
    metalness: 0.12,
    reflectivity: 0.95,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.28,
    metalness: 0.65,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd8e0ea,
    roughness: 0.16,
    metalness: 0.94,
  });

  // 1. Bodi Bawah Berlekuk Ruang Roda (ExtrudeGeometry hanya sampai beltline sehingga kabin terbuka penuh)
  const bodyWidth = spec.width * 0.86;
  const lowerShape = createLowerBodyProfileShape(spec, prop);
  const extrudeGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: bodyWidth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 12,
  });
  extrudeGeo.translate(0, 0, -bodyWidth * 0.5);
  extrudeGeo.rotateY(-Math.PI / 2);
  extrudeGeo.computeVertexNormals();

  const bodyMesh = new THREE.Mesh(extrudeGeo, bodyPaintMat);
  bodyMesh.castShadow = !options?.isSoftwareGl;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // Sasis inti gelap & pelapis ruang roda (mencegah celah tembus pandang di balik fender)
  const innerWidth = Math.max(0.8, spec.trackWidth - spec.wheelWidth - 0.14);
  const innerChassis = new THREE.Mesh(
    new THREE.BoxGeometry(innerWidth, prop.beltY - spec.rideHeight - 0.12, spec.length * 0.86),
    trimDarkMat
  );
  innerChassis.position.set(0, spec.rideHeight + (prop.beltY - spec.rideHeight) * 0.46, 0);
  root.add(innerChassis);

  // Pelindung lengkung fender tipis warna bodi di sekitar keempat roda
  const fenderFlareGeo = new THREE.TorusGeometry(spec.wheelRadius + 0.065, 0.035, 8, 20, Math.PI);
  fenderFlareGeo.rotateY(Math.PI / 2);
  for (const [fx, fz] of [
    [-spec.width * 0.46, spec.wheelbase * 0.5],
    [spec.width * 0.46, spec.wheelbase * 0.5],
    [-spec.width * 0.46, -spec.wheelbase * 0.5],
    [spec.width * 0.46, -spec.wheelbase * 0.5],
  ]) {
    const flare = new THREE.Mesh(fenderFlareGeo, trimDarkMat);
    flare.position.set(fx, spec.wheelRadius, fz);
    root.add(flare);
  }

  // 2. Side Skirt Aerodinamis (di antara roda depan & belakang)
  const skirtLen = Math.max(1.0, spec.wheelbase - spec.wheelRadius * 2.35);
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.085, skirtLen),
      carbonMat
    );
    skirt.position.set(side * (spec.width * 0.46), spec.rideHeight + 0.055, 0);
    skirt.castShadow = !options?.isSoftwareGl;
    root.add(skirt);
  }

  // 3. Bumper Depan, Splitter, Grille Radiator & Belakang
  const frontZ = spec.length * 0.485 + 0.035;
  const bumperY = spec.rideHeight + spec.wheelRadius * 0.36;
  const frontBumperMesh = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.9, 0.15, 0.14),
    carbonMat
  );
  frontBumperMesh.position.set(0, bumperY - 0.05, frontZ);
  frontBumperMesh.castShadow = !options?.isSoftwareGl;
  root.add(frontBumperMesh);

  // Splitter bawah depan untuk kesan agresif
  const splitterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.94, 0.035, 0.22),
    carbonMat
  );
  splitterMesh.position.set(0, spec.rideHeight + 0.03, frontZ + 0.04);
  root.add(splitterMesh);

  // Grille depan berbingkai + kisi horizontal
  const grilleY = bumperY + 0.11;
  const grilleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.46, 0.15, 0.05),
    trimDarkMat
  );
  grilleMesh.position.set(0, grilleY, frontZ + 0.03);
  root.add(grilleMesh);

  const grilleFrame = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.49, 0.175, 0.03),
    spec.classType === 'sedan_elegan' || spec.classType === 'suv' || spec.classType === 'pickup'
      ? chromeMat
      : carbonMat
  );
  grilleFrame.position.set(0, grilleY, frontZ + 0.015);
  root.add(grilleFrame);

  // Diffuser belakang & knalpot ganda krom
  const rearZ = -spec.length * 0.49;
  const diffuserMesh = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.88, 0.16, 0.16),
    carbonMat
  );
  diffuserMesh.position.set(0, bumperY - 0.03, rearZ);
  root.add(diffuserMesh);

  const exhaustGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.16, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const ex = new THREE.Mesh(exhaustGeo, chromeMat);
    ex.position.set(side * spec.width * 0.28, bumperY - 0.04, rearZ - 0.05);
    root.add(ex);
  }

  // 4. Sayap Spoiler Belakang (Sedan Sport, Supercar, Hatchback, Mobil Balap)
  if (
    spec.classType === 'supercar' ||
    spec.classType === 'racecar' ||
    spec.classType === 'sedan_sport' ||
    spec.classType === 'hatchback'
  ) {
    const wingY =
      spec.classType === 'hatchback'
        ? prop.roofY + 0.02
        : spec.classType === 'racecar'
          ? prop.roofY - 0.02
          : prop.deckY + 0.22;
    const wingZ =
      spec.classType === 'hatchback' ? prop.deckX + 0.1 : -spec.length * 0.46;

    const wingBlade = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.88, 0.04, 0.22),
      carbonMat
    );
    wingBlade.position.set(0, wingY, wingZ);
    wingBlade.rotation.x = -0.09;
    wingBlade.castShadow = !options?.isSoftwareGl;
    root.add(wingBlade);

    if (spec.classType !== 'hatchback') {
      for (const side of [-0.3, 0.3]) {
        const strut = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, Math.max(0.14, wingY - prop.deckY), 0.12),
          carbonMat
        );
        strut.position.set(side * spec.width, (wingY + prop.deckY) * 0.5, wingZ);
        root.add(strut);
      }
    }
  }

  // Bak belakang terbuka khusus Pickup
  if (spec.classType === 'pickup') {
    const bedFloor = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.78, 0.05, spec.length * 0.34),
      trimDarkMat
    );
    bedFloor.position.set(0, prop.beltY - 0.14, -spec.length * 0.32);
    root.add(bedFloor);
  }

  // 5. Struktur Kabin Terbuka (Atap, Pilar A/B/C, Kaca Depan, Samping & Belakang Transparan)
  const lowerCabinHalfW = spec.width * 0.42;
  const roofHalfW = spec.width * 0.34;
  const roofLen = Math.max(0.55, prop.roofFrontX - prop.roofRearX);
  const roofCenterZ = (prop.roofFrontX + prop.roofRearX) * 0.5;

  // Panel Atap Cat Utama + Trim Langit-langit Kabin
  const roofPanel = new THREE.Mesh(
    new THREE.BoxGeometry(roofHalfW * 2.04, 0.055, roofLen),
    bodyPaintMat
  );
  roofPanel.position.set(0, prop.roofY - 0.02, roofCenterZ);
  roofPanel.castShadow = !options?.isSoftwareGl;
  root.add(roofPanel);

  // Pilar A, Pilar B, & Pilar C (kiri dan kanan)
  const midPillarZ = (prop.cowlX + prop.deckX) * 0.48;
  for (const side of [-1, 1]) {
    // Pilar A (depan)
    const aPillar = createPillarBetween(
      side * lowerCabinHalfW,
      prop.beltY - 0.02,
      prop.cowlX,
      side * roofHalfW,
      prop.roofY - 0.02,
      prop.roofFrontX,
      0.065,
      0.075,
      bodyPaintMat
    );
    root.add(aPillar);

    // Pilar B (tengah tipis berwarna hitam gloss)
    if (spec.classType !== 'supercar' && spec.classType !== 'racecar') {
      const bPillar = createPillarBetween(
        side * (lowerCabinHalfW - 0.01),
        prop.beltY - 0.01,
        midPillarZ,
        side * roofHalfW,
        prop.roofY - 0.02,
        midPillarZ,
        0.045,
        0.07,
        trimDarkMat
      );
      root.add(bPillar);
    }

    // Pilar C (belakang)
    const cPillar = createPillarBetween(
      side * lowerCabinHalfW,
      prop.deckY - 0.02,
      prop.deckX,
      side * roofHalfW,
      prop.roofY - 0.02,
      prop.roofRearX,
      0.08,
      0.11,
      bodyPaintMat
    );
    root.add(cPillar);
  }

  // Kaca Depan (Windshield) tepat di antara kedua Pilar A
  const wsSpanZ = prop.cowlX - prop.roofFrontX;
  const wsSpanY = prop.roofY - prop.beltY;
  const wsLen = Math.hypot(wsSpanZ, wsSpanY);
  const wsAngle = Math.atan2(wsSpanY, wsSpanZ);
  const windshieldMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(roofHalfW * 1.94, wsLen),
    glassMat
  );
  windshieldMesh.position.set(0, (prop.beltY + prop.roofY) * 0.5 - 0.01, (prop.cowlX + prop.roofFrontX) * 0.5);
  windshieldMesh.rotation.x = -(Math.PI * 0.5 - wsAngle);
  windshieldMesh.renderOrder = 4;
  root.add(windshieldMesh);

  // Kaca Belakang tepat di antara kedua Pilar C
  const rgSpanZ = prop.roofRearX - prop.deckX;
  const rgSpanY = prop.roofY - prop.deckY;
  const rgLen = Math.hypot(rgSpanZ, rgSpanY);
  const rgAngle = Math.atan2(rgSpanY, rgSpanZ);
  const rearGlassMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(roofHalfW * 1.9, rgLen),
    glassMat
  );
  rearGlassMesh.position.set(0, (prop.deckY + prop.roofY) * 0.5 - 0.01, (prop.roofRearX + prop.deckX) * 0.5);
  rearGlassMesh.rotation.x = Math.PI * 0.5 - rgAngle;
  rearGlassMesh.renderOrder = 4;
  root.add(rearGlassMesh);

  // Kaca Samping Kiri & Kanan (miring mengikuti lekukan bodi-ke-atap sehingga tidak menonjol keluar pintu)
  const sideGlassHeight = Math.hypot(prop.roofY - prop.beltY, lowerCabinHalfW - roofHalfW);
  const sideGlassLen = Math.max(0.6, (prop.cowlX + prop.roofFrontX) * 0.5 - (prop.roofRearX + prop.deckX) * 0.5);
  const sideGlassCenterZ = ((prop.cowlX + prop.roofFrontX) * 0.5 + (prop.roofRearX + prop.deckX) * 0.5) * 0.5;
  const sideGlassTilt = Math.atan2(lowerCabinHalfW - roofHalfW, prop.roofY - prop.beltY);
  for (const side of [-1, 1]) {
    const sg = new THREE.Mesh(
      new THREE.PlaneGeometry(sideGlassLen * 0.9, sideGlassHeight * 0.92),
      glassMat
    );
    sg.position.set(
      side * ((lowerCabinHalfW + roofHalfW) * 0.5),
      (prop.beltY + prop.roofY) * 0.5 - 0.01,
      sideGlassCenterZ
    );
    sg.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    sg.rotation.order = 'YXZ';
    sg.rotation.x = -sideGlassTilt;
    sg.renderOrder = 3;
    root.add(sg);
  }

  // Kaca Spion Kiri & Kanan
  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.075, 0.11),
      bodyPaintMat
    );
    mirror.position.set(side * (spec.width * 0.51), prop.beltY + 0.04, prop.cowlX - 0.12);
    root.add(mirror);
  }

  // 6. Interior Realistis Terlihat Melalui Kaca: Dasbor, Setir, 2 Jok, Konsol, Pengemudi
  const interiorGroup = new THREE.Group();
  const seatY = spec.rideHeight + spec.wheelRadius * 0.42 + 0.14;
  const dashMesh = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.72, 0.16, 0.34),
    trimDarkMat
  );
  dashMesh.position.set(0, prop.beltY - 0.05, prop.cowlX - 0.14);
  interiorGroup.add(dashMesh);

  const steeringWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.02, 8, 20),
    trimDarkMat
  );
  steeringWheel.position.set(-spec.width * 0.18, prop.beltY + 0.02, prop.cowlX - 0.32);
  steeringWheel.rotation.x = 0.42;
  interiorGroup.add(steeringWheel);

  for (const side of [-1, 1]) {
    const seatBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.1, 0.4),
      trimDarkMat
    );
    seatBase.position.set(side * spec.width * 0.18, seatY, roofCenterZ - 0.06);
    interiorGroup.add(seatBase);

    const seatBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, Math.min(0.46, prop.roofY - seatY - 0.14), 0.1),
      trimDarkMat
    );
    seatBack.position.set(side * spec.width * 0.18, seatY + 0.2, roofCenterZ - 0.22);
    seatBack.rotation.x = -0.18;
    interiorGroup.add(seatBack);
  }

  // Siluet pengemudi di kursi pengemudi (sisi kiri)
  const driverMat = new THREE.MeshStandardMaterial({ color: 0x0f131a, roughness: 0.8 });
  const driverTorso = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.16), driverMat);
  driverTorso.position.set(-spec.width * 0.18, seatY + 0.22, roofCenterZ - 0.12);
  driverTorso.rotation.x = 0.12;
  interiorGroup.add(driverTorso);

  const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), driverMat);
  driverHead.position.set(-spec.width * 0.18, Math.min(prop.roofY - 0.14, seatY + 0.44), roofCenterZ - 0.1);
  interiorGroup.add(driverHead);

  root.add(interiorGroup);

  // 7. Lampu Depan (DRL + Lensa Proyektor) & Lampu Belakang LED
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.2,
    roughness: 0.1,
    metalness: 0.2,
  });
  const headlightLenses: THREE.Mesh[] = [];
  const headlightSpots: THREE.SpotLight[] = [];

  for (const side of [-1, 1]) {
    const hlHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.105, 0.06),
      trimDarkMat
    );
    hlHousing.position.set(side * spec.width * 0.32, bumperY + 0.17, frontZ + 0.02);
    root.add(hlHousing);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.05), headlightMat.clone());
    hl.position.set(side * spec.width * 0.32, bumperY + 0.17, frontZ + 0.04);
    root.add(hl);
    headlightLenses.push(hl);

    // Hanya mobil pemain yang memasang SpotLight nyata untuk menjaga budget shader WebGL
    if (!options?.isAI) {
      const spot = new THREE.SpotLight(0xfff5e4, 0, 58, Math.PI / 5, 0.55, 1.5);
      spot.position.set(side * spec.width * 0.34, bumperY + 0.2, frontZ + 0.12);
      spot.target.position.set(side * spec.width * 0.25, 0.1, frontZ + 22);
      root.add(spot);
      root.add(spot.target);
      headlightSpots.push(spot);
    }
  }

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  for (const side of [-1, 1]) {
    const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.05), trimDarkMat);
    tlHousing.position.set(side * spec.width * 0.32, prop.beltY - 0.11, rearZ);
    root.add(tlHousing);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.065, 0.05), brakeLightMat);
    tl.position.set(side * spec.width * 0.32, prop.beltY - 0.11, rearZ - 0.015);
    root.add(tl);
  }
  // Bilah lampu rem tengah LED
  const centerTail = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.54, 0.03, 0.04),
    brakeLightMat
  );
  centerTail.position.set(0, prop.beltY - 0.11, rearZ - 0.015);
  root.add(centerTail);

  // 8. 4 Roda Detail: Ban, Tekstur Tapak, Cakram Rem, Kaliper, dan Slot Velg
  const tireTex = getTireTextures();
  const tireMat = new THREE.MeshStandardMaterial({
    map: tireTex.map,
    bumpMap: tireTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.85,
    metalness: 0.05,
  });
  const sidewallMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.78,
    metalness: 0.06,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.32,
    metalness: 0.88,
  });

  const wheelPivots: THREE.Group[] = [];
  const wheelSpinGroups: THREE.Group[] = [];
  const rimSlots: THREE.Group[] = [];

  const halfTrack = spec.trackWidth * 0.5;
  const frontAxleZ = spec.wheelbase * 0.5;
  const rearAxleZ = -spec.wheelbase * 0.5;
  const wheelCoords: Array<[number, number]> = [
    [-halfTrack, frontAxleZ], // FL
    [halfTrack, frontAxleZ], // FR
    [-halfTrack, rearAxleZ], // RL
    [halfTrack, rearAxleZ], // RR
  ];

  wheelCoords.forEach(([wx, wz], idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, spec.wheelRadius, wz);
    root.add(pivot);
    wheelPivots.push(pivot);

    // Kaliper rem tidak ikut berputar dengan ban, hanya ikut berbelok di pivot
    const caliperMesh = new THREE.Mesh(
      new THREE.BoxGeometry(spec.wheelWidth * 0.32, spec.wheelRadius * 0.34, spec.wheelRadius * 0.26),
      caliperMat
    );
    caliperMesh.position.set(idx % 2 === 0 ? -spec.wheelWidth * 0.14 : spec.wheelWidth * 0.14, 0, -spec.wheelRadius * 0.32);
    pivot.add(caliperMesh);

    const spinGroup = new THREE.Group();
    pivot.add(spinGroup);
    wheelSpinGroups.push(spinGroup);

    // Ban luar (tapak) + dinding ban (sidewall)
    const tireGeo = new THREE.CylinderGeometry(
      spec.wheelRadius,
      spec.wheelRadius,
      spec.wheelWidth,
      28,
      1,
      true
    );
    tireGeo.rotateZ(Math.PI / 2);
    const tireMesh = new THREE.Mesh(tireGeo, tireMat);
    tireMesh.castShadow = !options?.isSoftwareGl;
    spinGroup.add(tireMesh);

    const capGeo = new THREE.RingGeometry(spec.wheelRadius * 0.62, spec.wheelRadius, 28);
    for (const side of [-1, 1]) {
      const cap = new THREE.Mesh(capGeo, sidewallMat);
      cap.position.x = side * spec.wheelWidth * 0.5;
      cap.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      spinGroup.add(cap);
    }

    // Cakram rem berventilasi
    const rotorGeo = new THREE.CylinderGeometry(
      spec.wheelRadius * 0.55,
      spec.wheelRadius * 0.55,
      0.03,
      24
    );
    rotorGeo.rotateZ(Math.PI / 2);
    const rotorMesh = new THREE.Mesh(rotorGeo, rotorMat);
    spinGroup.add(rotorMesh);

    // Slot untuk desain velg dari CarCustomization.ts
    const rimSlot = new THREE.Group();
    spinGroup.add(rimSlot);
    rimSlots.push(rimSlot);
  });

  // 9. Bayangan kontak lembut di lantai (Contact Grounding)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.width * 1.42, spec.length * 1.24),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  const rig: CarRigReferences = {
    root,
    bodyPaintMat,
    glassMat,
    caliperMat,
    rimMat,
    wheelPivots,
    wheelSpinGroups,
    rimSlots,
    brakeLightMat,
    headlightSpots,
    headlightLenses,
    windshieldMesh,
    frontBumperMesh,
    smokeEmitterPos: new THREE.Vector3(0, bumperY + 0.35, frontZ - 0.3),
    baseWheelRadius: spec.wheelRadius,
    baseWheelWidth: spec.wheelWidth,
  };

  applyCarCustomization(rig, custom);
  return rig;
}

// Memperbarui kerusakan visual mobil secara nyata berdasarkan persentase kesehatan (0..100)
export function applyVisualDamage(rig: CarRigReferences, healthPct: number): void {
  const dmg = 1 - THREE.MathUtils.clamp(healthPct / 100, 0, 1);

  // Bumper depan penyok dan sedikit miring saat mengalami benturan
  rig.frontBumperMesh.scale.z = 1 - dmg * 0.35;
  rig.frontBumperMesh.rotation.z = dmg * 0.09;
  rig.frontBumperMesh.position.y = rig.baseWheelRadius * 0.56 - dmg * 0.04;

  // Kaca depan retak ketika kondisi di bawah 65%
  if (healthPct < 65) {
    if (!rig.glassMat.map) {
      rig.glassMat.map = getCrackedGlassTexture();
      rig.glassMat.needsUpdate = true;
    }
  } else if (rig.glassMat.map) {
    rig.glassMat.map = null;
    rig.glassMat.needsUpdate = true;
  }

  // Salah satu lampu depan pecah/redup ketika kondisi di bawah 45%
  if (rig.headlightLenses.length >= 2) {
    const rightMat = rig.headlightLenses[1].material as THREE.MeshStandardMaterial;
    if (healthPct < 45) {
      rightMat.emissiveIntensity = 0.12;
      rightMat.color.setHex(0x334155);
    } else {
      rightMat.emissiveIntensity = 2.2;
      rightMat.color.setHex(0xf8fafc);
    }
  }
}
