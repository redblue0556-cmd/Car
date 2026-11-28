import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { LoadingScreen } from './components/LoadingScreen';
import { LobbyManager } from './components/LobbyManager';
import { getDefaultCustomization } from './game/CarCustomization';
import { CAR_FLEET } from './game/CarFleet';
import { GameEngine } from './game/GameEngine';
import { MultiplayerClient } from './game/MultiplayerClient';
import type {
  CarCustomization,
  CarSpec,
  CareerStats,
  GameSettings,
  HudTelemetry,
  MultiplayerRoomState,
  ScreenPhase,
  SkillId,
  TrackId,
} from './game/types';

const STATS_STORAGE_KEY = 'city_racing_master_stats_v1';
const SETTINGS_STORAGE_KEY = 'city_racing_master_settings_v1';
const PLAYER_NAME_STORAGE_KEY = 'city_racing_master_player_name_v1';

const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'tinggi',
  soundEnabled: true,
  masterVolume: 0.7,
  controlScheme: 'wasd',
  language: 'id',
};

const DEFAULT_STATS: CareerStats = {
  bestLapMs: null,
  totalWins: 0,
  totalRaces: 0,
  totalDistanceKm: 0,
  totalPlaySeconds: 0,
};

const INITIAL_TELEMETRY: HudTelemetry = {
  speedKmh: 0,
  rpmRatio: 0.15,
  gear: 1,
  healthPct: 100,
  lap: 1,
  totalLaps: 3,
  lapTimeMs: 0,
  bestLapTimeMs: null,
  position: 6,
  totalRacers: 6,
  streetName: 'Jl. Jend. Sudirman Utama',
  waterDepthPct: 0,
  countdownValue: 3,
  raceFinished: false,
  finishPosition: 1,
  totalRaceTimeMs: 0,
  skills: [],
  racersMinimap: [],
  trackPathMinimap: [],
  cameraMode: 'chase',
};

function loadSavedStats(): CareerStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATS;
  }
}

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 1280, height: 720 };
  const vv = window.visualViewport;
  return {
    width: Math.round(vv?.width ?? window.innerWidth),
    height: Math.round(vv?.height ?? window.innerHeight),
  };
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}

function loadSavedPlayerName(): string {
  try {
    const raw = localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
    return raw && raw.trim() ? raw.trim().slice(0, 18) : 'Pembalap';
  } catch {
    return 'Pembalap';
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);

  const [phase, setPhase] = useState<ScreenPhase>('loading');
  const [selectedCar, setSelectedCar] = useState<CarSpec>(CAR_FLEET[1]);
  const [customizationsByCar, setCustomizationsByCar] = useState<Record<string, CarCustomization>>(() => {
    const map: Record<string, CarCustomization> = {};
    for (const car of CAR_FLEET) {
      map[car.id] = getDefaultCustomization(car.defaultColorId);
    }
    return map;
  });
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId>('coastal_sunset');
  const [settings, setSettings] = useState<GameSettings>(loadSavedSettings);
  const [stats, setStats] = useState<CareerStats>(loadSavedStats);
  const [telemetry, setTelemetry] = useState<HudTelemetry>(INITIAL_TELEMETRY);
  const [paused, setPaused] = useState(false);
  const [viewport, setViewport] = useState(readViewportSize);
  const [isTouchDevice, setIsTouchDevice] = useState(detectTouchDevice);

  const [playerName, setPlayerName] = useState<string>(loadSavedPlayerName);
  const [mpRoom, setMpRoom] = useState<MultiplayerRoomState | null>(null);
  const [mpPlayerId, setMpPlayerId] = useState<string | null>(null);
  const [mpBusy, setMpBusy] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);
  const [isMultiplayerRace, setIsMultiplayerRace] = useState(false);

  const isPortrait = viewport.height > viewport.width;
  const stageWidth = isPortrait ? viewport.height : viewport.width;
  const stageHeight = isPortrait ? viewport.width : viewport.height;

  const activeCustomization =
    customizationsByCar[selectedCar.id] ?? getDefaultCustomization(selectedCar.defaultColorId);

  const latestCarRef = useRef(selectedCar);
  latestCarRef.current = selectedCar;
  const latestCustomRef = useRef(activeCustomization);
  latestCustomRef.current = activeCustomization;
  const mpRoomRef = useRef<MultiplayerRoomState | null>(mpRoom);
  mpRoomRef.current = mpRoom;

  // Pantau perubahan ukuran layar / orientasi agar game selalu otomatis dalam tampilan landscape
  useEffect(() => {
    const syncViewport = () => {
      setViewport(readViewportSize());
      setIsTouchDevice(detectTouchDevice());
    };
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
    };
  }, []);

  // Inisialisasi WebGL GameEngine sekali saja dalam wadah ref terisolasi
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, settings, {
      onTelemetry: (t) => {
        setTelemetry(t);
      },
      onRaceFinish: (result) => {
        setStats((prev) => {
          const nextBest =
            result.bestLapMs !== null &&
            (prev.bestLapMs === null || result.bestLapMs < prev.bestLapMs)
              ? result.bestLapMs
              : prev.bestLapMs;
          const updated: CareerStats = {
            bestLapMs: nextBest,
            totalWins: prev.totalWins + (result.position === 1 ? 1 : 0),
            totalRaces: prev.totalRaces + 1,
            totalDistanceKm: prev.totalDistanceKm + result.distanceKm,
            totalPlaySeconds: prev.totalPlaySeconds + result.durationSec,
          };
          try {
            localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // Abaikan bila penyimpanan lokal penuh
          }
          return updated;
        });
      },
    });

    engineRef.current = engine;

    const mpClient = new MultiplayerClient({
      onSessionInit: (id) => {
        setMpPlayerId(id);
      },
      onRoomState: (room) => {
        setMpBusy(false);
        setMpError(null);
        setMpRoom(room);
        if (room) {
          setSelectedTrackId(room.trackId);
          engineRef.current?.previewLobbyTrack(room.trackId);
        }
      },
      onError: (msg) => {
        setMpBusy(false);
        setMpError(msg);
      },
      onRaceStart: ({ room, racers }) => {
        setMpBusy(false);
        setMpError(null);
        setMpRoom(room);
        setSelectedTrackId(room.trackId);
        setPaused(false);
        setIsMultiplayerRace(true);
        setPhase('racing');

        const localId = mpClient.playerId ?? '';
        engineRef.current?.startMultiplayerRace(
          latestCarRef.current,
          latestCustomRef.current,
          room.trackId,
          racers,
          localId,
          (state) => mpClient.sendRaceState(state)
        );

        try {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (mode: string) => Promise<void>;
          };
          orientation?.lock?.('landscape')?.catch(() => {});
        } catch {
          // Stage CSS otomatis landscape sudah aktif
        }
      },
      onRacerUpdate: (racer) => {
        engineRef.current?.applyRemoteRacerUpdate(racer);
      },
      onRacerLeft: (playerId) => {
        engineRef.current?.removeRemoteRacer(playerId);
      },
      onConnectionChange: (connected) => {
        if (!connected) {
          setMpBusy(false);
          if (mpRoomRef.current) {
            setMpError('Koneksi ke server Mabar terputus. Silakan masuk kembali.');
          }
          setMpRoom(null);
        }
      },
    });
    mpClientRef.current = mpClient;

    return () => {
      mpClient.dispose();
      mpClientRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sinkronkan tombol Escape untuk jeda saat sedang balapan
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && phase === 'racing' && !telemetry.raceFinished) {
        setPaused((prev) => {
          const next = !prev;
          engineRef.current?.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, telemetry.raceFinished]);

  const handleSelectCar = useCallback(
    (car: CarSpec) => {
      setSelectedCar(car);
      const custom = customizationsByCar[car.id] ?? getDefaultCustomization(car.defaultColorId);
      engineRef.current?.updateLobbyCar(car, custom);
      if (mpRoom) {
        mpClientRef.current?.updateCar(car.id, custom);
      }
    },
    [customizationsByCar, mpRoom]
  );

  const handleChangeCustomization = useCallback(
    (next: CarCustomization) => {
      setCustomizationsByCar((prev) => ({
        ...prev,
        [selectedCar.id]: next,
      }));
      engineRef.current?.updateLobbyCar(selectedCar, next);
      if (mpRoom) {
        mpClientRef.current?.updateCar(selectedCar.id, next);
      }
    },
    [selectedCar, mpRoom]
  );

  const handleSelectTrack = useCallback(
    (trackId: TrackId) => {
      setSelectedTrackId(trackId);
      engineRef.current?.previewLobbyTrack(trackId);
      if (mpRoom && mpPlayerId && mpRoom.hostId === mpPlayerId) {
        mpClientRef.current?.updateTrack(trackId);
      }
    },
    [mpRoom, mpPlayerId]
  );

  const handleChangeSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.applySettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan
    }
  }, []);

  const handleChangePlayerName = useCallback((name: string) => {
    setPlayerName(name);
    try {
      localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name);
    } catch {
      // Abaikan
    }
  }, []);

  const handleCreateMpRoom = useCallback(async () => {
    setMpBusy(true);
    setMpError(null);
    try {
      await mpClientRef.current?.createRoom({
        playerName,
        carId: selectedCar.id,
        customization: activeCustomization,
        trackId: selectedTrackId,
      });
    } catch (err) {
      setMpBusy(false);
      setMpError(err instanceof Error ? err.message : 'Gagal membuat server Mabar.');
    }
  }, [playerName, selectedCar.id, activeCustomization, selectedTrackId]);

  const handleJoinMpRoom = useCallback(
    async (code: string) => {
      setMpBusy(true);
      setMpError(null);
      try {
        await mpClientRef.current?.joinRoom({
          code,
          playerName,
          carId: selectedCar.id,
          customization: activeCustomization,
        });
      } catch (err) {
        setMpBusy(false);
        setMpError(err instanceof Error ? err.message : 'Gagal bergabung ke server Mabar.');
      }
    },
    [playerName, selectedCar.id, activeCustomization]
  );

  const handleLeaveMpRoom = useCallback(() => {
    mpClientRef.current?.leaveRoom();
    setMpRoom(null);
    setMpError(null);
    setIsMultiplayerRace(false);
  }, []);

  const handleToggleMpReady = useCallback((ready: boolean) => {
    mpClientRef.current?.toggleReady(ready);
  }, []);

  const handleStartMpRace = useCallback(() => {
    mpClientRef.current?.startRace();
  }, []);

  const handleStartRace = useCallback(() => {
    setPaused(false);
    setIsMultiplayerRace(false);
    setPhase('racing');
    engineRef.current?.startRace(selectedCar, activeCustomization, selectedTrackId);

    // Upayakan penguncian orientasi native secara senyap jika browser mendukung
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      orientation?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Stage CSS otomatis landscape sudah aktif tanpa memerlukan arahan putar
    }
  }, [selectedCar, activeCustomization, selectedTrackId]);

  const handleTogglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      engineRef.current?.setPaused(next);
      return next;
    });
  }, []);

  const handleExitToLobby = useCallback(() => {
    setPaused(false);
    if (isMultiplayerRace) {
      mpClientRef.current?.leaveRoom();
      setMpRoom(null);
      setIsMultiplayerRace(false);
    }
    setPhase('lobby');
    engineRef.current?.enterLobby(selectedCar, activeCustomization, selectedTrackId);
  }, [isMultiplayerRace, selectedCar, activeCustomization, selectedTrackId]);

  const handleTriggerSkill = useCallback((id: SkillId) => {
    engineRef.current?.triggerSkill(id);
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCameraMode();
  }, []);

  const handleTouchControl = useCallback(
    (key: 'throttle' | 'brake' | 'left' | 'right' | 'handbrake', active: boolean) => {
      engineRef.current?.setTouchControl(key, active);
    },
    []
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#070A10]">
      <main
        className="overflow-hidden bg-[#070A10]"
        style={
          isPortrait
            ? {
                position: 'fixed',
                top: '50%',
                left: '50%',
                width: `${stageWidth}px`,
                height: `${stageHeight}px`,
                transform: 'translate(-50%, -50%) rotate(90deg)',
                transformOrigin: 'center center',
              }
            : {
                position: 'relative',
                width: '100%',
                height: '100%',
              }
        }
      >
        {/* Kanvas WebGL Three.js + Water.js terisolasi */}
        <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

        {/* Layar Pemuatan Premium */}
        {phase === 'loading' && <LoadingScreen onComplete={() => setPhase('lobby')} />}

        {/* Lobi Utama */}
        {phase === 'lobby' && (
          <LobbyManager
            selectedCar={selectedCar}
            customization={activeCustomization}
            selectedTrackId={selectedTrackId}
            settings={settings}
            stats={stats}
            stageWidth={stageWidth}
            stageHeight={stageHeight}
            playerName={playerName}
            mpRoom={mpRoom}
            mpPlayerId={mpPlayerId}
            mpBusy={mpBusy}
            mpError={mpError}
            onChangePlayerName={handleChangePlayerName}
            onCreateMpRoom={handleCreateMpRoom}
            onJoinMpRoom={handleJoinMpRoom}
            onLeaveMpRoom={handleLeaveMpRoom}
            onToggleMpReady={handleToggleMpReady}
            onStartMpRace={handleStartMpRace}
            onClearMpError={() => setMpError(null)}
            onSelectCar={handleSelectCar}
            onChangeCustomization={handleChangeCustomization}
            onSelectTrack={handleSelectTrack}
            onChangeSettings={handleChangeSettings}
            onStartRace={handleStartRace}
          />
        )}

        {/* HUD Dalam Permainan */}
        {phase === 'racing' && (
          <GameHUD
            telemetry={telemetry}
            paused={paused}
            isMultiplayer={isMultiplayerRace}
            stageWidth={stageWidth}
            stageHeight={stageHeight}
            isTouchDevice={isTouchDevice}
            onTriggerSkill={handleTriggerSkill}
            onTogglePause={handleTogglePause}
            onCycleCamera={handleCycleCamera}
            onRestartRace={handleStartRace}
            onExitToLobby={handleExitToLobby}
            onTouchControl={handleTouchControl}
          />
        )}
      </main>
    </div>
  );
}
