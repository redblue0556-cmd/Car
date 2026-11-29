// GameEngine.ts — Mesin Utama Three.js, Fisika Kendaraan Realistis, Kamera, AI Balap, & Loop 60fps

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AudioEngine } from './AudioEngine';
import {
  applyCarCustomization,
  type CarRigReferences,
  getDefaultCustomization,
} from './CarCustomization';
import { applyVisualDamage, buildCarModel, CAR_FLEET } from './CarFleet';
import { CityEnvironment, TRACKS } from './CityEnvironment';
import { SkillSystem } from './SkillSystem';
import { getMirrorBox } from './mirrorLayout';
import type {
  CarCustomization,
  CarSpec,
  GameSettings,
  HudTelemetry,
  RacerTelemetry,
  RemoteRacerState,
  SkillId,
  TrackDefinition,
  TrackId,
} from './types';
import { WaterEffects } from './WaterEffects';
import { WeatherSystem } from './WeatherSystem';

interface RemoteRacer {
  id: string;
  name: string;
  spec: CarSpec;
  rig: CarRigReferences;
  targetX: number;
  targetZ: number;
  targetHeading: number;
  targetSpeed: number;
  targetSteer: number;
  lap: number;
  totalProgress: number;
  finished: boolean;
  finishTimeMs: number;
  finishPosition: number | null;
}

interface OpponentRacer {
  id: string;
  name: string;
  spec: CarSpec;
  rig: CarRigReferences;
  t: number;
  laneOffset: number;
  targetSpeed: number;
  currentSpeed: number;
  lap: number;
  totalProgress: number;
  finished: boolean;
  finishTimeMs: number;
}

const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _playerPos = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _oppRight = new THREE.Vector3();

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mirrorCamera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private stageWidth = 1280;
  private stageHeight = 720;
  private mirrorFrameCounter = 0;

  private weather: WeatherSystem;
  private city: CityEnvironment;
  private water: WaterEffects;
  private skills: SkillSystem;
  public audio: AudioEngine;

  private playerRig: CarRigReferences | null = null;
  private playerSpec: CarSpec = CAR_FLEET[1];
  private playerCustom: CarCustomization = getDefaultCustomization(CAR_FLEET[1].defaultColorId);
  private currentTrack: TrackDefinition = TRACKS[1];

  private opponents: OpponentRacer[] = [];
  private remoteRacers = new Map<string, RemoteRacer>();
  private isMultiplayerRace = false;
  private lastMpEmit = 0;
  private onMultiplayerState?: (state: {
    x: number;
    z: number;
    heading: number;
    speed: number;
    steerAngle: number;
    lap: number;
    progress: number;
    finished: boolean;
  }) => void;

  // Status fase permainan
  private mode: 'lobby' | 'racing' = 'lobby';
  private paused = false;
  private disposed = false;
  private frameId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private lastTime = performance.now();

  // Status fisika kendaraan pemain
  private carPos = new THREE.Vector3(0, 0, 0);
  private carVel = new THREE.Vector3(0, 0, 0);
  private carHeading = 0; // radian, 0 = +Z
  private carSpeed = 0; // m/s (bertanda)
  private steerAngle = 0;
  private wheelSpinAngle = 0;
  private bodyPitch = 0;
  private bodyRoll = 0;
  private healthPct = 100;
  private cameraShake = 0;
  private hitstopTimer = 0;
  private cameraMode: 'chase' | 'hood' | 'far' = 'chase';

  // Status balapan & putaran
  private countdownTimer = 0;
  private lastBeepInt = 4;
  private raceElapsedMs = 0;
  private currentLapStartMs = 0;
  private playerLap = 1;
  private playerPrevT = 0;
  private checkpointPassed = false;
  private playerBestLapMs: number | null = null;
  private raceFinished = false;
  private finishPosition = 1;
  private totalDistanceMeters = 0;

  // Input keyboard & kontrol sentuh
  private heldKeys = new Set<string>();
  private touchControls = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
  };
  private settings: GameSettings;

  // Sudut kamera orbit lobi
  private lobbyOrbitAngle = 0.65;
  private lobbyUserOrbitOffset = 0;
  private isDraggingLobby = false;
  private lastPointerX = 0;

  // Callback ke React HUD
  private onTelemetry: (t: HudTelemetry) => void;
  private onRaceFinish: (result: {
    position: number;
    totalTimeMs: number;
    bestLapMs: number | null;
    distanceKm: number;
    durationSec: number;
  }) => void;
  private lastHudEmit = 0;

  constructor(
    container: HTMLElement,
    settings: GameSettings,
    callbacks: {
      onTelemetry: (t: HudTelemetry) => void;
      onRaceFinish: (result: {
        position: number;
        totalTimeMs: number;
        bestLapMs: number | null;
        distanceKm: number;
        durationSec: number;
      }) => void;
    }
  ) {
    this.container = container;
    this.settings = settings;
    this.onTelemetry = callbacks.onTelemetry;
    this.onRaceFinish = callbacks.onRaceFinish;

    // Deteksi Software WebGL (SwiftShader/llvmpipe) sesuai standar Three.js
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl && settings.graphicsQuality !== 'rendah',
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
      });
    }
    this.renderer.setClearColor(0x070a10, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.getEffectivePixelRatio(settings.graphicsQuality));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.graphicsQuality !== 'rendah';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const rect = this.container.getBoundingClientRect();
    const initW = rect.width || window.innerWidth;
    const initH = rect.height || window.innerHeight;
    this.stageWidth = initW;
    this.stageHeight = initH;
    this.renderer.setSize(initW, initH);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1120);

    // Wajib RoomEnvironment + PMREMGenerator agar cat metalik, mutiara, dan kaca terlihat nyata
    try {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();
    } catch {
      // Abaikan apabila perangkat tidak mendukung PMREM
    }

    this.camera = new THREE.PerspectiveCamera(
      46,
      initW / Math.max(1, initH),
      0.2,
      2000
    );
    this.mirrorCamera = new THREE.PerspectiveCamera(62, 4.5, 0.35, 220);

    const glCtx = this.renderer.getContext();
    const supportsHalfFloatFbo = Boolean(
      glCtx.getExtension('EXT_color_buffer_float') ||
        glCtx.getExtension('EXT_color_buffer_half_float')
    );

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.weather = new WeatherSystem(this.scene, this.isSoftwareGl);
    this.city = new CityEnvironment(this.scene, this.isSoftwareGl, maxAniso);
    this.water = new WaterEffects(this.scene, this.isSoftwareGl, supportsHalfFloatFbo);
    this.skills = new SkillSystem(this.scene);
    this.audio = new AudioEngine();
    this.audio.setSettings(settings.soundEnabled, settings.masterVolume);

    this.bindEvents();
    this.enterLobby(this.playerSpec, this.playerCustom, this.currentTrack.id);
    this.renderer.render(this.scene, this.camera);

    this.startLoop();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize();
      });
      this.resizeObserver.observe(this.container);
    }
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.stageWidth = w;
    this.stageHeight = h;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.setSize(w, h);
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.audio.initOnGesture();
    this.heldKeys.add(e.code);

    if (this.mode === 'racing' && !this.paused && !this.raceFinished) {
      if (e.code === 'Digit1') this.triggerSkill('repair');
      else if (e.code === 'Digit2') this.triggerSkill('turbo');
      else if (e.code === 'Digit3') this.triggerSkill('racing_line');
      else if (e.code === 'Digit4') this.triggerSkill('slipstream');
      else if (e.code === 'KeyC') this.cycleCameraMode();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.heldKeys.clear();
    this.touchControls = {
      throttle: false,
      brake: false,
      left: false,
      right: false,
      handbrake: false,
    };
  };

  private getEffectivePointerX(e: PointerEvent): number {
    // Jika viewport fisik portrait dan stage diputar 90 derajat ke landscape, sumbu horizontal visual = clientY
    return window.innerHeight > window.innerWidth ? e.clientY : e.clientX;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.initOnGesture();
    if (this.mode === 'lobby') {
      this.isDraggingLobby = true;
      this.lastPointerX = this.getEffectivePointerX(e);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isDraggingLobby && this.mode === 'lobby') {
      const currentX = this.getEffectivePointerX(e);
      const dx = currentX - this.lastPointerX;
      this.lastPointerX = currentX;
      this.lobbyUserOrbitOffset -= dx * 0.0065;
    }
  };

  private handlePointerUp = (): void => {
    this.isDraggingLobby = false;
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  public setTouchControl(
    key: 'throttle' | 'brake' | 'left' | 'right' | 'handbrake',
    active: boolean
  ): void {
    this.audio.initOnGesture();
    this.touchControls[key] = active;
  }

  private getEffectivePixelRatio(quality: GameSettings['graphicsQuality']): number {
    if (this.isSoftwareGl) return 1;
    const isMobileDevice =
      Math.min(window.innerWidth, window.innerHeight) < 768 ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    const maxRatio =
      quality === 'tinggi'
        ? isMobileDevice
          ? 1.25
          : 1.5
        : quality === 'sedang'
          ? isMobileDevice
            ? 1.0
            : 1.2
          : 1.0;
    return Math.min(window.devicePixelRatio || 1, maxRatio);
  }

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    this.audio.setSettings(settings.soundEnabled, settings.masterVolume);
    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(this.getEffectivePixelRatio(settings.graphicsQuality));
      this.renderer.shadowMap.enabled = settings.graphicsQuality !== 'rendah';
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.heldKeys.clear();
    }
  }

  public cycleCameraMode(): void {
    if (this.cameraMode === 'chase') this.cameraMode = 'hood';
    else if (this.cameraMode === 'hood') this.cameraMode = 'far';
    else this.cameraMode = 'chase';
  }

  // Masuk ke Lobi Utama: Mobil terparkir di pemandangan kota senja emas dengan pencahayaan studio
  public enterLobby(spec: CarSpec, custom: CarCustomization, trackId: TrackId): void {
    this.mode = 'lobby';
    this.isMultiplayerRace = false;
    this.onMultiplayerState = undefined;
    this.paused = false;
    this.raceFinished = false;
    this.playerSpec = spec;
    this.playerCustom = custom;
    this.clearOpponents();
    this.clearRemoteRacers();

    // Latar lobi selalu senja keemasan metropolitan sesuai desain atau mengikuti pratinjau lintasan
    const track = TRACKS.find((t) => t.id === trackId) ?? TRACKS[1];
    this.currentTrack = track;

    // Bangun lingkungan kota lobi dengan senja emas
    this.city.buildTrack(track, true);
    this.weather.applyWeather('golden_sunset', true);
    this.weather.setStudioMode(true);

    const startPt = this.city.curve.getPointAt(0);
    const startTan = this.city.curve.getTangentAt(0).normalize();
    this.carPos.set(startPt.x, 0, startPt.z);
    this.carHeading = Math.atan2(startTan.x, startTan.z);

    this.water.setupForTrack({
      hasOcean: track.id === 'coastal_sunset',
      oceanOffsetX: 520,
      oceanSideZ: 20,
      sunDirection: new THREE.Vector3(0.75, 0.22, -0.62).normalize(),
      sunColor: 0xffb469,
      waterColor: 0x162436,
      initialWetness: 0.22,
    });

    this.rebuildPlayerCar(spec, custom);
    this.skills.reset();
    this.skills.update(0.016, this.carPos, this.carHeading, null, 0);

    // Posisikan kamera showcase langsung pada jarak proporsional (desktop vs portrait mobile)
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 0.85;
    const radius = isPortrait ? 10.6 : 6.9;
    const camHeight = isPortrait ? 2.85 : 2.15;
    const totalAngle = this.lobbyOrbitAngle + this.lobbyUserOrbitOffset;

    this.camera.fov = isPortrait ? 52 : 44;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      this.carPos.x + Math.sin(totalAngle) * radius,
      camHeight,
      this.carPos.z + Math.cos(totalAngle) * radius
    );
    this.camera.lookAt(this.carPos.x, 0.72, this.carPos.z);
  }

  public updateLobbyCar(spec: CarSpec, custom: CarCustomization): void {
    const specChanged = spec.id !== this.playerSpec.id;
    this.playerSpec = spec;
    this.playerCustom = custom;

    if (specChanged || !this.playerRig) {
      this.rebuildPlayerCar(spec, custom);
    } else {
      applyCarCustomization(this.playerRig, custom);
    }
  }

  public previewLobbyTrack(trackId: TrackId): void {
    if (this.mode !== 'lobby') return;
    const track = TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
    if (track.id === this.currentTrack.id) return;
    this.enterLobby(this.playerSpec, this.playerCustom, trackId);
  }

  private rebuildPlayerCar(spec: CarSpec, custom: CarCustomization): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
      this.playerRig.root.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
    }
    this.playerRig = buildCarModel(spec, custom, {
      isAI: false,
      isSoftwareGl: this.isSoftwareGl,
    });
    this.playerRig.root.position.copy(this.carPos);
    this.playerRig.root.rotation.y = this.carHeading;
    this.scene.add(this.playerRig.root);
  }

  // Mulai Balapan Penuh: Bangun kota, 5 lawan AI, sistem cuaca & Water.js, lalu hitungan mundur 3-2-1
  public startRace(spec: CarSpec, custom: CarCustomization, trackId: TrackId): void {
    this.isMultiplayerRace = false;
    this.onMultiplayerState = undefined;
    this.clearRemoteRacers();
    this.beginRaceInternal(spec, custom, trackId, 0, true);
  }

  // Mulai Balapan Mabar (Multiplayer Online via WebSocket Room)
  public startMultiplayerRace(
    spec: CarSpec,
    custom: CarCustomization,
    trackId: TrackId,
    racers: RemoteRacerState[],
    localPlayerId: string,
    onSendState: (state: {
      x: number;
      z: number;
      heading: number;
      speed: number;
      steerAngle: number;
      lap: number;
      progress: number;
      finished: boolean;
    }) => void
  ): void {
    this.isMultiplayerRace = true;
    this.onMultiplayerState = onSendState;
    this.clearOpponents();
    this.clearRemoteRacers();

    const localRacer = racers.find((r) => r.id === localPlayerId);
    const localSlot = localRacer ? localRacer.slotIndex : 0;

    this.beginRaceInternal(spec, custom, trackId, localSlot, false);

    // Spawn setiap pembalap Mabar jarak jauh pada slot grid masing-masing
    const baseStartT = 0.985;
    const up = new THREE.Vector3(0, 1, 0);

    for (const r of racers) {
      if (r.id === localPlayerId) continue;
      const rSpec = CAR_FLEET.find((c) => c.id === r.carId) ?? CAR_FLEET[1];
      const rCustom = r.customization ?? getDefaultCustomization(rSpec.defaultColorId);
      const rig = buildCarModel(rSpec, rCustom, {
        isAI: false,
        isSoftwareGl: this.isSoftwareGl,
      });

      const slotT = (baseStartT + Math.floor(r.slotIndex / 2) * 0.0045) % 1;
      const laneOffset = r.slotIndex % 2 === 0 ? -2.4 : 2.4;
      const pt = this.city.curve.getPointAt(slotT);
      const tan = this.city.curve.getTangentAt(slotT).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();

      const spawnPos = pt.clone().addScaledVector(right, laneOffset);
      const heading = Math.atan2(tan.x, tan.z);
      rig.root.position.set(spawnPos.x, 0, spawnPos.z);
      rig.root.rotation.y = heading;

      const isNightOrRain =
        this.currentTrack.weather === 'clear_night' || this.currentTrack.weather === 'heavy_rain';
      for (const spot of rig.headlightSpots) {
        spot.intensity = isNightOrRain ? 14 : this.currentTrack.weather === 'golden_sunset' ? 6 : 0;
      }

      this.scene.add(rig.root);
      this.remoteRacers.set(r.id, {
        id: r.id,
        name: r.name,
        spec: rSpec,
        rig,
        targetX: spawnPos.x,
        targetZ: spawnPos.z,
        targetHeading: heading,
        targetSpeed: 0,
        targetSteer: 0,
        lap: 1,
        totalProgress: slotT > 0.9 ? slotT - 1 : slotT,
        finished: false,
        finishTimeMs: 0,
        finishPosition: null,
      });
    }

    this.emitTelemetry();
  }

  public applyRemoteRacerUpdate(update: Partial<RemoteRacerState> & { id: string }): void {
    const remote = this.remoteRacers.get(update.id);
    if (!remote) return;
    if (typeof update.x === 'number') remote.targetX = update.x;
    if (typeof update.z === 'number') remote.targetZ = update.z;
    if (typeof update.heading === 'number') remote.targetHeading = update.heading;
    if (typeof update.speed === 'number') remote.targetSpeed = update.speed;
    if (typeof update.steerAngle === 'number') remote.targetSteer = update.steerAngle;
    if (typeof update.lap === 'number') remote.lap = update.lap;
    if (typeof update.progress === 'number') remote.totalProgress = update.progress;
    if (typeof update.finished === 'boolean') remote.finished = update.finished;
    if (typeof update.finishTimeMs === 'number') remote.finishTimeMs = update.finishTimeMs;
    if (update.finishPosition !== undefined) remote.finishPosition = update.finishPosition;
  }

  public removeRemoteRacer(playerId: string): void {
    const remote = this.remoteRacers.get(playerId);
    if (!remote) return;
    this.scene.remove(remote.rig.root);
    remote.rig.root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) m.geometry.dispose();
    });
    this.remoteRacers.delete(playerId);
  }

  private clearRemoteRacers(): void {
    for (const remote of this.remoteRacers.values()) {
      this.scene.remove(remote.rig.root);
      remote.rig.root.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
    }
    this.remoteRacers.clear();
  }

  private beginRaceInternal(
    spec: CarSpec,
    custom: CarCustomization,
    trackId: TrackId,
    playerGridSlot: number,
    withAiOpponents: boolean
  ): void {
    this.audio.initOnGesture();
    this.mode = 'racing';
    this.paused = false;
    this.raceFinished = false;
    this.playerSpec = spec;
    this.playerCustom = custom;

    const track = TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
    this.currentTrack = track;

    this.city.buildTrack(track, false);
    this.weather.setStudioMode(false);
    this.weather.applyWeather(track.weather, true);

    const isNightOrRain = track.weather === 'clear_night' || track.weather === 'heavy_rain';
    this.water.setupForTrack({
      hasOcean: track.id === 'coastal_sunset',
      oceanOffsetX: 520,
      oceanSideZ: 20,
      sunDirection: new THREE.Vector3(0.6, 0.4, 0.4).normalize(),
      sunColor: isNightOrRain ? 0x93c5fd : 0xffe4b5,
      waterColor: isNightOrRain ? 0x0f172a : 0x1e293b,
      initialWetness: track.wetnessBase,
    });

    // Posisi Start Pemain di grid
    const baseStartT = 0.985;
    const startT = withAiOpponents
      ? baseStartT
      : (baseStartT + Math.floor(playerGridSlot / 2) * 0.0045) % 1;
    const laneOffset = withAiOpponents ? 2.4 : playerGridSlot % 2 === 0 ? -2.4 : 2.4;
    const startPt = this.city.curve.getPointAt(startT);
    const startTan = this.city.curve.getTangentAt(startT).normalize();
    const right = new THREE.Vector3().crossVectors(startTan, new THREE.Vector3(0, 1, 0)).normalize();

    this.carPos.copy(startPt).addScaledVector(right, laneOffset);
    this.carPos.y = 0;
    this.carHeading = Math.atan2(startTan.x, startTan.z);
    this.carVel.set(0, 0, 0);
    this.carSpeed = 0;
    this.steerAngle = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.healthPct = 100;
    this.cameraShake = 0;
    this.hitstopTimer = 0;

    this.countdownTimer = 2.99;
    this.lastBeepInt = 3;
    this.raceElapsedMs = 0;
    this.currentLapStartMs = 0;
    this.playerLap = 1;
    this.playerPrevT = startT;
    this.checkpointPassed = false;
    this.playerBestLapMs = null;
    this.totalDistanceMeters = 0;
    this.lastMpEmit = 0;

    this.rebuildPlayerCar(spec, custom);
    if (this.playerRig) {
      applyVisualDamage(this.playerRig, 100);
      // Nyalakan lampu utama saat malam / hujan / senja
      for (const spot of this.playerRig.headlightSpots) {
        spot.intensity = isNightOrRain ? 18 : track.weather === 'golden_sunset' ? 8 : 0;
      }
    }

    if (withAiOpponents) {
      this.spawnOpponents(startT);
    } else {
      this.clearOpponents();
    }
    this.skills.reset();

    // Posisikan kamera langsung di belakang mobil agar tidak melompat saat awal balap
    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      this.carPos.x - Math.sin(this.carHeading) * 7.8,
      2.8,
      this.carPos.z - Math.cos(this.carHeading) * 7.8
    );
    this.camera.lookAt(this.carPos.x, 1.0, this.carPos.z);

    this.emitTelemetry();
  }

  private clearOpponents(): void {
    for (const opp of this.opponents) {
      this.scene.remove(opp.rig.root);
      opp.rig.root.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
    }
    this.opponents = [];
  }

  private spawnOpponents(playerStartT: number): void {
    this.clearOpponents();
    const aiNames = ['R. Pratama', 'K. Santoso', 'A. Wijaya', 'D. Kusuma', 'M. Hartono'];
    const aiSpecs = CAR_FLEET.filter((c) => c.id !== this.playerSpec.id).slice(0, 5);
    const up = new THREE.Vector3(0, 1, 0);

    aiSpecs.forEach((spec, idx) => {
      const custom = getDefaultCustomization(spec.defaultColorId);
      const rig = buildCarModel(spec, custom, {
        isAI: true,
        isSoftwareGl: this.isSoftwareGl,
      });
      const tOffset = (playerStartT + 0.005 + Math.floor(idx / 2) * 0.005) % 1;
      const laneOffset = idx % 2 === 0 ? -2.4 : 2.4;

      const pt = this.city.curve.getPointAt(tOffset);
      const tan = this.city.curve.getTangentAt(tOffset).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      rig.root.position.copy(pt).addScaledVector(right, laneOffset);
      rig.root.rotation.y = Math.atan2(tan.x, tan.z);
      this.scene.add(rig.root);

      // Kecepatan AI seimbang dan menantang sesuai spesifikasi mobil masing-masing
      const skillFactor = 0.72 + idx * 0.04;
      this.opponents.push({
        id: `ai_${idx}`,
        name: aiNames[idx],
        spec,
        rig,
        t: tOffset,
        laneOffset,
        targetSpeed: spec.maxSpeedMs * skillFactor,
        currentSpeed: 0,
        lap: 1,
        totalProgress: tOffset > 0.9 ? tOffset - 1 : tOffset,
        finished: false,
        finishTimeMs: 0,
      });
    });
  }

  public triggerSkill(id: SkillId): boolean {
    if (this.mode !== 'racing' || this.paused || this.raceFinished || this.countdownTimer > 0) {
      return false;
    }
    const res = this.skills.activate(id);
    if (!res.activated) return false;

    if (res.healAmount > 0) {
      this.healthPct = Math.min(100, this.healthPct + res.healAmount);
      if (this.playerRig) applyVisualDamage(this.playerRig, this.healthPct);
      this.audio.playSkillSound('repair');
    } else if (id === 'turbo') {
      this.audio.playSkillSound('turbo');
    } else if (id === 'racing_line') {
      this.audio.playSkillSound('guide');
    } else {
      this.audio.playSkillSound('slip');
    }
    return true;
  }

  // Loop animasi utama dengan dukungan pacing khusus Software WebGL (`afterDraw`)
  private startLoop(): void {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      let polls = 0;
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && polls++ < 50) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 16);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const isTouchOrMobile =
      this.isSoftwareGl || 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      if (!this.paused) {
        this.step(dt, now);
      }

      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, this.stageWidth, this.stageHeight);
      this.renderer.render(this.scene, this.camera);

      if (this.mode === 'racing' && !this.paused && !this.raceFinished) {
        this.mirrorFrameCounter += 1;
        if (!isTouchOrMobile || this.mirrorFrameCounter % 2 === 1) {
          this.renderRearViewMirror();
        }
      }

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private step(dt: number, nowMs: number): void {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.mode === 'lobby') {
      this.stepLobby(dt);
      return;
    }

    // Mode Balapan
    if (this.countdownTimer > 0) {
      this.countdownTimer -= dt;
      const ceilVal = Math.ceil(this.countdownTimer);
      if (ceilVal < this.lastBeepInt && ceilVal >= 0) {
        this.lastBeepInt = ceilVal;
        this.audio.playCountdownBeep(ceilVal === 0);
      }
    } else if (!this.raceFinished) {
      this.raceElapsedMs += dt * 1000;
    }

    const weatherSnap = this.weather.update(dt, this.carPos);
    this.city.update(dt, weatherSnap.wetness, weatherSnap.isNightOrRain);

    const trackInfo = this.city.getClosestTrackInfo(this.carPos.x, this.carPos.z);

    // Fisika kendaraan pemain & lawan
    this.stepPlayerPhysics(dt, weatherSnap.wetness, trackInfo);
    if (this.isMultiplayerRace) {
      this.stepRemoteRacers(dt);
    } else {
      this.stepOpponents(dt);
    }

    // Update Water.js (genangan jalan & riak ban) dan Skill 3D
    this.water.update(
      dt,
      this.carPos,
      Math.abs(this.carSpeed),
      this.carHeading,
      weatherSnap.wetness,
      weatherSnap.sunDirection,
      weatherSnap.sunColor
    );
    this.skills.update(dt, this.carPos, this.carHeading, this.city.curve, trackInfo.t);

    // Update Kamera Chase / Hood / Far dengan damping halus
    this.stepRacingCamera(dt);

    // Update Audio Mesin
    const speedKmh = Math.abs(this.carSpeed) * 3.6;
    const gear = Math.min(6, Math.max(1, Math.floor(speedKmh / 48) + 1));
    const rpmRatio = THREE.MathUtils.clamp((speedKmh % 48) / 48 * 0.72 + (speedKmh / this.playerSpec.topSpeedKmh) * 0.28, 0.12, 1);
    const throttleHeld = this.isInputActive('throttle');
    this.audio.updateTelemetry(
      true,
      rpmRatio,
      this.playerSpec.baseRpmHz,
      this.playerSpec.maxRpmHz,
      throttleHeld && this.countdownTimer <= 0,
      weatherSnap.rainIntensity
    );

    // Sinkronisasi posisi ke server Mabar (~22Hz)
    if (this.isMultiplayerRace && this.onMultiplayerState && nowMs - this.lastMpEmit > 45) {
      this.lastMpEmit = nowMs;
      const progress =
        this.playerLap - 1 + (trackInfo.t > 0.9 && this.playerLap === 1 && !this.checkpointPassed ? trackInfo.t - 1 : trackInfo.t);
      this.onMultiplayerState({
        x: this.carPos.x,
        z: this.carPos.z,
        heading: this.carHeading,
        speed: this.carSpeed,
        steerAngle: this.steerAngle,
        lap: this.playerLap,
        progress,
        finished: this.raceFinished,
      });
    }

    // Kirim telemetri HUD sekitar 15Hz agar UI mulus tanpa membebani React
    if (nowMs - this.lastHudEmit > 66) {
      this.lastHudEmit = nowMs;
      this.emitTelemetry(trackInfo.t, weatherSnap.wetness, gear, rpmRatio);
    }
  }

  private stepLobby(dt: number): void {
    this.lobbyOrbitAngle += dt * 0.14;
    const totalAngle = this.lobbyOrbitAngle + this.lobbyUserOrbitOffset;
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 0.85;
    const radius = isPortrait ? 10.6 : 6.9;
    const camHeight = isPortrait ? 2.85 : 2.15;

    const targetX = this.carPos.x + Math.sin(totalAngle) * radius;
    const targetZ = this.carPos.z + Math.cos(totalAngle) * radius;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 6, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camHeight, 6, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 6, dt);
    this.camera.lookAt(this.carPos.x, 0.72, this.carPos.z);

    const wSnap = this.weather.update(dt, this.carPos);
    this.city.update(dt, wSnap.wetness, wSnap.isNightOrRain);
    this.water.update(dt, this.carPos, 0, this.carHeading, wSnap.wetness, wSnap.sunDirection, wSnap.sunColor);
    this.audio.updateTelemetry(false, 0, 50, 200, false, wSnap.rainIntensity);
  }

  private renderRearViewMirror(): void {
    const w = this.stageWidth;
    const h = this.stageHeight;
    if (w < 100 || h < 100) return;

    const { left, top, width, height } = getMirrorBox(w, h);
    const bottomY = Math.max(0, h - top - height);
    const fwdX = Math.sin(this.carHeading);
    const fwdZ = Math.cos(this.carHeading);

    this.mirrorCamera.aspect = width / Math.max(1, height);
    this.mirrorCamera.updateProjectionMatrix();
    this.mirrorCamera.position.set(
      this.carPos.x - fwdX * 2.2,
      this.playerSpec.height + 0.55,
      this.carPos.z - fwdZ * 2.2
    );
    this.mirrorCamera.lookAt(
      this.carPos.x - fwdX * 48,
      1.0,
      this.carPos.z - fwdZ * 48
    );

    this.water.setMirrorPass(true);
    try {
      this.renderer.setScissorTest(true);
      this.renderer.setViewport(left, bottomY, width, height);
      this.renderer.setScissor(left, bottomY, width, height);
      this.renderer.clearDepth();
      this.renderer.render(this.scene, this.mirrorCamera);
    } finally {
      this.water.setMirrorPass(false);
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
    }
  }

  private isInputActive(action: 'throttle' | 'brake' | 'left' | 'right' | 'handbrake'): boolean {
    if (action === 'handbrake') {
      return this.touchControls.handbrake || this.heldKeys.has('Space');
    }
    if (this.touchControls[action]) return true;

    const useArrows = this.settings.controlScheme === 'arrows';
    if (action === 'throttle') {
      return useArrows ? this.heldKeys.has('ArrowUp') : this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp');
    }
    if (action === 'brake') {
      return useArrows ? this.heldKeys.has('ArrowDown') : this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown');
    }
    if (action === 'left') {
      return useArrows ? this.heldKeys.has('ArrowLeft') : this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft');
    }
    return useArrows ? this.heldKeys.has('ArrowRight') : this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight');
  }

  private stepPlayerPhysics(
    dt: number,
    wetness: number,
    trackInfo: ReturnType<CityEnvironment['getClosestTrackInfo']>
  ): void {
    const canDrive = this.countdownTimer <= 0 && !this.raceFinished;
    const throttle = canDrive && this.isInputActive('throttle');
    const brake = canDrive && this.isInputActive('brake');
    const left = canDrive && this.isInputActive('left');
    const right = canDrive && this.isInputActive('right');
    const handbrake = canDrive && this.isInputActive('handbrake');

    const turboActive = this.skills.isActive('turbo');
    const slipActive = this.skills.isActive('slipstream');

    // Penyesuaian fisika saat di jalan basah atau keluar dari badan aspal
    const halfRoad = this.currentTrack.roadWidth * 0.5;
    const offRoad = Math.abs(trackInfo.signedLateral) > halfRoad;
    const wetPenalty = wetness * (1 - this.playerSpec.offroadStability * 0.45) * 0.16;
    const surfaceGrip = offRoad
      ? 0.72 + this.playerSpec.offroadStability * 0.24
      : Math.max(0.75, this.playerSpec.grip - wetPenalty);

    const maxSpeed =
      this.playerSpec.maxSpeedMs *
      (turboActive ? 1.25 : 1.0) *
      (slipActive ? 1.09 : 1.0) *
      (offRoad ? 0.68 + this.playerSpec.offroadStability * 0.24 : 1.0) *
      (0.75 + 0.25 * (this.healthPct / 100));

    // Gaya dorong mesin / pengereman
    const accel = (this.playerSpec.engineForce / this.playerSpec.massKg) * (turboActive ? 1.32 : 1.0);
    const decel = this.playerSpec.brakeForce / this.playerSpec.massKg;

    if (throttle) {
      this.carSpeed += accel * dt;
    } else if (brake) {
      if (this.carSpeed > 1) {
        this.carSpeed -= decel * dt;
      } else {
        this.carSpeed -= accel * 0.55 * dt; // Mundur
      }
    } else {
      // Hambatan udara + gesekan gulir ban
      const dragCoeff = slipActive ? 0.22 : 0.45;
      this.carSpeed -= this.carSpeed * dragCoeff * dt;
      if (Math.abs(this.carSpeed) < 0.15) this.carSpeed = 0;
    }

    if (handbrake) {
      this.carSpeed *= Math.pow(0.45, dt);
    }

    this.carSpeed = THREE.MathUtils.clamp(this.carSpeed, -18, maxSpeed);

    // Kemudi responsif bergantung pada kecepatan
    const targetSteer = (left ? 1 : 0) - (right ? 1 : 0);
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, targetSteer * 0.52, 10, dt);

    const speedFactor = THREE.MathUtils.clamp(Math.abs(this.carSpeed) / 14, 0, 1);
    const turnDir = this.carSpeed >= -0.1 ? 1 : -1;
    const angularVel =
      this.steerAngle *
      this.playerSpec.turnRate *
      speedFactor *
      turnDir *
      (handbrake ? 1.38 : 1.0) *
      surfaceGrip;
    this.carHeading += angularVel * dt;

    // Vektor arah depan mobil
    const fwdX = Math.sin(this.carHeading);
    const fwdZ = Math.cos(this.carHeading);

    // Interpolasi kecepatan lateral agar terasa sedikit drift realistis saat tikungan cepat/basah
    const desiredVx = fwdX * this.carSpeed;
    const desiredVz = fwdZ * this.carSpeed;
    const lateralGrip = (handbrake ? 2.4 : 7.5) * surfaceGrip;
    this.carVel.x = THREE.MathUtils.damp(this.carVel.x, desiredVx, lateralGrip, dt);
    this.carVel.z = THREE.MathUtils.damp(this.carVel.z, desiredVz, lateralGrip, dt);

    this.carPos.x += this.carVel.x * dt;
    this.carPos.z += this.carVel.z * dt;
    this.totalDistanceMeters += Math.hypot(this.carVel.x * dt, this.carVel.z * dt);

    // Batas dinding pembatas trotoar luar agar mobil tidak keluar kota
    const maxLateral = halfRoad + 2.4;
    if (Math.abs(trackInfo.signedLateral) > maxLateral) {
      const sign = Math.sign(trackInfo.signedLateral);
      const rx = -trackInfo.tangent.z;
      const rz = trackInfo.tangent.x;
      this.carPos.x = trackInfo.point.x + rx * sign * maxLateral;
      this.carPos.z = trackInfo.point.z + rz * sign * maxLateral;

      const impactSpd = Math.abs(this.carSpeed);
      if (impactSpd > 14) {
        this.registerImpact(impactSpd * 0.25);
      }
      this.carSpeed *= 0.72;
      this.carVel.multiplyScalar(0.65);
    }

    // Deteksi tabrakan dengan lawan balap & lalu lintas
    this.resolveCollisions();

    // Update putaran (Lap & Checkpoint)
    this.updateLapProgression(trackInfo.t);

    // Terapkan transformasi ke model 3D + animasi suspensi (roll/pitch) + roda + lampu rem
    if (this.playerRig) {
      this.playerRig.root.position.copy(this.carPos);
      this.playerRig.root.rotation.y = this.carHeading;

      const targetRoll = -angularVel * Math.min(1, Math.abs(this.carSpeed) / 30) * 0.048 / this.playerSpec.suspensionStiffness;
      const targetPitch = (throttle ? -0.022 : brake ? 0.032 : 0) / this.playerSpec.suspensionStiffness;
      this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 9, dt);
      this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 9, dt);
      this.playerRig.root.rotation.z = this.bodyRoll;
      this.playerRig.root.rotation.x = this.bodyPitch;

      // Putaran roda & belokan roda depan
      this.wheelSpinAngle += (this.carSpeed / this.playerSpec.wheelRadius) * dt;
      this.playerRig.wheelPivots.forEach((pivot, i) => {
        if (i < 2) {
          pivot.rotation.y = this.steerAngle * 0.68;
        }
      });
      this.playerRig.wheelSpinGroups.forEach((wg) => {
        wg.rotation.x = this.wheelSpinAngle;
      });

      // Lampu rem menyala terang saat pengereman
      this.playerRig.brakeLightMat.emissiveIntensity = brake || handbrake ? 3.2 : 0.85;
    }
  }

  private resolveCollisions(): void {
    const minDist = 2.6;
    const minDistSq = minDist * minDist;

    // Tabrakan dengan 5 pembalap AI
    for (const opp of this.opponents) {
      const dx = this.carPos.x - opp.rig.root.position.x;
      const dz = this.carPos.z - opp.rig.root.position.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDistSq && dSq > 0.001) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const nz = dz / d;
        const push = (minDist - d) * 0.55;
        this.carPos.x += nx * push;
        this.carPos.z += nz * push;
        const relSpd = Math.abs(this.carSpeed - opp.currentSpeed);
        if (relSpd > 8) {
          this.registerImpact(relSpd * 0.22);
        }
        this.carSpeed *= 0.84;
      }
    }

    // Tabrakan dengan pemain Mabar jarak jauh (setelah hitung mundur selesai)
    if (this.isMultiplayerRace && this.countdownTimer <= 0) {
      for (const remote of this.remoteRacers.values()) {
        const dx = this.carPos.x - remote.rig.root.position.x;
        const dz = this.carPos.z - remote.rig.root.position.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDistSq && dSq > 0.001) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const nz = dz / d;
          const push = (minDist - d) * 0.55;
          this.carPos.x += nx * push;
          this.carPos.z += nz * push;
          const relSpd = Math.abs(this.carSpeed - remote.targetSpeed);
          if (relSpd > 8) {
            this.registerImpact(relSpd * 0.22);
          }
          this.carSpeed *= 0.86;
        }
      }
    }

    // Tabrakan dengan mobil lalu lintas sipil
    for (const tc of this.city.trafficCars) {
      const dx = this.carPos.x - tc.mesh.position.x;
      const dz = this.carPos.z - tc.mesh.position.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDistSq && dSq > 0.001) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const nz = dz / d;
        const push = minDist - d;
        this.carPos.x += nx * push;
        this.carPos.z += nz * push;
        const relSpd = Math.abs(this.carSpeed);
        if (relSpd > 9) {
          this.registerImpact(relSpd * 0.35);
        }
        this.carSpeed *= 0.62;
        this.carVel.multiplyScalar(0.55);
      }
    }
  }

  private registerImpact(rawDamage: number): void {
    const durabilityMitigation = 1 - (this.playerSpec.durabilityScore / 150);
    const dmg = THREE.MathUtils.clamp(rawDamage * durabilityMitigation, 2, 18);
    this.healthPct = Math.max(10, this.healthPct - dmg);
    this.cameraShake = Math.min(0.65, this.cameraShake + dmg * 0.035);
    if (dmg > 9) {
      this.hitstopTimer = 0.035;
    }
    this.audio.playImpact(dmg / 18);
    if (this.playerRig) {
      applyVisualDamage(this.playerRig, this.healthPct);
    }
  }

  private updateLapProgression(currentT: number): void {
    if (currentT > 0.42 && currentT < 0.65) {
      this.checkpointPassed = true;
    }
    // Deteksi melintasi garis finis (t bertransisi dari > 0.85 ke < 0.15)
    if (this.playerPrevT > 0.85 && currentT < 0.15 && this.checkpointPassed) {
      this.checkpointPassed = false;
      const lapDuration = this.raceElapsedMs - this.currentLapStartMs;
      this.currentLapStartMs = this.raceElapsedMs;
      if (lapDuration > 4000 && (this.playerBestLapMs === null || lapDuration < this.playerBestLapMs)) {
        this.playerBestLapMs = lapDuration;
      }

      if (this.playerLap >= this.currentTrack.laps) {
        this.finishRace();
      } else {
        this.playerLap += 1;
      }
    }
    this.playerPrevT = currentT;
  }

  private finishRace(): void {
    if (this.raceFinished) return;
    this.raceFinished = true;
    const finishedOpponents = this.opponents.filter((o) => o.finished).length;
    const finishedRemotes = Array.from(this.remoteRacers.values()).filter((r) => r.finished).length;
    this.finishPosition = finishedOpponents + finishedRemotes + 1;

    if (this.isMultiplayerRace && this.onMultiplayerState) {
      this.onMultiplayerState({
        x: this.carPos.x,
        z: this.carPos.z,
        heading: this.carHeading,
        speed: this.carSpeed,
        steerAngle: this.steerAngle,
        lap: this.playerLap,
        progress: this.currentTrack.laps,
        finished: true,
      });
    }

    this.onRaceFinish({
      position: this.finishPosition,
      totalTimeMs: this.raceElapsedMs,
      bestLapMs: this.playerBestLapMs,
      distanceKm: this.totalDistanceMeters / 1000,
      durationSec: Math.round(this.raceElapsedMs / 1000),
    });
  }

  private stepRemoteRacers(dt: number): void {
    for (const remote of this.remoteRacers.values()) {
      remote.rig.root.position.x = THREE.MathUtils.damp(
        remote.rig.root.position.x,
        remote.targetX,
        14,
        dt
      );
      remote.rig.root.position.z = THREE.MathUtils.damp(
        remote.rig.root.position.z,
        remote.targetZ,
        14,
        dt
      );
      remote.rig.root.position.y = 0;

      // Interpolasi sudut terpendek agar tidak berputar 360 derajat saat melintasi -PI/PI
      let diff = remote.targetHeading - remote.rig.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      remote.rig.root.rotation.y += diff * Math.min(1, dt * 14);

      remote.rig.wheelPivots.forEach((pivot, i) => {
        if (i < 2) {
          pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, remote.targetSteer * 0.55, 12, dt);
        }
      });
      remote.rig.wheelSpinGroups.forEach((wg) => {
        wg.rotation.x += (remote.targetSpeed / remote.spec.wheelRadius) * dt;
      });
    }
  }

  private stepOpponents(dt: number): void {
    const canDrive = this.countdownTimer <= 0;
    const len = this.currentTrack.lengthMeters;

    for (const opp of this.opponents) {
      if (!canDrive) continue;
      const accel = (opp.spec.engineForce / opp.spec.massKg) * 0.78;
      if (opp.currentSpeed < opp.targetSpeed) {
        opp.currentSpeed = Math.min(opp.targetSpeed, opp.currentSpeed + accel * dt);
      }
      const prevT = opp.t;
      const dT = (opp.currentSpeed * dt) / len;
      opp.t = (opp.t + dT) % 1;

      if (prevT > 0.88 && opp.t < 0.12) {
        opp.lap += 1;
        if (opp.lap > this.currentTrack.laps && !opp.finished) {
          opp.finished = true;
          opp.finishTimeMs = this.raceElapsedMs;
        }
      }

      opp.totalProgress = (opp.lap - 1) + opp.t;
      const pt = this.city.curve.getPointAt(opp.t);
      const tan = this.city.curve.getTangentAt(opp.t).normalize();
      _oppRight.crossVectors(tan, _up).normalize();

      opp.rig.root.position.copy(pt).addScaledVector(_oppRight, opp.laneOffset);
      opp.rig.root.position.y = 0;
      opp.rig.root.rotation.y = Math.atan2(tan.x, tan.z);

      opp.rig.wheelSpinGroups.forEach((wg) => {
        wg.rotation.x += (opp.currentSpeed / opp.spec.wheelRadius) * dt;
      });
    }
  }

  private stepRacingCamera(dt: number): void {
    const fwdX = Math.sin(this.carHeading);
    const fwdZ = Math.cos(this.carHeading);

    // Pelebaran FOV halus saat melesat cepat atau memakai Turbo
    const speedRatio = THREE.MathUtils.clamp(Math.abs(this.carSpeed) / 85, 0, 1);
    const turboFov = this.skills.isActive('turbo') ? 7.5 : 0;
    const targetFov = (this.cameraMode === 'hood' ? 66 : 55) + speedRatio * 14 + turboFov;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();

    if (this.cameraMode === 'hood') {
      _camDesired.set(
        this.carPos.x + fwdX * 0.5,
        this.playerSpec.height * 0.92,
        this.carPos.z + fwdZ * 0.5
      );
      _camTarget.set(
        this.carPos.x + fwdX * 26,
        this.playerSpec.height * 0.68,
        this.carPos.z + fwdZ * 26
      );
      this.camera.position.copy(_camDesired);
    } else {
      const dist = this.cameraMode === 'far' ? 10.6 : 7.2;
      const height = this.cameraMode === 'far' ? 3.9 : 2.65;
      _camDesired.set(
        this.carPos.x - fwdX * dist,
        height,
        this.carPos.z - fwdZ * dist
      );
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 9, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 9, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 9, dt);
      _camTarget.set(
        this.carPos.x + fwdX * 9,
        1.05,
        this.carPos.z + fwdZ * 9
      );
    }

    // Guncangan kamera halus saat tabrakan
    if (this.cameraShake > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.7;
      this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 12, dt);
    }

    this.camera.lookAt(_camTarget);
  }

  private emitTelemetry(t = 0, wetness = 0, gear = 1, rpmRatio = 0.15): void {
    const playerProgress = (this.playerLap - 1) + (t > 0.9 && this.playerLap === 1 && !this.checkpointPassed ? t - 1 : t);

    const allRacers: RacerTelemetry[] = [
      {
        id: 'player',
        name: 'Anda',
        isPlayer: true,
        x: this.carPos.x,
        z: this.carPos.z,
        heading: this.carHeading,
        progress: playerProgress,
        lap: this.playerLap,
        finished: this.raceFinished,
      },
      ...this.opponents.map((o) => ({
        id: o.id,
        name: o.name,
        isPlayer: false,
        x: o.rig.root.position.x,
        z: o.rig.root.position.z,
        heading: o.rig.root.rotation.y,
        progress: o.totalProgress,
        lap: o.lap,
        finished: o.finished,
      })),
      ...Array.from(this.remoteRacers.values()).map((r) => ({
        id: r.id,
        name: r.name,
        isPlayer: false,
        isRemote: true,
        x: r.rig.root.position.x,
        z: r.rig.root.position.z,
        heading: r.rig.root.rotation.y,
        progress: r.totalProgress,
        lap: r.lap,
        finished: r.finished,
      })),
    ];

    const aheadOpponents = this.opponents.filter((o) => o.totalProgress > playerProgress).length;
    const aheadRemotes = Array.from(this.remoteRacers.values()).filter(
      (r) => r.totalProgress > playerProgress
    ).length;
    const position = this.raceFinished ? this.finishPosition : aheadOpponents + aheadRemotes + 1;

    this.onTelemetry({
      speedKmh: Math.round(Math.abs(this.carSpeed) * 3.6),
      rpmRatio,
      gear,
      healthPct: Math.round(this.healthPct),
      lap: Math.min(this.playerLap, this.currentTrack.laps),
      totalLaps: this.currentTrack.laps,
      lapTimeMs: Math.max(0, this.raceElapsedMs - this.currentLapStartMs),
      bestLapTimeMs: this.playerBestLapMs,
      position,
      totalRacers: allRacers.length,
      streetName: this.city.getStreetNameAt(t),
      waterDepthPct: Math.round(wetness * 100),
      countdownValue: this.countdownTimer > 0 ? Math.ceil(this.countdownTimer) : -1,
      raceFinished: this.raceFinished,
      finishPosition: this.finishPosition,
      totalRaceTimeMs: this.raceElapsedMs,
      skills: this.skills.getStates(),
      racersMinimap: allRacers,
      trackPathMinimap: this.city.getMinimapPoints(),
      cameraMode: this.cameraMode,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);

    this.weather.dispose();
    this.water.dispose();
    this.skills.dispose();
    this.audio.dispose();
    this.city.clearEnvironment();
    this.clearOpponents();
    this.clearRemoteRacers();
    this.renderer.dispose();
    if (dom.parentElement) {
      dom.parentElement.removeChild(dom);
    }
  }
}

export { _playerPos };
