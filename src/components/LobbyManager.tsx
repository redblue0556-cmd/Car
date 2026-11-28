import { useState } from 'react';
import {
  Award,
  Car,
  Check,
  Copy,
  Crown,
  Eye,
  EyeOff,
  HelpCircle,
  LogOut,
  MapPin,
  Palette,
  Play,
  Settings,
  Sliders,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BODY_COLORS,
  CALIPER_COLORS,
  RIM_DESIGNS,
  WINDOW_TINTS,
} from '../game/CarCustomization';
import { CAR_FLEET } from '../game/CarFleet';
import { TRACKS } from '../game/CityEnvironment';
import type {
  CarCustomization,
  CarSpec,
  CareerStats,
  GameSettings,
  MultiplayerRoomState,
  TrackId,
} from '../game/types';

interface LobbyManagerProps {
  selectedCar: CarSpec;
  customization: CarCustomization;
  selectedTrackId: TrackId;
  settings: GameSettings;
  stats: CareerStats;
  stageWidth: number;
  stageHeight: number;
  playerName: string;
  mpRoom: MultiplayerRoomState | null;
  mpPlayerId: string | null;
  mpBusy: boolean;
  mpError: string | null;
  onChangePlayerName: (name: string) => void;
  onCreateMpRoom: () => void;
  onJoinMpRoom: (code: string) => void;
  onLeaveMpRoom: () => void;
  onToggleMpReady: (ready: boolean) => void;
  onStartMpRace: () => void;
  onClearMpError: () => void;
  onSelectCar: (car: CarSpec) => void;
  onChangeCustomization: (next: CarCustomization) => void;
  onSelectTrack: (trackId: TrackId) => void;
  onChangeSettings: (next: GameSettings) => void;
  onStartRace: () => void;
}

function formatDurationMs(ms: number | null): string {
  if (ms === null || ms <= 0) return '--:--.--';
  const totalSec = ms / 1000;
  const min = Math.floor(totalSec / 60);
  const sec = Math.floor(totalSec % 60);
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function LobbyManager({
  selectedCar,
  customization,
  selectedTrackId,
  settings,
  stats,
  stageWidth,
  stageHeight,
  playerName,
  mpRoom,
  mpPlayerId,
  mpBusy,
  mpError,
  onChangePlayerName,
  onCreateMpRoom,
  onJoinMpRoom,
  onLeaveMpRoom,
  onToggleMpReady,
  onStartMpRace,
  onClearMpError,
  onSelectCar,
  onChangeCustomization,
  onSelectTrack,
  onChangeSettings,
  onStartRace,
}: LobbyManagerProps) {
  const [activeModal, setActiveModal] = useState<'none' | 'garage' | 'tracks' | 'settings' | 'guide' | 'mabar'>('none');
  const [garageTab, setGarageTab] = useState<'fleet' | 'paint' | 'rims' | 'detail'>('fleet');
  const [zenMode, setZenMode] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const isCompactLandscape = stageHeight <= 540 || stageWidth < 920;
  const isNarrowLandscape = stageWidth < 740;
  const isId = settings.language === 'id';
  const selectedTrack = TRACKS.find((t) => t.id === selectedTrackId) ?? TRACKS[0];
  const isHost = Boolean(mpRoom && mpPlayerId && mpRoom.hostId === mpPlayerId);
  const meInRoom = mpRoom?.players.find((p) => p.id === mpPlayerId) ?? null;

  const handleCopyRoomCode = () => {
    if (!mpRoom?.code) return;
    navigator.clipboard?.writeText(mpRoom.code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const solidColors = BODY_COLORS.filter((c) => c.finish === 'solid');
  const metallicColors = BODY_COLORS.filter((c) => c.finish === 'metallic');
  const pearlColors = BODY_COLORS.filter((c) => c.finish === 'pearl');
  const matteColors = BODY_COLORS.filter((c) => c.finish === 'matte');

  const speedPct = Math.round((selectedCar.topSpeedKmh / 350) * 100);
  const hoursPlayed = (stats.totalPlaySeconds / 3600).toFixed(1);

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 flex flex-col justify-between ${
        isCompactLandscape ? 'p-2.5 sm:p-3.5' : 'p-5'
      }`}
    >
      {/* BARIS ATAS: Informasi Kendaraan | Judul Lobi | Bar Ikon Kanan */}
      <div className="flex items-start justify-between gap-2.5">
        {/* ATAS KIRI — Informasi Kendaraan */}
        {!zenMode ? (
          <div
            className={`pointer-events-auto glass-panel glass-panel-interactive rounded-xl ${
              isCompactLandscape ? 'w-52 px-3 py-2' : 'w-72 p-4'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-widest text-slate-400">
                {isId ? 'INFORMASI KENDARAAN' : 'VEHICLE SPECS'}
              </span>
              <span className="hidden sm:inline text-xs font-medium text-amber-300/90">
                {selectedCar.category}
              </span>
            </div>
            <h2 className="font-display mt-0.5 truncate text-sm sm:text-lg font-semibold text-white">
              {selectedCar.name}
            </h2>
            <p className="truncate text-[11px] text-slate-400">
              {selectedCar.codeName} · {selectedCar.cylinders} Silinder
            </p>

            {/* Bar indikator gradasi biru ke emas */}
            <div className={`${isCompactLandscape ? 'mt-1.5 space-y-1 text-[10px]' : 'mt-2.5 space-y-2 text-xs'}`}>
              <div>
                <div className="mb-0.5 flex justify-between text-slate-300">
                  <span>{isId ? 'Kecepatan' : 'Top Speed'}</span>
                  <span className="font-mono-tech text-amber-200">{selectedCar.topSpeedKmh} km/h</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-amber-400 transition-all duration-300"
                    style={{ width: `${speedPct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-0.5 flex justify-between text-slate-300">
                  <span>{isId ? 'Akselerasi' : 'Acceleration'}</span>
                  <span className="font-mono-tech text-sky-200">{selectedCar.accelScore}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-amber-400 transition-all duration-300"
                    style={{ width: `${selectedCar.accelScore}%` }}
                  />
                </div>
              </div>
              {!isCompactLandscape && (
                <div>
                  <div className="mb-0.5 flex justify-between text-slate-300">
                    <span>{isId ? 'Pengendalian' : 'Handling'}</span>
                    <span className="font-mono-tech text-sky-200">{selectedCar.handlingScore}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-amber-400 transition-all duration-300"
                      style={{ width: `${selectedCar.handlingScore}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div />
        )}

        {/* ATAS TENGAH — Judul Utama */}
        {!isNarrowLandscape && (
          <div
            className={`pointer-events-auto glass-panel rounded-xl text-center ${
              isCompactLandscape ? 'px-4 py-1.5' : 'px-6 py-2.5'
            }`}
          >
            <h1
              className={`font-display font-semibold tracking-[0.2em] text-slate-100 whitespace-nowrap ${
                isCompactLandscape ? 'text-xs' : 'text-sm'
              }`}
            >
              CITY RACING — REALISTIC MASTER
            </h1>
            <p className="mt-0.5 text-[10px] text-slate-400 whitespace-nowrap">
              {selectedTrack.name} · {isId ? 'Seret layar untuk putar kamera' : 'Drag viewport to orbit camera'}
            </p>
          </div>
        )}

        {/* ATAS KANAN — Bar Ikon Mabar, Pengaturan & Mode Zen */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          {!zenMode && (
            <button
              type="button"
              onClick={() => {
                onClearMpError();
                setActiveModal('mabar');
              }}
              className={`glass-panel glass-panel-interactive flex items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap ${
                isCompactLandscape ? 'h-9' : 'h-10 px-3.5'
              } ${
                mpRoom
                  ? 'border-sky-400/75 bg-sky-500/20 text-sky-200'
                  : 'border-sky-400/40 text-sky-200'
              }`}
              title="Mabar Online Pakai Kode"
            >
              <Users className="h-4 w-4 text-sky-300" />
              <span>{mpRoom ? `Mabar · ${mpRoom.code}` : 'Mabar'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onChangeSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            className={`glass-panel glass-panel-interactive flex items-center justify-center rounded-xl text-slate-200 ${
              isCompactLandscape ? 'h-9 w-9' : 'h-10 w-10'
            }`}
            title={isId ? 'Suara' : 'Audio'}
            aria-label="Toggle suara"
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={() => setZenMode((z) => !z)}
            className={`glass-panel glass-panel-interactive flex items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-200 whitespace-nowrap ${
              isCompactLandscape ? 'h-9' : 'h-10 px-3'
            }`}
            title={isId ? 'Sembunyikan / Tampilkan Panel' : 'Toggle HUD'}
          >
            {zenMode ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            {!isCompactLandscape && <span>{zenMode ? 'Tampilkan UI' : 'Lihat Mobil'}</span>}
          </button>

          {!zenMode && (
            <button
              type="button"
              onClick={() => setActiveModal('settings')}
              className={`glass-panel glass-panel-interactive flex items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-100 whitespace-nowrap ${
                isCompactLandscape ? 'h-9' : 'h-10 px-4'
              }`}
              title={isId ? 'Pengaturan' : 'Settings'}
            >
              <Settings className="h-4 w-4 text-amber-300" />
              {!isNarrowLandscape && <span>{isId ? 'Pengaturan' : 'Settings'}</span>}
            </button>
          )}
        </div>
      </div>

      {/* BARIS TENGAH (Hanya Desktop Luas): Garasi (Kiri) & Pilihan 5 Lintasan (Kanan) */}
      {!zenMode && !isCompactLandscape && (
        <div className="my-auto flex items-center justify-between gap-4 py-2">
          {/* TENGAH KIRI — Garasi & Kustomisasi Skin */}
          <div className="pointer-events-auto glass-panel glass-panel-interactive w-64 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-widest text-slate-400">
                {isId ? 'GARASI & SKIN' : 'GARAGE & SKIN'}
              </span>
              <span className="font-mono-tech text-xs text-slate-300">
                {selectedCar.index}/7
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-300">
              {isId
                ? '7 mobil realistis · 27 cat PBR · 10 velg · tinta kaca'
                : '7 realistic cars · 27 PBR paints · 10 rims · tint'}
            </p>

            {/* Navigasi cepat antar 7 mobil langsung dari Lobi */}
            <div className="mt-3 flex gap-1.5">
              {CAR_FLEET.map((car) => (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => onSelectCar(car)}
                  className={`font-mono-tech flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                    car.id === selectedCar.id
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-white/8 text-slate-300 hover:bg-white/15'
                  }`}
                  title={car.name}
                >
                  {car.index}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveModal('garage')}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-400/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
            >
              <Palette className="h-4 w-4 text-amber-300" />
              <span>{isId ? 'Buka Garasi & Skin Lengkap' : 'Open Full Garage'}</span>
            </button>
          </div>

          {/* TENGAH KANAN — Pilihan 5 Lintasan */}
          <div className="pointer-events-auto glass-panel w-72 rounded-xl p-3.5">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold tracking-widest text-slate-400">
                {isId ? 'PILIHAN LINTASAN' : 'TRACK SELECTION'}
              </span>
              <MapPin className="h-3.5 w-3.5 text-amber-300" />
            </div>
            <div className="space-y-1.5">
              {TRACKS.map((track) => {
                const active = track.id === selectedTrackId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onSelectTrack(track.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-all ${
                      active
                        ? 'border border-amber-300/60 bg-gradient-to-r from-sky-500/20 to-amber-500/15 text-white'
                        : 'border border-transparent bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-xs font-semibold">{track.name}</div>
                      <div className="truncate text-[10px] text-slate-400">{track.subtitle}</div>
                    </div>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* BARIS BAWAH: Bar Ikon Aksi + Statistik | Tombol Mulai Balapan */}
      {!zenMode && (
        isCompactLandscape ? (
          <div className="flex flex-nowrap items-end justify-between gap-2">
            {/* Bar Ikon Cepat Landscape Ringkas */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveModal('garage')}
                className="glass-panel glass-panel-interactive flex h-10 items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-semibold text-white whitespace-nowrap"
              >
                <Palette className="h-4 w-4 text-amber-300 shrink-0" />
                <span>Garasi ({selectedCar.index}/7)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('tracks')}
                className="glass-panel glass-panel-interactive flex h-10 items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-semibold text-white whitespace-nowrap"
              >
                <MapPin className="h-4 w-4 text-sky-300 shrink-0" />
                <span>Lintasan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearMpError();
                  setActiveModal('mabar');
                }}
                className={`glass-panel glass-panel-interactive flex h-10 items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-semibold whitespace-nowrap ${
                  mpRoom ? 'border-sky-400/70 text-sky-200' : 'text-white'
                }`}
              >
                <Users className="h-4 w-4 text-sky-300 shrink-0" />
                <span>{mpRoom ? `Mabar (${mpRoom.code})` : 'Mabar'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('guide')}
                className="glass-panel glass-panel-interactive flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-white whitespace-nowrap"
                title="Panduan"
              >
                <HelpCircle className="h-4 w-4 text-emerald-300 shrink-0" />
                {!isNarrowLandscape && <span>Panduan</span>}
              </button>

              {stageWidth >= 820 && (
                <div className="glass-panel flex h-10 items-center gap-3 rounded-xl px-3 text-[11px]">
                  <div>
                    <span className="text-slate-400">Tercepat </span>
                    <span className="font-mono-tech font-semibold text-white">
                      {formatDurationMs(stats.bestLapMs)}
                    </span>
                  </div>
                  <div className="h-4 w-px bg-white/15" />
                  <div>
                    <span className="text-slate-400">Menang </span>
                    <span className="font-mono-tech font-semibold text-amber-300">{stats.totalWins}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Tombol Mulai Balapan */}
            <button
              type="button"
              onClick={mpRoom ? () => { onClearMpError(); setActiveModal('mabar'); } : onStartRace}
              className="pointer-events-auto font-display group flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-200/45 bg-gradient-to-r from-red-700 via-red-600 to-amber-500 px-4 sm:px-5 text-xs font-bold tracking-[0.16em] text-white shadow-[0_8px_28px_rgba(220,38,38,0.45)] transition-all duration-200 hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-white" />
              <span>{mpRoom ? 'RUANG MABAR' : isId ? 'MULAI BALAPAN' : 'START RACE'}</span>
            </button>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-4">
            {/* BAWAH KIRI — Rekor & Statistik */}
            <div className="pointer-events-auto glass-panel glass-panel-interactive rounded-xl px-4 py-3">
              <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold tracking-widest text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-300" />
                  <span>{isId ? 'REKOR & STATISTIK' : 'RECORDS & STATS'}</span>
                </span>
              </div>
              <div className="grid grid-cols-4 gap-4 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400">{isId ? 'Tercepat' : 'Best Lap'}</div>
                  <div className="font-mono-tech font-semibold text-white">
                    {formatDurationMs(stats.bestLapMs)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{isId ? 'Menang' : 'Wins'}</div>
                  <div className="font-mono-tech font-semibold text-amber-300">{stats.totalWins}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{isId ? 'Jarak' : 'Distance'}</div>
                  <div className="font-mono-tech font-semibold text-white">
                    {stats.totalDistanceKm.toFixed(1)} km
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{isId ? 'Jam Main' : 'Hours'}</div>
                  <div className="font-mono-tech font-semibold text-white">{hoursPlayed} j</div>
                </div>
              </div>
            </div>

            {/* TENGAH BAWAH — Tombol Mulai Balapan & Tombol Mabar */}
            <div className="pointer-events-auto flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onClearMpError();
                  setActiveModal('mabar');
                }}
                className={`glass-panel glass-panel-interactive flex items-center gap-2 rounded-xl border px-5 py-4 text-sm font-semibold transition-all whitespace-nowrap ${
                  mpRoom
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                    : 'border-sky-400/35 text-white hover:border-sky-300/70'
                }`}
              >
                <Users className="h-5 w-5 text-sky-300" />
                <span>{mpRoom ? `Mabar · ${mpRoom.code}` : 'Mabar (Kode)'}</span>
              </button>

              <button
                type="button"
                onClick={mpRoom ? () => { onClearMpError(); setActiveModal('mabar'); } : onStartRace}
                className="font-display group relative flex items-center justify-center gap-3 rounded-xl border border-amber-200/45 bg-gradient-to-r from-red-700 via-red-600 to-amber-500 px-9 py-4 text-base font-bold tracking-[0.22em] text-white shadow-[0_10px_35px_rgba(220,38,38,0.45)] transition-all duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.99] whitespace-nowrap"
              >
                <Play className="h-5 w-5 fill-white" />
                <span>{mpRoom ? 'RUANG MABAR' : isId ? 'MULAI BALAPAN' : 'START RACE'}</span>
              </button>
            </div>

            {/* BAWAH KANAN — Panduan & Sistem Skill */}
            <div className="pointer-events-auto glass-panel glass-panel-interactive flex items-center gap-3 rounded-xl px-4 py-3">
              <div className="text-xs">
                <div className="text-[11px] font-semibold tracking-widest text-slate-400">
                  {isId ? 'PANDUAN & SKILL' : 'CONTROLS & SKILLS'}
                </div>
                <div className="mt-1 text-slate-200">
                  {settings.controlScheme === 'wasd' ? 'WASD' : 'Panah'} Kemudi · Spasi Rem · 1-4 Skill
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('guide')}
                className="flex items-center gap-1.5 rounded-lg border border-slate-400/30 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20 whitespace-nowrap"
              >
                <HelpCircle className="h-4 w-4 text-sky-300" />
                <span>{isId ? 'Tutorial' : 'Guide'}</span>
              </button>
            </div>
          </div>
        )
      )}

      {/* MODAL MABAR — BUAT SERVER PAKAI KODE & GABUNG KODE */}
      {activeModal === 'mabar' && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-3">
          <div className="glass-panel-modal thin-scroll max-h-full w-full max-w-lg overflow-y-auto rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-sky-300" />
                <h3 className="font-display text-base font-semibold tracking-wider text-white">
                  MABAR ONLINE (KODE SERVER)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
                aria-label="Tutup Mabar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {mpError && (
              <div className="mt-3 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
                {mpError}
              </div>
            )}

            {!mpRoom ? (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Nama Pembalap Anda
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => onChangePlayerName(e.target.value)}
                    placeholder="Contoh: Raka"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Buat Server (Player 1) */}
                  <div className="flex flex-col justify-between rounded-xl border border-sky-400/30 bg-sky-500/10 p-4">
                    <div>
                      <div className="text-sm font-semibold text-white">Buat Server Baru</div>
                      <p className="mt-1 text-xs text-slate-300">
                        Jadi pembuat server dan bagikan kode 6 huruf ke teman untuk balapan bareng.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={mpBusy}
                      onClick={onCreateMpRoom}
                      className="mt-4 w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 py-2.5 text-xs font-bold tracking-wider text-white hover:brightness-110 disabled:opacity-50"
                    >
                      {mpBusy ? 'Menghubungkan...' : 'Buat Server & Kode'}
                    </button>
                  </div>

                  {/* Gabung Kode (Player 2) */}
                  <div className="flex flex-col justify-between rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
                    <div>
                      <div className="text-sm font-semibold text-white">Gabung Pakai Kode</div>
                      <p className="mt-1 text-xs text-slate-300">
                        Masukkan kode yang dibagikan oleh teman Anda.
                      </p>
                      <input
                        type="text"
                        maxLength={8}
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.replace(/\s+/g, '').toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !mpBusy && joinCodeInput.trim().length >= 4) {
                            onJoinMpRoom(joinCodeInput.trim());
                          }
                        }}
                        placeholder="KODE (mis. A7K9P2)"
                        className="font-mono-tech mt-3 w-full rounded-lg border border-white/20 bg-black/45 px-3 py-2 text-center text-sm font-bold tracking-[0.25em] text-amber-200 uppercase outline-none focus:border-amber-400"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={mpBusy || joinCodeInput.trim().length < 4}
                      onClick={() => onJoinMpRoom(joinCodeInput.trim())}
                      className="mt-3 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-2.5 text-xs font-bold tracking-wider text-slate-950 hover:brightness-110 disabled:opacity-50"
                    >
                      {mpBusy ? 'Masuk...' : 'Gabung Server'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {/* Kode Server untuk dibagikan */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-400/35 bg-sky-500/10 px-4 py-3">
                  <div>
                    <div className="text-[11px] font-semibold tracking-wider text-slate-300">
                      KODE SERVER MABAR
                    </div>
                    <div className="font-mono-tech text-2xl font-bold tracking-[0.28em] text-amber-300">
                      {mpRoom.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyRoomCode}
                    className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-300" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-sky-300" />
                        <span>Salin Kode</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Pilihan Lintasan Server */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
                  <span className="text-slate-300">Lintasan:</span>
                  {isHost ? (
                    <select
                      value={mpRoom.trackId}
                      onChange={(e) => onSelectTrack(e.target.value as TrackId)}
                      className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white outline-none"
                    >
                      {TRACKS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="font-semibold text-amber-200">
                      {TRACKS.find((t) => t.id === mpRoom.trackId)?.name ?? mpRoom.trackId}
                    </span>
                  )}
                </div>

                {/* Daftar Pemain di Server */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Pembalap di Server ({mpRoom.players.length}/6)</span>
                    <span className="text-[11px] text-slate-400">
                      Mobil Anda: {selectedCar.name}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {mpRoom.players.map((p) => {
                      const carName =
                        CAR_FLEET.find((c) => c.id === p.carId)?.name ?? p.carId;
                      const isMe = p.id === mpPlayerId;
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs ${
                            isMe
                              ? 'border-sky-400/50 bg-sky-500/15'
                              : 'border-white/10 bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {p.isHost && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                            <span className="truncate font-semibold text-white">
                              {p.name} {isMe ? '(Anda)' : ''}
                            </span>
                            <span className="text-[11px] text-slate-400 truncate">· {carName}</span>
                          </div>
                          <span
                            className={`shrink-0 text-[11px] font-semibold ${
                              p.isHost
                                ? 'text-amber-300'
                                : p.ready
                                  ? 'text-emerald-300'
                                  : 'text-slate-400'
                            }`}
                          >
                            {p.isHost ? 'Host' : p.ready ? 'Siap' : 'Menunggu'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tombol Aksi Ruang Mabar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onLeaveMpRoom}
                    className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    <LogOut className="h-4 w-4 text-red-300" />
                    <span>Keluar</span>
                  </button>

                  {isHost ? (
                    <button
                      type="button"
                      disabled={mpRoom.players.length < 2}
                      onClick={onStartMpRace}
                      className="font-display flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-amber-500 py-2.5 px-5 text-xs font-bold tracking-[0.16em] text-white hover:brightness-110 disabled:opacity-45"
                    >
                      <Play className="h-4 w-4 fill-white" />
                      <span>
                        {mpRoom.players.length < 2
                          ? 'MENUNGGU PEMAIN KE-2...'
                          : 'MULAI BALAPAN MABAR'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleMpReady(!(meInRoom?.ready ?? true))}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 px-5 text-xs font-bold ${
                        meInRoom?.ready
                          ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                          : 'bg-sky-500 text-slate-950'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      <span>{meInRoom?.ready ? 'Siap (Menunggu Host Mulai)' : 'Tandai Siap'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL PILIHAN LINTASAN */}
      {activeModal === 'tracks' && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-3">
          <div className="glass-panel-modal thin-scroll max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-base font-semibold text-white">PILIHAN LINTASAN</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {TRACKS.map((track) => {
                const active = track.id === selectedTrackId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      onSelectTrack(track.id);
                      setActiveModal('none');
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-all ${
                      active
                        ? 'border border-amber-300/60 bg-gradient-to-r from-sky-500/20 to-amber-500/15 text-white'
                        : 'border border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-xs font-semibold">{track.name}</div>
                      <div className="truncate text-[10px] text-slate-400">{track.subtitle}</div>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-amber-300" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL GARASI & KUSTOMISASI SKIN LENGKAP */}
      {activeModal === 'garage' && (
        <div className="pointer-events-auto absolute inset-y-3 left-3 z-40 flex w-[min(440px,calc(100%-1.5rem))] flex-col glass-panel-modal rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <Car className="h-5 w-5 text-amber-300" />
              <h3 className="font-display text-base font-semibold tracking-wider text-white">
                GARASI &amp; KUSTOMISASI
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Tutup Garasi"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-black/35 p-1 text-xs font-medium">
            {[
              { id: 'fleet', label: '7 Mobil' },
              { id: 'paint', label: '27 Cat' },
              { id: 'rims', label: '10 Velg' },
              { id: 'detail', label: 'Kaliper/Kaca' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGarageTab(t.id as typeof garageTab)}
                className={`rounded-md py-1.5 transition-colors whitespace-nowrap ${
                  garageTab === t.id
                    ? 'bg-sky-500 font-semibold text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="thin-scroll mt-4 flex-1 overflow-y-auto pr-1">
            {garageTab === 'fleet' && (
              <div className="space-y-2.5">
                {CAR_FLEET.map((car) => {
                  const active = car.id === selectedCar.id;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => onSelectCar(car)}
                      className={`w-full rounded-xl border p-3 text-left transition-all ${
                        active
                          ? 'border-amber-300/70 bg-sky-500/15'
                          : 'border-white/10 bg-white/5 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-semibold text-white">
                          #{car.index} · {car.name}
                        </span>
                        <span className="font-mono-tech text-xs text-amber-300">
                          {car.topSpeedKmh} km/h
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-sky-300">
                        {car.codeName}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {car.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {garageTab === 'paint' && (
              <div className="space-y-4">
                {[
                  { title: 'Warna Dasar Solid (12)', list: solidColors },
                  { title: 'Cat Metalik Mengkilap (8)', list: metallicColors },
                  { title: 'Cat Mutiara Iridescent (4)', list: pearlColors },
                  { title: 'Cat Matte Doff (3)', list: matteColors },
                ].map((group) => (
                  <div key={group.title}>
                    <div className="mb-2 text-xs font-semibold text-slate-300">{group.title}</div>
                    <div className="grid grid-cols-6 gap-2">
                      {group.list.map((c) => {
                        const active = c.id === customization.colorId;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              onChangeCustomization({ ...customization, colorId: c.id })
                            }
                            title={c.name}
                            className={`h-9 rounded-lg border transition-transform hover:scale-105 ${
                              active ? 'border-2 border-amber-300 ring-2 ring-amber-300/40' : 'border-white/25'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {garageTab === 'rims' && (
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex justify-between text-xs font-semibold text-slate-200">
                    <span>Ukuran Velg</span>
                    <span className="font-mono-tech text-amber-300">{customization.rimSize} Inci</span>
                  </div>
                  <input
                    type="range"
                    min={17}
                    max={21}
                    step={1}
                    value={customization.rimSize}
                    onChange={(e) =>
                      onChangeCustomization({
                        ...customization,
                        rimSize: Number(e.target.value),
                      })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-200">
                    10 Desain Velg Presisi
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {RIM_DESIGNS.map((rim) => {
                      const active = rim.id === customization.rimDesignId;
                      return (
                        <button
                          key={rim.id}
                          type="button"
                          onClick={() =>
                            onChangeCustomization({ ...customization, rimDesignId: rim.id })
                          }
                          className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                            active
                              ? 'border-amber-300 bg-amber-400/15 font-semibold text-white'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <div>{rim.name}</div>
                          <div className="text-[10px] text-slate-400">{rim.spokes} Palang</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {garageTab === 'detail' && (
              <div className="space-y-5">
                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-200">
                    Warna Kaliper Rem (5 Pilihan)
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {CALIPER_COLORS.map((cal) => {
                      const active = cal.id === customization.caliperColorId;
                      return (
                        <button
                          key={cal.id}
                          type="button"
                          onClick={() =>
                            onChangeCustomization({ ...customization, caliperColorId: cal.id })
                          }
                          className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-[10px] ${
                            active ? 'border-amber-300 bg-white/10 text-white' : 'border-white/10 bg-white/5 text-slate-300'
                          }`}
                        >
                          <span
                            className="h-5 w-5 rounded-full border border-white/30"
                            style={{ backgroundColor: cal.hex }}
                          />
                          <span className="truncate w-full text-center">{cal.name.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-200">
                    Tinta Kaca Jendela
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {WINDOW_TINTS.map((tint) => {
                      const active = tint.id === customization.windowTintId;
                      return (
                        <button
                          key={tint.id}
                          type="button"
                          onClick={() =>
                            onChangeCustomization({ ...customization, windowTintId: tint.id })
                          }
                          className={`rounded-lg border px-3 py-2.5 text-xs font-medium ${
                            active
                              ? 'border-amber-300 bg-sky-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {tint.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL PENGATURAN */}
      {activeModal === 'settings' && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-3">
          <div className="glass-panel-modal thin-scroll max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-base font-semibold text-white">PENGATURAN</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <div className="mb-1.5 font-semibold text-slate-200">Kualitas Grafik &amp; Bayangan</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['tinggi', 'sedang', 'rendah'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeSettings({ ...settings, graphicsQuality: q })}
                      className={`rounded-lg border py-2 font-medium capitalize ${
                        settings.graphicsQuality === q
                          ? 'border-amber-300 bg-sky-500/20 text-white'
                          : 'border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between font-semibold text-slate-200">
                  <span>Volume Suara Mesin &amp; Efek</span>
                  <span className="font-mono-tech text-amber-300">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, masterVolume: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="mb-1.5 font-semibold text-slate-200">Skema Kontrol</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, controlScheme: 'wasd' })}
                    className={`rounded-lg border py-2 font-medium ${
                      settings.controlScheme === 'wasd'
                        ? 'border-amber-300 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    WASD + Panah
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, controlScheme: 'arrows' })}
                    className={`rounded-lg border py-2 font-medium ${
                      settings.controlScheme === 'arrows'
                        ? 'border-amber-300 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    Tombol Panah Saja
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 font-semibold text-slate-200">Bahasa Antarmuka</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, language: 'id' })}
                    className={`rounded-lg border py-2 font-medium ${
                      settings.language === 'id'
                        ? 'border-amber-300 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    Bahasa Indonesia
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, language: 'en' })}
                    className={`rounded-lg border py-2 font-medium ${
                      settings.language === 'en'
                        ? 'border-amber-300 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PANDUAN & SISTEM SKILL */}
      {activeModal === 'guide' && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-3">
          <div className="glass-panel-modal thin-scroll max-h-full w-full max-w-lg overflow-y-auto rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-base font-semibold text-white">
                PANDUAN BERKENDARA &amp; 4 SISTEM SKILL
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-200">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="font-semibold text-amber-300">Kontrol Kendaraan</div>
                <p className="mt-1 leading-relaxed text-slate-300">
                  W / Panah Atas: Gas · S / Panah Bawah: Rem &amp; Mundur · A / D atau Panah Kiri / Kanan: Kemudi ·
                  Spasi: Rem Tangan (Drift) · C: Ganti Kamera (Belakang / Kap Mesin / Jauh) · Esc: Jeda.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3">
                  <div className="font-semibold text-emerald-300">[1] Perbaikan Cepat (30s)</div>
                  <p className="mt-1 text-slate-300">
                    Memulihkan kondisi bodi &amp; kaca kendaraan +40% dengan aura cahaya hijau.
                  </p>
                </div>
                <div className="rounded-xl border border-orange-400/25 bg-orange-500/10 p-3">
                  <div className="font-semibold text-orange-300">[2] Dorongan Turbo (45s)</div>
                  <p className="mt-1 text-slate-300">
                    Kecepatan naik +25% selama 5 detik disertai semburan api knalpot.
                  </p>
                </div>
                <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3">
                  <div className="font-semibold text-sky-300">[3] Jalur Terbaik (20s)</div>
                  <p className="mt-1 text-slate-300">
                    Menyoroti garis jalur optimal di aspal saat mendekati tikungan.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-300/25 bg-white/10 p-3">
                  <div className="font-semibold text-slate-100">[4] Potong Jalan (60s)</div>
                  <p className="mt-1 text-slate-300">
                    Mengurangi hambatan angin selama 6 detik agar mobil melesat lebih ringan.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
