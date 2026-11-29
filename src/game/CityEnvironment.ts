// CityEnvironment.ts — Pembangun Kota Metropolitan, 5 Lintasan Balapan, Trotoar, Pohon, Lalu Lintas & Pejalan Kaki

import * as THREE from 'three';
import type { TrackDefinition, TrackId } from './types';

// Definisi 5 lintasan balapan dengan kurva tertutup yang realistis dan panjang bervariasi
export const TRACKS: TrackDefinition[] = [
  {
    id: 'city_day',
    name: 'Pusat Kota — Siang Cerah',
    subtitle: 'Distrik Finansial · 3 Putaran · Lalu Lintas Ramai',
    weather: 'clear_day',
    laps: 3,
    lengthMeters: 1680,
    roadWidth: 16,
    wetnessBase: 0.02,
    rainIntensity: 0,
    fogDensity: 0.0016,
    description:
      'Bulevar metropolitan lebar dikelilingi gedung pencakar langit kaca, rambu jalan tajam, dan lalu lintas kota aktif.',
    streetNames: [
      'Jl. Jend. Sudirman Utama',
      'Bundaran Finansial Pusat',
      'Jl. Merdeka Barat',
      'Koridor Menara Kembar',
    ],
    waypoints: [
      [0, 0],
      [0, 175],
      [60, 290],
      [185, 320],
      [310, 260],
      [350, 130],
      [295, -20],
      [315, -170],
      [215, -270],
      [75, -245],
      [-15, -155],
    ],
  },
  {
    id: 'coastal_sunset',
    name: 'Jalan Pantai — Sore Senja',
    subtitle: 'Pesisi Samudra · 3 Putaran · Pantulan Ombak Water.js',
    weather: 'golden_sunset',
    laps: 3,
    lengthMeters: 1740,
    roadWidth: 15.5,
    wetnessBase: 0.14,
    rainIntensity: 0,
    fogDensity: 0.0021,
    description:
      'Lintasan pesisir di tepi samudra saat matahari terbenam keemasan, ditemani ombak laut Water.js dan cahaya jingga hangat.',
    streetNames: [
      'Jl. Raya Pesisir Timur',
      'Promenade Teluk Senja',
      'Jembatan Muara Indah',
      'Tikungan Mercusuar',
    ],
    waypoints: [
      [0, 0],
      [0, 190],
      [75, 315],
      [210, 340],
      [330, 250],
      [345, 70],
      [310, -110],
      [245, -255],
      [110, -295],
      [-20, -200],
      [-18, -95],
    ],
  },
  {
    id: 'mountain_day',
    name: 'Jalan Pegunungan — Siang Berawan',
    subtitle: 'Jalur Puncak · 3 Putaran · Tikungan Tajam',
    weather: 'cloudy_mountain',
    laps: 3,
    lengthMeters: 1860,
    roadWidth: 13.5,
    wetnessBase: 0.08,
    rainIntensity: 0,
    fogDensity: 0.0036,
    description:
      'Jalur pegunungan berliku dengan tebing batu alam, hutan pinus rapat, dan kabut tipis di ketinggian.',
    streetNames: [
      'Tanjakan Lembah Hijau',
      'Tikungan Tapal Kuda Utara',
      'Punggung Bukit Berkabus',
      'Turunan Pinus Selatan',
    ],
    waypoints: [
      [0, 0],
      [0, 155],
      [-75, 260],
      [20, 355],
      [165, 325],
      [240, 200],
      [345, 145],
      [360, -25],
      [250, -135],
      [285, -265],
      [135, -310],
      [25, -210],
      [-25, -110],
    ],
  },
  {
    id: 'city_night',
    name: 'Kota Malam — Lampu Kota Menyala',
    subtitle: 'Metropolis Malam · 3 Putaran · Aspal Lembap',
    weather: 'clear_night',
    laps: 3,
    lengthMeters: 1680,
    roadWidth: 16,
    wetnessBase: 0.5,
    rainIntensity: 0,
    fogDensity: 0.003,
    description:
      'Kota hidup di malam hari dengan ribuan jendela bercahaya, lampu jalan hangat, dan pantulan memukau di aspal lembap.',
    streetNames: [
      'Distrik Hiburan Malam',
      'Simpang Cahaya Utara',
      'Jalan Protokol Kuningan',
      'Terowongan Cahaya Selatan',
    ],
    waypoints: [
      [0, 0],
      [0, 175],
      [60, 290],
      [185, 320],
      [310, 260],
      [350, 130],
      [295, -20],
      [315, -170],
      [215, -270],
      [75, -245],
      [-15, -155],
    ],
  },
  {
    id: 'city_rain',
    name: 'Jalan Kota — Hujan Deras',
    subtitle: 'Badai Kota · 3 Putaran · Efek Water.js Maksimal',
    weather: 'heavy_rain',
    laps: 3,
    lengthMeters: 1710,
    roadWidth: 16,
    wetnessBase: 0.96,
    rainIntensity: 1.0,
    fogDensity: 0.0048,
    description:
      'Hujan deras mengguyur aspal kota, menciptakan genangan air Water.js yang memantulkan lampu sorot kendaraan dan gedung.',
    streetNames: [
      'Bulevar Pelangi Basah',
      'Simpang Badai Pusat',
      'Jalan Layang Barat',
      'Avenue Refleksi Selatan',
    ],
    waypoints: [
      [0, 0],
      [0, 180],
      [80, 295],
      [210, 315],
      [335, 220],
      [330, 50],
      [265, -90],
      [290, -230],
      [160, -285],
      [30, -225],
      [-20, -110],
    ],
  },
];

export interface TrafficCar {
  mesh: THREE.Group;
  brakeMat: THREE.MeshStandardMaterial;
  t: number; // 0..1 pada kurva lintasan
  laneOffset: number; // offset lateral dari tengah jalan
  baseSpeed: number;
  currentSpeed: number;
  direction: 1 | -1;
}

interface PedestrianAgent {
  mesh: THREE.Group;
  t: number;
  side: 1 | -1;
  speed: number;
  phase: number;
}

const _up = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();

export class CityEnvironment {
  private scene: THREE.Scene;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  public root = new THREE.Group();
  public curve!: THREE.CatmullRomCurve3;
  public currentTrack: TrackDefinition = TRACKS[1];

  private roadMaterial!: THREE.MeshPhysicalMaterial;
  private lastRoadWetness = -1;
  private asphaltTex!: THREE.CanvasTexture;
  private asphaltBumpTex!: THREE.CanvasTexture;
  private windowLitTex!: THREE.CanvasTexture;
  private windowNightTex!: THREE.CanvasTexture;

  private sharedLampBulbMat: THREE.MeshStandardMaterial | null = null;
  private sharedTrafficRedMat: THREE.MeshStandardMaterial | null = null;
  private sharedTrafficGreenMat: THREE.MeshStandardMaterial | null = null;
  private trafficTimer = 0;
  private isRedLight = false;

  public trafficCars: TrafficCar[] = [];
  private pedestrians: PedestrianAgent[] = [];
  private curveSamples: THREE.Vector3[] = [];
  private curveTangents: THREE.Vector3[] = [];
  private cachedMinimapPoints: Array<[number, number]> = [];

  constructor(scene: THREE.Scene, isSoftwareGl: boolean, maxAnisotropy: number) {
    this.scene = scene;
    this.isSoftwareGl = isSoftwareGl;
    this.maxAnisotropy = maxAnisotropy;
    this.scene.add(this.root);
    this.createProceduralTextures();
  }

  // Menghasilkan tekstur aspal kasar, retakan halus, bekas ban, dan jendela gedung secara prosedural
  private createProceduralTextures(): void {
    // 1. Tekstur Aspal Realistis
    const aCanvas = document.createElement('canvas');
    aCanvas.width = 512;
    aCanvas.height = 512;
    const actx = aCanvas.getContext('2d')!;
    actx.fillStyle = '#252932';
    actx.fillRect(0, 0, 512, 512);

    // Butiran agregat aspal
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const shade = 26 + Math.floor(Math.random() * 26);
      actx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      actx.fillRect(x, y, 2, 2);
    }

    // Bekas ban memanjang halus di dua lajur
    actx.fillStyle = 'rgba(12, 14, 18, 0.25)';
    actx.fillRect(105, 0, 26, 512);
    actx.fillRect(185, 0, 26, 512);
    actx.fillRect(305, 0, 26, 512);
    actx.fillRect(385, 0, 26, 512);

    // Retakan tipis realistis
    actx.strokeStyle = 'rgba(10, 12, 16, 0.55)';
    actx.lineWidth = 1.2;
    for (let c = 0; c < 6; c++) {
      let cx = 60 + Math.random() * 390;
      let cy = Math.random() * 512;
      actx.beginPath();
      actx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (Math.random() - 0.5) * 28;
        cy += 18 + Math.random() * 20;
        actx.lineTo(cx, cy);
      }
      actx.stroke();
    }

    // Garis tepi jalan putih tidak terlalu mencolok
    actx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    actx.fillRect(18, 0, 10, 512);
    actx.fillRect(484, 0, 10, 512);

    // Garis putus-putus pembagi lajur
    actx.fillStyle = 'rgba(245, 196, 81, 0.78)';
    for (let y = 16; y < 512; y += 96) {
      actx.fillRect(252, y, 8, 52);
    }

    this.asphaltTex = new THREE.CanvasTexture(aCanvas);
    this.asphaltTex.colorSpace = THREE.SRGBColorSpace;
    this.asphaltTex.wrapS = THREE.RepeatWrapping;
    this.asphaltTex.wrapT = THREE.RepeatWrapping;
    this.asphaltTex.anisotropy = this.maxAnisotropy;

    this.asphaltBumpTex = new THREE.CanvasTexture(aCanvas);
    this.asphaltBumpTex.wrapS = THREE.RepeatWrapping;
    this.asphaltBumpTex.wrapT = THREE.RepeatWrapping;

    // 2. Tekstur Jendela Gedung Siang & Malam (sebagian menyala, sebagian mati)
    const createFacade = (night: boolean) => {
      const fCanvas = document.createElement('canvas');
      fCanvas.width = 256;
      fCanvas.height = 512;
      const fctx = fCanvas.getContext('2d')!;
      fctx.fillStyle = night ? '#0e1420' : '#1e293b';
      fctx.fillRect(0, 0, 256, 512);

      const cols = 8;
      const rows = 20;
      const cw = 256 / cols;
      const ch = 512 / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const litRoll = Math.random();
          if (night) {
            if (litRoll > 0.42) {
              fctx.fillStyle = litRoll > 0.78 ? '#fde68a' : litRoll > 0.6 ? '#bae6fd' : '#f59e0b';
            } else {
              fctx.fillStyle = '#090d16';
            }
          } else {
            fctx.fillStyle = litRoll > 0.72 ? '#93c5fd' : litRoll > 0.35 ? '#334155' : '#1e293b';
          }
          fctx.fillRect(c * cw + 4, r * ch + 4, cw - 8, ch - 8);
        }
      }
      const tex = new THREE.CanvasTexture(fCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = this.maxAnisotropy;
      return tex;
    };

    this.windowLitTex = createFacade(false);
    this.windowNightTex = createFacade(true);
  }

  public clearEnvironment(): void {
    while (this.root.children.length > 0) {
      const child = this.root.children.pop()!;
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });
    }
    this.sharedLampBulbMat = null;
    this.sharedTrafficRedMat = null;
    this.sharedTrafficGreenMat = null;
    this.lastRoadWetness = -1;
    this.trafficCars = [];
    this.pedestrians = [];
  }

  // Bangun seluruh kota, lintasan, gedung, trotoar, pohon, rambu, lampu, lalu lintas, & pejalan kaki
  public buildTrack(track: TrackDefinition, lobbyShowcaseOnly = false): void {
    this.clearEnvironment();
    this.currentTrack = track;

    const pts = track.waypoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
    this.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);

    // Cache 240 titik sampel kurva untuk minimap, AI, dan deteksi posisi lintasan cepat
    const sampleCount = 240;
    this.curveSamples = [];
    this.curveTangents = [];
    for (let i = 0; i < sampleCount; i++) {
      const t = i / sampleCount;
      this.curveSamples.push(this.curve.getPointAt(t));
      this.curveTangents.push(this.curve.getTangentAt(t).normalize());
    }
    this.cachedMinimapPoints = this.curveSamples
      .filter((_, i) => i % 3 === 0)
      .map((p) => [p.x, p.z]);

    // 1. Lantai Dasar Luas (Extended Terrain — tidak mengapung di ruang kosong)
    const groundColor =
      track.id === 'mountain_day'
        ? 0x2a3b2c
        : track.id === 'coastal_sunset'
          ? 0x3b352c
          : 0x181d26;
    const groundGeo = new THREE.PlaneGeometry(3200, 3200);
    const groundMat = new THREE.MeshStandardMaterial({
      color: groundColor,
      roughness: 0.94,
      metalness: 0.04,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    this.root.add(ground);

    // 2. Pita Jalan Aspal + Trotoar Kiri & Kanan dari Kurva Lintasan
    this.buildRoadAndSidewalks(track);

    // 3. Garis Start / Finish Realistis dengan Gantry Balap
    this.buildStartGantry(track.roadWidth);

    // 4. Gedung Kota / Tebing Pegunungan / Properti Pantai + Trotoar Detail
    this.buildBuildingsAndScenery(track, lobbyShowcaseOnly);

    // 5. Pohon & Bebatuan dengan InstancedMesh (performa tinggi)
    this.buildFoliageAndRocks(track);

    // 6. Lalu Lintas AI & Pejalan Kaki
    if (!lobbyShowcaseOnly) {
      this.buildTrafficAndPedestrians(track);
    }
  }

  private buildRoadAndSidewalks(track: TrackDefinition): void {
    const segments = 320;
    const halfW = track.roadWidth * 0.5;
    const curbW = 2.8;

    const roadPositions: number[] = [];
    const roadUvs: number[] = [];
    const roadIndices: number[] = [];

    const curbPositions: number[] = [];
    const curbIndices: number[] = [];

    const up = new THREE.Vector3(0, 1, 0);
    let accumDist = 0;
    let prevPt = this.curve.getPointAt(0);

    for (let i = 0; i <= segments; i++) {
      const t = (i % segments) / segments;
      const pt = this.curve.getPointAt(t);
      if (i > 0) accumDist += pt.distanceTo(prevPt);
      prevPt = pt;

      const tan = this.curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();

      // Dua titik kiri & kanan jalan
      const pL = pt.clone().addScaledVector(right, -halfW);
      const pR = pt.clone().addScaledVector(right, halfW);
      roadPositions.push(pL.x, 0.01, pL.z, pR.x, 0.01, pR.z);
      roadUvs.push(0, accumDist / 18, 1, accumDist / 18);

      // Trotoar kiri & kanan (lebih tinggi 0.14m dari aspal)
      const cLOut = pt.clone().addScaledVector(right, -(halfW + curbW));
      const cLIn = pt.clone().addScaledVector(right, -halfW);
      const cRIn = pt.clone().addScaledVector(right, halfW);
      const cROut = pt.clone().addScaledVector(right, halfW + curbW);
      curbPositions.push(
        cLOut.x, 0.14, cLOut.z,
        cLIn.x, 0.14, cLIn.z,
        cRIn.x, 0.14, cRIn.z,
        cROut.x, 0.14, cROut.z
      );

      if (i < segments) {
        const base = i * 2;
        roadIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);

        const cBase = i * 4;
        // Trotoar kiri
        curbIndices.push(cBase, cBase + 1, cBase + 4, cBase + 1, cBase + 5, cBase + 4);
        // Trotoar kanan
        curbIndices.push(cBase + 2, cBase + 3, cBase + 6, cBase + 3, cBase + 7, cBase + 6);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
    roadGeo.setIndex(roadIndices);
    roadGeo.computeVertexNormals();

    this.roadMaterial = new THREE.MeshPhysicalMaterial({
      map: this.asphaltTex,
      bumpMap: this.asphaltBumpTex,
      bumpScale: 0.03,
      roughness: 0.85,
      metalness: 0.05,
      clearcoat: 0.0,
      clearcoatRoughness: 0.25,
    });
    const roadMesh = new THREE.Mesh(roadGeo, this.roadMaterial);
    roadMesh.receiveShadow = true;
    this.root.add(roadMesh);

    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPositions, 3));
    curbGeo.setIndex(curbIndices);
    curbGeo.computeVertexNormals();

    const curbMat = new THREE.MeshStandardMaterial({
      color: track.id === 'mountain_day' ? 0x4b5563 : 0x3f4754,
      roughness: 0.88,
      metalness: 0.05,
    });
    const curbMesh = new THREE.Mesh(curbGeo, curbMat);
    curbMesh.receiveShadow = true;
    this.root.add(curbMesh);
  }

  private buildStartGantry(roadWidth: number): void {
    const startPt = this.curve.getPointAt(0);
    const tan = this.curve.getTangentAt(0).normalize();
    const angle = Math.atan2(tan.x, tan.z);

    const gantry = new THREE.Group();
    gantry.position.copy(startPt);
    gantry.rotation.y = angle;

    // Garis catur start-finish di aspal
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 256;
    cCanvas.height = 64;
    const cctx = cCanvas.getContext('2d')!;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 16; x++) {
        cctx.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#0f172a';
        cctx.fillRect(x * 16, y * 16, 16, 16);
      }
    }
    const checkerTex = new THREE.CanvasTexture(cCanvas);
    checkerTex.colorSpace = THREE.SRGBColorSpace;
    const startLine = new THREE.Mesh(
      new THREE.PlaneGeometry(roadWidth * 0.96, 3.2),
      new THREE.MeshStandardMaterial({
        map: checkerTex,
        roughness: 0.7,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    startLine.rotation.x = -Math.PI / 2;
    startLine.position.y = 0.025;
    gantry.add(startLine);

    // Tiang gantry & palang lampu start
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.45), steelMat);
      pillar.position.set(side * (roadWidth * 0.5 + 1.2), 3.6, 0);
      pillar.castShadow = !this.isSoftwareGl;
      gantry.add(pillar);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.0, 0.85, 0.7), steelMat);
    crossBeam.position.set(0, 7.0, 0);
    gantry.add(crossBeam);

    this.root.add(gantry);
  }

  private buildBuildingsAndScenery(track: TrackDefinition, lobbyOnly: boolean): void {
    const isNight = track.weather === 'clear_night' || track.weather === 'heavy_rain';
    const isSunset = track.weather === 'golden_sunset';
    const isMountain = track.id === 'mountain_day';
    const isCoastal = track.id === 'coastal_sunset';

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.8 });
    const signMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 });

    const facadeTex = isNight || isSunset ? this.windowNightTex : this.windowLitTex;
    const buildingMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      color: isNight ? 0xdbeafe : 0xe2e8f0,
      emissive: isNight
        ? new THREE.Color(0xfde68a)
        : isSunset
          ? new THREE.Color(0xf59e0b)
          : new THREE.Color(0x000000),
      emissiveMap: isNight || isSunset ? facadeTex : null,
      emissiveIntensity: isNight ? 0.88 : isSunset ? 0.35 : 0,
      roughness: 0.35,
      metalness: 0.45,
    });

    this.sharedLampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xfdba74,
      emissiveIntensity: isNight || isSunset ? 2.6 : 0.15,
    });
    this.sharedTrafficRedMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xef4444,
      emissiveIntensity: 0.2,
    });
    this.sharedTrafficGreenMat = new THREE.MeshStandardMaterial({
      color: 0x14532d,
      emissive: 0x22c55e,
      emissiveIntensity: 2.2,
    });

    const buildingCount = isMountain ? 22 : lobbyOnly ? 55 : 92;
    const buildingStep = 1 / buildingCount;

    const maxBuildingInstances = buildingCount * 4;
    const buildingUnitGeo = new THREE.BoxGeometry(1, 1, 1);
    const buildingsInstanced = new THREE.InstancedMesh(buildingUnitGeo, buildingMat, maxBuildingInstances);
    buildingsInstanced.receiveShadow = true;
    let bIdx = 0;

    const lampCount = Math.ceil(buildingCount / 2) * 2;
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 6.2, 7);
    const armGeo = new THREE.BoxGeometry(1.4, 0.08, 0.08);
    const headGeo = new THREE.BoxGeometry(0.45, 0.12, 0.22);
    const lampPoles = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
    const lampArms = new THREE.InstancedMesh(armGeo, poleMat, lampCount);
    const lampHeads = new THREE.InstancedMesh(headGeo, this.sharedLampBulbMat, lampCount);
    let lIdx = 0;

    const dummy = new THREE.Object3D();
    const bTint = new THREE.Color();

    for (let i = 0; i < buildingCount; i++) {
      const t = (i * buildingStep) % 1;
      const pt = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      _right.crossVectors(tan, _up).normalize();
      const heading = Math.atan2(tan.x, tan.z);

      // Tempatkan bangunan di luar trotoar kiri & kanan (kecuali sisi laut di Jalan Pantai)
      for (const side of [-1, 1]) {
        if (isCoastal && side === 1 && pt.x > 120) continue;
        if (isMountain && i % 3 !== 0) continue;

        const distFromRoad = track.roadWidth * 0.5 + 11 + ((i * 17 + (side > 0 ? 7 : 3)) % 14);
        const bx = pt.x + _right.x * side * distFromRoad;
        const bz = pt.z + _right.z * side * distFromRoad;

        if (this.minDistanceToTrack(bx, bz) < track.roadWidth * 0.68 + 6) continue;

        const bWidth = 10 + ((i * 13) % 14);
        const bDepth = 10 + ((i * 19) % 14);
        const bHeight = isMountain
          ? 7 + ((i * 7) % 10)
          : 22 + ((i * 23 + (side > 0 ? 11 : 0)) % 68);

        if (bIdx < maxBuildingInstances) {
          dummy.position.set(bx, bHeight * 0.5, bz);
          dummy.rotation.set(0, heading, 0);
          dummy.scale.set(bWidth, bHeight, bDepth);
          dummy.updateMatrix();
          buildingsInstanced.setMatrixAt(bIdx, dummy.matrix);
          bTint.setHSL(0.58 + (i % 5) * 0.015, 0.14, isNight ? 0.85 : 0.92 + (i % 4) * 0.02);
          buildingsInstanced.setColorAt(bIdx, bTint);
          bIdx++;
        }

        if (!isMountain && bHeight > 38 && bIdx < maxBuildingInstances) {
          const topH = 6 + (i % 6);
          dummy.position.set(bx, bHeight + topH * 0.5, bz);
          dummy.rotation.set(0, heading, 0);
          dummy.scale.set(bWidth * 0.65, topH, bDepth * 0.65);
          dummy.updateMatrix();
          buildingsInstanced.setMatrixAt(bIdx, dummy.matrix);
          buildingsInstanced.setColorAt(bIdx, bTint);
          bIdx++;
        }
      }

      // Tiang Lampu Jalan (InstancedMesh), Bangku Trotoar, Rambu & Lampu Lalu Lintas
      if (i % 2 === 0) {
        const cosH = Math.cos(heading);
        const sinH = Math.sin(heading);

        for (const side of [-1, 1]) {
          const lx = pt.x + _right.x * side * (track.roadWidth * 0.5 + 1.15);
          const lz = pt.z + _right.z * side * (track.roadWidth * 0.5 + 1.15);

          if (lIdx < lampCount) {
            dummy.position.set(lx, 0.14 + 3.1, lz);
            dummy.rotation.set(0, heading, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            lampPoles.setMatrixAt(lIdx, dummy.matrix);

            const armLocalX = side > 0 ? -0.65 : 0.65;
            dummy.position.set(lx + armLocalX * cosH, 0.14 + 6.1, lz - armLocalX * sinH);
            dummy.updateMatrix();
            lampArms.setMatrixAt(lIdx, dummy.matrix);

            const headLocalX = side > 0 ? -1.25 : 1.25;
            dummy.position.set(lx + headLocalX * cosH, 0.14 + 6.02, lz - headLocalX * sinH);
            dummy.updateMatrix();
            lampHeads.setMatrixAt(lIdx, dummy.matrix);

            lIdx++;
          }

          if (i % 8 === 0 && side === -1) {
            const propGroup = new THREE.Group();
            propGroup.position.set(lx, 0.14, lz);
            propGroup.rotation.y = heading;

            const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 1.6), benchMat);
            bench.position.set(-0.85, 0.25, 1.2);
            propGroup.add(bench);

            const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.72, 8), poleMat);
            bin.position.set(-0.75, 0.36, -1.0);
            propGroup.add(bin);
            this.root.add(propGroup);
          }

          if (!isMountain && i % 22 === 6 && side === 1) {
            const tlGroup = new THREE.Group();
            tlGroup.position.set(lx, 0.14, lz);
            tlGroup.rotation.y = heading;

            const tlBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.32), poleMat);
            tlBox.position.set(-1.1, 5.2, 0);
            tlGroup.add(tlBox);

            const redBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), this.sharedTrafficRedMat);
            redBulb.position.set(-1.1, 5.46, -0.15);
            tlGroup.add(redBulb);

            const greenBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), this.sharedTrafficGreenMat);
            greenBulb.position.set(-1.1, 5.02, -0.15);
            tlGroup.add(greenBulb);
            this.root.add(tlGroup);
          } else if (i % 12 === 4 && side === -1) {
            const signGroup = new THREE.Group();
            signGroup.position.set(lx, 0.14, lz);
            signGroup.rotation.y = heading;

            const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), poleMat);
            rPost.position.set(-0.6, 1.25, 2.5);
            signGroup.add(rPost);
            const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.05), signMat);
            rPlate.position.set(-0.6, 2.35, 2.5);
            signGroup.add(rPlate);
            this.root.add(signGroup);
          }
        }
      }
    }

    buildingsInstanced.count = bIdx;
    buildingsInstanced.instanceMatrix.needsUpdate = true;
    if (buildingsInstanced.instanceColor) buildingsInstanced.instanceColor.needsUpdate = true;
    buildingsInstanced.computeBoundingSphere();
    this.root.add(buildingsInstanced);

    lampPoles.count = lIdx;
    lampArms.count = lIdx;
    lampHeads.count = lIdx;
    lampPoles.instanceMatrix.needsUpdate = true;
    lampArms.instanceMatrix.needsUpdate = true;
    lampHeads.instanceMatrix.needsUpdate = true;
    lampPoles.computeBoundingSphere();
    lampArms.computeBoundingSphere();
    lampHeads.computeBoundingSphere();
    this.root.add(lampPoles);
    this.root.add(lampArms);
    this.root.add(lampHeads);
  }

  // Pohon realistis (batang + tajuk) dan tebing batu menggunakan InstancedMesh
  private buildFoliageAndRocks(track: TrackDefinition): void {
    const isMountain = track.id === 'mountain_day';
    const treeCount = isMountain ? 150 : 75;

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 2.8, 7);
    trunkGeo.translate(0, 1.4, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.92 });

    const crownGeo = isMountain
      ? new THREE.ConeGeometry(1.7, 5.2, 8)
      : new THREE.DodecahedronGeometry(1.75, 1);
    crownGeo.translate(0, isMountain ? 4.4 : 3.8, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: isMountain ? 0x1e4620 : 0x2d5a27,
      roughness: 0.85,
    });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    crowns.castShadow = !this.isSoftwareGl;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    let placed = 0;

    for (let i = 0; i < treeCount * 2 && placed < treeCount; i++) {
      const t = (i / (treeCount * 2)) % 1;
      const pt = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      const side = i % 2 === 0 ? -1 : 1;
      const offset = track.roadWidth * 0.5 + 3.4 + ((i * 11) % (isMountain ? 18 : 6));
      const p = pt.clone().addScaledVector(right, side * offset);

      if (this.minDistanceToTrack(p.x, p.z) < track.roadWidth * 0.55 + 2.2) continue;

      const scale = 0.82 + ((i * 19) % 35) / 100;
      dummy.position.set(p.x, 0.1, p.z);
      dummy.rotation.y = (i * 1.7) % (Math.PI * 2);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();

      trunks.setMatrixAt(placed, dummy.matrix);
      crowns.setMatrixAt(placed, dummy.matrix);
      tint.setHSL(0.28 + ((i % 7) - 3) * 0.012, 0.42, 0.24 + (i % 5) * 0.025);
      crowns.setColorAt(placed, tint);
      placed++;
    }

    trunks.count = placed;
    crowns.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();

    this.root.add(trunks);
    this.root.add(crowns);

    // Tebing batu pegunungan
    if (isMountain) {
      const rockCount = 56;
      const rockGeo = new THREE.DodecahedronGeometry(6.5, 1);
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92, flatShading: true });
      const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
      let rPlaced = 0;
      for (let i = 0; i < rockCount * 2 && rPlaced < rockCount; i++) {
        const t = i / (rockCount * 2);
        const pt = this.curve.getPointAt(t);
        const tan = this.curve.getTangentAt(t).normalize();
        const right = new THREE.Vector3().crossVectors(tan, up).normalize();
        const side = i % 2 === 0 ? 1 : -1;
        const p = pt.clone().addScaledVector(right, side * (track.roadWidth * 0.5 + 24 + (i % 16)));
        if (this.minDistanceToTrack(p.x, p.z) < track.roadWidth * 0.8 + 12) continue;

        dummy.position.set(p.x, 3 + (i % 5) * 2, p.z);
        dummy.scale.set(1.2 + (i % 3) * 0.5, 1.5 + (i % 4) * 0.8, 1.1 + (i % 2) * 0.6);
        dummy.rotation.set(0, i * 0.9, 0);
        dummy.updateMatrix();
        rocks.setMatrixAt(rPlaced++, dummy.matrix);
      }
      rocks.count = rPlaced;
      rocks.instanceMatrix.needsUpdate = true;
      rocks.computeBoundingSphere();
      this.root.add(rocks);
    }
  }

  private buildTrafficAndPedestrians(track: TrackDefinition): void {
    // 10 Mobil Lalu Lintas Sipil dengan lampu rem menyala saat berhenti
    const trafficColors = [0xe2e8f0, 0x334155, 0x1e3a8a, 0x7f1d1d, 0x475569, 0xd97706];
    const trafficCount = track.id === 'city_day' || track.id === 'city_night' ? 10 : 6;

    for (let i = 0; i < trafficCount; i++) {
      const grp = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: trafficColors[i % trafficColors.length],
        metalness: 0.6,
        roughness: 0.28,
        clearcoat: 0.9,
      });
      const cabMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });
      const brakeMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0xef4444,
        emissiveIntensity: 0.4,
      });

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.55, 4.3), bodyMat);
      chassis.position.y = 0.52;
      grp.add(chassis);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.52, 2.2), cabMat);
      cabin.position.set(0, 1.0, -0.15);
      grp.add(cabin);

      const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
      for (const [wx, wz] of [[-0.88, 1.35], [0.88, 1.35], [-0.88, -1.35], [0.88, -1.35]]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.32, wz);
        grp.add(w);
      }

      // Lampu depan & lampu rem
      const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef3c7, emissiveIntensity: 1.5 });
      for (const sx of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.06), hlMat);
        hl.position.set(sx, 0.58, 2.15);
        grp.add(hl);

        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.06), brakeMat);
        bl.position.set(sx, 0.62, -2.15);
        grp.add(bl);
      }

      this.root.add(grp);
      this.trafficCars.push({
        mesh: grp,
        brakeMat,
        t: (i / trafficCount + 0.08) % 1,
        laneOffset: i % 2 === 0 ? -track.roadWidth * 0.26 : track.roadWidth * 0.26,
        baseSpeed: 12 + (i % 4) * 2.5,
        currentSpeed: 12,
        direction: i % 2 === 0 ? -1 : 1,
      });
    }

    // Pejalan kaki sederhana berjalan di trotoar
    const pedCount = track.id === 'mountain_day' ? 4 : 14;
    const pedGeo = new THREE.CapsuleGeometry(0.18, 0.85, 4, 8);
    const headGeo = new THREE.SphereGeometry(0.16, 10, 8);
    for (let i = 0; i < pedCount; i++) {
      const grp = new THREE.Group();
      const coatMat = new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? 0x334155 : i % 3 === 1 ? 0x475569 : 0x7c2d12,
        roughness: 0.85,
      });
      const body = new THREE.Mesh(pedGeo, coatMat);
      body.position.y = 0.72;
      grp.add(body);
      const head = new THREE.Mesh(headGeo, new THREE.MeshStandardMaterial({ color: 0xd6b49c, roughness: 0.7 }));
      head.position.y = 1.42;
      grp.add(head);
      this.root.add(grp);

      this.pedestrians.push({
        mesh: grp,
        t: (i / pedCount + 0.03) % 1,
        side: i % 2 === 0 ? 1 : -1,
        speed: 0.0011 + (i % 3) * 0.0002,
        phase: i * 1.4,
      });
    }
  }

  public update(dt: number, wetness: number, isNightOrRain: boolean): void {
    // 1. Perbarui material aspal hanya saat nilai kebasahan berubah nyata
    if (this.roadMaterial && Math.abs(wetness - this.lastRoadWetness) > 0.015) {
      this.lastRoadWetness = wetness;
      this.roadMaterial.roughness = THREE.MathUtils.lerp(0.86, 0.14, wetness);
      this.roadMaterial.metalness = THREE.MathUtils.lerp(0.04, 0.35, wetness);
      this.roadMaterial.clearcoat = THREE.MathUtils.lerp(0.0, 0.85, wetness);
      this.roadMaterial.clearcoatRoughness = THREE.MathUtils.lerp(0.45, 0.08, wetness);
    }

    // 2. Lampu jalan menyala bertahap saat senja/malam/hujan (1 material terpadu)
    if (this.sharedLampBulbMat) {
      const targetLampGlow = isNightOrRain ? 2.8 : 0.15;
      this.sharedLampBulbMat.emissiveIntensity = THREE.MathUtils.lerp(
        this.sharedLampBulbMat.emissiveIntensity,
        targetLampGlow,
        Math.min(1, dt * 1.8)
      );
    }

    // 3. Siklus lampu lalu lintas merah/hijau
    this.trafficTimer += dt;
    if (this.trafficTimer > 9) {
      this.trafficTimer = 0;
      this.isRedLight = !this.isRedLight;
      if (this.sharedTrafficRedMat) {
        this.sharedTrafficRedMat.emissiveIntensity = this.isRedLight ? 2.5 : 0.15;
      }
      if (this.sharedTrafficGreenMat) {
        this.sharedTrafficGreenMat.emissiveIntensity = this.isRedLight ? 0.15 : 2.3;
      }
    }

    // 4. Pergerakan lalu lintas AI: tanpa alokasi Vector3 baru per frame
    const approxLen = this.currentTrack.lengthMeters;
    for (const tc of this.trafficCars) {
      const nearIntersection = (tc.t * 4) % 1 > 0.72 && (tc.t * 4) % 1 < 0.82;
      const shouldBrake = this.isRedLight && nearIntersection;
      const targetSpd = shouldBrake ? 0 : tc.baseSpeed;
      tc.currentSpeed = THREE.MathUtils.lerp(tc.currentSpeed, targetSpd, Math.min(1, dt * 3.5));

      tc.brakeMat.emissiveIntensity = shouldBrake || tc.currentSpeed < tc.baseSpeed * 0.7 ? 2.6 : 0.45;

      tc.t = (tc.t + (tc.direction * tc.currentSpeed * dt) / approxLen + 1) % 1;
      const pt = this.curve.getPointAt(tc.t);
      const tan = this.curve.getTangentAt(tc.t).normalize();
      _right.crossVectors(tan, _up).normalize();
      tc.mesh.position.set(
        pt.x + _right.x * tc.laneOffset,
        0.02,
        pt.z + _right.z * tc.laneOffset
      );
      tc.mesh.rotation.y = Math.atan2(tan.x * tc.direction, tan.z * tc.direction);
    }

    // 5. Pejalan kaki di trotoar
    const pedOffset = this.currentTrack.roadWidth * 0.5 + 1.6;
    for (const p of this.pedestrians) {
      p.t = (p.t + p.speed * dt) % 1;
      p.phase += dt * 7;
      const pt = this.curve.getPointAt(p.t);
      const tan = this.curve.getTangentAt(p.t).normalize();
      _right.crossVectors(tan, _up).normalize();
      p.mesh.position.set(
        pt.x + _right.x * p.side * pedOffset,
        0.14 + Math.abs(Math.sin(p.phase)) * 0.04,
        pt.z + _right.z * p.side * pedOffset
      );
      p.mesh.rotation.y = Math.atan2(tan.x, tan.z);
    }
  }

  // Menghitung jarak terdekat titik (x, z) ke garis tengah lintasan serta indeks t terdekat
  public getClosestTrackInfo(x: number, z: number): {
    t: number;
    distance: number;
    point: THREE.Vector3;
    tangent: THREE.Vector3;
    signedLateral: number;
  } {
    let bestIdx = 0;
    let bestDistSq = Infinity;
    const len = this.curveSamples.length;
    for (let i = 0; i < len; i++) {
      const s = this.curveSamples[i];
      const dx = x - s.x;
      const dz = z - s.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }

    const pt = this.curveSamples[bestIdx];
    const tan = this.curveTangents[bestIdx];
    const rx = -tan.z;
    const rz = tan.x;
    const signedLateral = (x - pt.x) * rx + (z - pt.z) * rz;

    return {
      t: bestIdx / len,
      distance: Math.sqrt(bestDistSq),
      point: pt,
      tangent: tan,
      signedLateral,
    };
  }

  private minDistanceToTrack(x: number, z: number): number {
    let bestDistSq = Infinity;
    for (let i = 0; i < this.curveSamples.length; i += 2) {
      const s = this.curveSamples[i];
      const dx = x - s.x;
      const dz = z - s.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) bestDistSq = dSq;
    }
    return Math.sqrt(bestDistSq);
  }

  public getMinimapPoints(): Array<[number, number]> {
    return this.cachedMinimapPoints;
  }

  public getStreetNameAt(t: number): string {
    const names = this.currentTrack.streetNames;
    const idx = Math.floor(((t % 1) + 1) % 1 * names.length) % names.length;
    return names[idx];
  }
}
