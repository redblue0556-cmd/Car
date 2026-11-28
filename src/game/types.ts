// Definisi tipe data utama untuk seluruh sistem permainan CITY RACING

export type ScreenPhase = 'loading' | 'lobby' | 'racing';

export type PaintFinish = 'solid' | 'metallic' | 'pearl' | 'matte';

export interface BodyColorOption {
  id: string;
  name: string;
  hex: string;
  finish: PaintFinish;
  pearlTint?: string;
}

export interface RimDesignOption {
  id: number;
  name: string;
  spokes: number;
  style: 'classic' | 'yspoke' | 'multispoke' | 'turbine' | 'deepdish' | 'mesh' | 'offroad' | 'forged' | 'carbon' | 'gt';
}

export interface CaliperColorOption {
  id: string;
  name: string;
  hex: string;
}

export interface WindowTintOption {
  id: 'clear' | 'light' | 'dark';
  name: string;
  opacity: number;
  color: string;
}

export interface CarCustomization {
  colorId: string;
  rimDesignId: number;
  rimSize: number; // 17 - 21 inci
  caliperColorId: string;
  windowTintId: 'clear' | 'light' | 'dark';
}

export type CarClassType =
  | 'sedan_elegan'
  | 'sedan_sport'
  | 'suv'
  | 'supercar'
  | 'pickup'
  | 'hatchback'
  | 'racecar';

export interface CarSpec {
  id: string;
  index: number;
  name: string;
  codeName: string;
  category: string;
  classType: CarClassType;
  description: string;
  topSpeedKmh: number;
  accelScore: number; // 1 - 100
  handlingScore: number; // 1 - 100
  durabilityScore: number; // 1 - 100
  // Parameter fisika nyata
  maxSpeedMs: number;
  engineForce: number;
  brakeForce: number;
  massKg: number;
  turnRate: number;
  grip: number;
  suspensionStiffness: number;
  rideHeight: number;
  offroadStability: number;
  // Karakteristik audio mesin
  baseRpmHz: number;
  maxRpmHz: number;
  cylinders: number;
  // Dimensi bodi (meter)
  length: number;
  width: number;
  height: number;
  wheelRadius: number;
  wheelWidth: number;
  wheelbase: number;
  trackWidth: number;
  defaultColorId: string;
}

export type TrackId =
  | 'city_day'
  | 'coastal_sunset'
  | 'mountain_day'
  | 'city_night'
  | 'city_rain';

export type WeatherMode = 'clear_day' | 'golden_sunset' | 'cloudy_mountain' | 'clear_night' | 'heavy_rain';

export interface TrackDefinition {
  id: TrackId;
  name: string;
  subtitle: string;
  weather: WeatherMode;
  laps: number;
  lengthMeters: number;
  roadWidth: number;
  wetnessBase: number; // 0..1
  rainIntensity: number; // 0..1
  fogDensity: number;
  description: string;
  streetNames: string[];
  // Titik kontrol kurva lintasan tertutup (X, Z)
  waypoints: Array<[number, number]>;
}

export type SkillId = 'repair' | 'turbo' | 'racing_line' | 'slipstream';

export interface SkillState {
  id: SkillId;
  name: string;
  keyHint: string;
  description: string;
  cooldownTotal: number;
  cooldownRemaining: number;
  activeRemaining: number;
  duration: number;
}

export interface GameSettings {
  graphicsQuality: 'tinggi' | 'sedang' | 'rendah';
  soundEnabled: boolean;
  masterVolume: number; // 0..1
  controlScheme: 'wasd' | 'arrows';
  language: 'id' | 'en';
}

export interface CareerStats {
  bestLapMs: number | null;
  totalWins: number;
  totalRaces: number;
  totalDistanceKm: number;
  totalPlaySeconds: number;
}

export interface RacerTelemetry {
  id: string;
  name: string;
  isPlayer: boolean;
  isRemote?: boolean;
  x: number;
  z: number;
  heading: number;
  progress: number; // total jarak lintasan
  lap: number;
  finished: boolean;
}

export interface HudTelemetry {
  speedKmh: number;
  rpmRatio: number; // 0..1
  gear: number;
  healthPct: number; // 0..100
  lap: number;
  totalLaps: number;
  lapTimeMs: number;
  bestLapTimeMs: number | null;
  position: number;
  totalRacers: number;
  streetName: string;
  waterDepthPct: number;
  countdownValue: number; // 3, 2, 1, 0 (GO) atau -1 (berjalan)
  raceFinished: boolean;
  finishPosition: number;
  totalRaceTimeMs: number;
  skills: SkillState[];
  racersMinimap: RacerTelemetry[];
  trackPathMinimap: Array<[number, number]>;
  cameraMode: 'chase' | 'hood' | 'far';
}

export interface MultiplayerPlayerInfo {
  id: string;
  name: string;
  isHost: boolean;
  ready: boolean;
  carId: string;
  customization: CarCustomization;
  slotIndex: number;
}

export interface MultiplayerRoomState {
  code: string;
  hostId: string;
  trackId: TrackId;
  status: 'waiting' | 'racing' | 'finished';
  players: MultiplayerPlayerInfo[];
}

export interface RemoteRacerState {
  id: string;
  name: string;
  carId: string;
  customization: CarCustomization;
  slotIndex: number;
  x: number;
  z: number;
  heading: number;
  speed: number;
  steerAngle: number;
  lap: number;
  progress: number;
  finished: boolean;
  finishTimeMs: number;
  finishPosition: number | null;
}

