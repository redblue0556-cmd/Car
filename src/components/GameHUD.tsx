import {
  Camera,
  Compass,
  Droplets,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Trophy,
  Wind,
  Wrench,
} from 'lucide-react';
import type { HudTelemetry, SkillId } from '../game/types';

interface GameHUDProps {
  telemetry: HudTelemetry;
  paused: boolean;
  isMultiplayer?: boolean;
  stageWidth: number;
  stageHeight: number;
  isTouchDevice: boolean;
  onTriggerSkill: (id: SkillId) => void;
  onTogglePause: () => void;
  onCycleCamera: () => void;
  onRestartRace: () => void;
  onExitToLobby: () => void;
  onTouchControl: (key: 'throttle' | 'brake' | 'left' | 'right', active: boolean) => void;
}

function formatLapTime(ms: number): string {
  const min = Math.floor(ms / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function GameHUD({
  telemetry,
  paused,
  isMultiplayer = false,
  stageWidth,
  stageHeight,
  isTouchDevice,
  onTriggerSkill,
  onTogglePause,
  onCycleCamera,
  onRestartRace,
  onExitToLobby,
  onTouchControl,
}: GameHUDProps) {
  const isCompact = stageHeight <= 520 || stageWidth < 900;
  const isNarrow = stageWidth < 740;
  const isDesktopLarge = stageWidth >= 1120 && stageHeight >= 660;

  // Hitung bounding box lintasan untuk menggambar Minimap SVG proporsional
  const pts = telemetry.trackPathMinimap;
  let minX = -100;
  let maxX = 100;
  let minZ = -100;
  let maxZ = 100;
  if (pts.length > 0) {
    minX = Math.min(...pts.map((p) => p[0])) - 30;
    maxX = Math.max(...pts.map((p) => p[0])) + 30;
    minZ = Math.min(...pts.map((p) => p[1])) - 30;
    maxZ = Math.max(...pts.map((p) => p[1])) + 30;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const mapPoint = (x: number, z: number) => ({
    mx: ((x - minX) / spanX) * 108 + 10,
    my: ((z - minZ) / spanZ) * 108 + 10,
  });

  const pathD =
    pts.length > 2
      ? pts
          .map(([px, pz], i) => {
            const { mx, my } = mapPoint(px, pz);
            return `${i === 0 ? 'M' : 'L'}${mx.toFixed(1)},${my.toFixed(1)}`;
          })
          .join(' ') + ' Z'
      : '';

  const skillIcons: Record<SkillId, typeof Wrench> = {
    repair: Wrench,
    turbo: Flame,
    racing_line: Compass,
    slipstream: Wind,
  };

  const skillColors: Record<SkillId, string> = {
    repair: 'text-emerald-300 border-emerald-400/50',
    turbo: 'text-orange-300 border-orange-400/50',
    racing_line: 'text-sky-300 border-sky-400/50',
    slipstream: 'text-slate-100 border-slate-300/50',
  };

  const minimapSizeClass = isCompact
    ? 'h-[76px] w-[76px]'
    : isDesktopLarge
      ? 'h-32 w-32'
      : 'h-24 w-24';

  const skillButtonSizeClass = isNarrow
    ? 'h-10 w-10'
    : isCompact
      ? 'h-11 w-11'
      : isDesktopLarge
        ? 'h-14 w-14'
        : 'h-12 w-12';

  const skillIconSizeClass = isNarrow ? 'h-4 w-4' : isDesktopLarge ? 'h-5 w-5' : 'h-[18px] w-[18px]';

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-30 flex flex-col justify-between ${
        isCompact ? 'p-2.5 sm:p-3.5' : 'p-5'
      }`}
    >
      {/* BARIS ATAS HUD: Waktu Putaran | Posisi | Nama Jalan + Minimap & Jeda */}
      <div className="flex items-start justify-between gap-2.5">
        {/* Kiri Atas: Telemetri Balap Ringkas */}
        <div className={`glass-panel rounded-xl ${isCompact ? 'px-3 py-1.5' : 'px-4 py-2.5'}`}>
          <div className={`flex items-center ${isCompact ? 'gap-3 text-[11px]' : 'gap-6 text-xs'}`}>
            <div className="shrink-0">
              <div className="text-[9px] tracking-wider text-slate-400">WAKTU PUTARAN</div>
              <div className={`font-mono-tech font-bold text-white ${isCompact ? 'text-sm' : 'text-base'}`}>
                {formatLapTime(telemetry.lapTimeMs)}
              </div>
            </div>
            <div className="h-6 w-px bg-white/15 shrink-0" />
            <div className="shrink-0">
              <div className="text-[9px] tracking-wider text-slate-400">PUTARAN</div>
              <div className={`font-mono-tech font-bold text-sky-300 ${isCompact ? 'text-sm' : 'text-base'}`}>
                {telemetry.lap}/{telemetry.totalLaps}
              </div>
            </div>
            <div className="h-6 w-px bg-white/15 shrink-0" />
            <div className="shrink-0">
              <div className="text-[9px] tracking-wider text-slate-400">POSISI</div>
              <div className={`font-mono-tech font-bold text-amber-300 ${isCompact ? 'text-sm' : 'text-base'}`}>
                {telemetry.position}/{telemetry.totalRacers}
              </div>
            </div>
            {!isNarrow && (
              <>
                <div className="h-6 w-px bg-white/15 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[9px] tracking-wider text-slate-400">LOKASI JALAN</div>
                  <div className="max-w-[155px] truncate text-xs font-semibold text-slate-100">
                    {telemetry.streetName}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Kanan Atas: Minimap Real-time + Tombol Kamera & Jeda */}
        <div className="flex items-start gap-2 shrink-0">
          <div className="glass-panel rounded-xl p-1.5">
            <svg viewBox="0 0 128 128" className={`block ${minimapSizeClass}`}>
              {pathD && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(148,163,184,0.45)"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
              )}
              {telemetry.racersMinimap.map((r) => {
                const { mx, my } = mapPoint(r.x, r.z);
                return (
                  <circle
                    key={r.id}
                    cx={mx}
                    cy={my}
                    r={r.isPlayer ? 4.8 : r.isRemote ? 4.2 : 3}
                    fill={r.isPlayer ? '#fbbf24' : r.isRemote ? '#38bdf8' : '#94a3b8'}
                    stroke={r.isPlayer || r.isRemote ? '#0f172a' : 'none'}
                    strokeWidth="1.5"
                  />
                );
              })}
            </svg>
          </div>

          <div className="pointer-events-auto flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onTogglePause}
              className={`glass-panel glass-panel-interactive flex items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-white whitespace-nowrap ${
                isCompact ? 'h-9' : 'h-10'
              }`}
            >
              <Pause className="h-3.5 w-3.5 text-amber-300" />
              <span>Jeda</span>
            </button>
            <button
              type="button"
              onClick={onCycleCamera}
              className={`glass-panel glass-panel-interactive flex items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-slate-200 whitespace-nowrap ${
                isCompact ? 'h-9' : 'h-10'
              }`}
              title="Ganti Kamera (C)"
            >
              <Camera className="h-3.5 w-3.5 text-sky-300" />
              <span className="capitalize">{telemetry.cameraMode}</span>
            </button>
          </div>
        </div>
      </div>

      {/* HITUNGAN MUNDUR AWAL BALAPAN (3 - 2 - 1) */}
      {telemetry.countdownValue > 0 && !paused && (
        <div className="my-auto flex flex-col items-center justify-center">
          <div
            className={`font-display font-bold tracking-widest text-amber-300 drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)] ${
              isCompact ? 'text-5xl' : 'text-7xl'
            }`}
          >
            {telemetry.countdownValue}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold tracking-[0.3em] text-slate-200">
            BERSIAP DI GARIS START
          </div>
        </div>
      )}

      {/* BARIS BAWAH HUD: Speedometer (Kiri) | Bar Ikon Skill (Tengah) | Kontrol Sentuh (Kanan) */}
      <div className="flex flex-nowrap items-end justify-between gap-2 sm:gap-3">
        {/* Kiri Bawah: Kecepatan, RPM, Gigi & Kondisi Kendaraan */}
        <div
          className={`glass-panel shrink-0 rounded-xl ${
            isNarrow
              ? 'w-[146px] px-2.5 py-2'
              : isCompact
                ? 'w-[172px] px-3 py-2'
                : 'w-60 px-4 py-3'
          }`}
        >
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-1">
              <span
                className={`font-mono-tech font-bold text-white ${
                  isNarrow ? 'text-xl' : isCompact ? 'text-2xl' : 'text-3xl'
                }`}
              >
                {telemetry.speedKmh}
              </span>
              <span className="text-[10px] font-medium text-slate-400">km/h</span>
            </div>
            <span className="font-mono-tech text-xs font-bold text-amber-300">
              G{telemetry.gear}
            </span>
          </div>

          {/* Bar RPM */}
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-red-500 transition-all duration-75"
              style={{ width: `${Math.round(telemetry.rpmRatio * 100)}%` }}
            />
          </div>

          {/* Kondisi Kendaraan */}
          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-300">
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              Kondisi
            </span>
            <span className="font-mono-tech font-semibold text-white">{telemetry.healthPct}%</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full transition-all duration-200 ${
                telemetry.healthPct > 60
                  ? 'bg-emerald-400'
                  : telemetry.healthPct > 30
                    ? 'bg-amber-400'
                    : 'bg-red-500'
              }`}
              style={{ width: `${telemetry.healthPct}%` }}
            />
          </div>

          {telemetry.waterDepthPct > 20 && !isNarrow && (
            <div className="mt-1.5 flex items-center gap-1 text-[10px] text-sky-300">
              <Droplets className="h-3 w-3 shrink-0" />
              <span className="truncate">Aspal Basah · {telemetry.waterDepthPct}%</span>
            </div>
          )}
        </div>

        {/* Tengah Bawah: Bar 4 Ikon Skill Menyesuaikan Lebar Layar */}
        <div
          className={`pointer-events-auto glass-panel flex shrink-0 items-center rounded-full ${
            isNarrow ? 'gap-1.5 px-2 py-1.5' : isCompact ? 'gap-2 px-2.5 py-1.5' : 'gap-3 px-3 py-2'
          }`}
        >
          {telemetry.skills.map((skill) => {
            const Icon = skillIcons[skill.id];
            const ready = skill.cooldownRemaining <= 0;
            const active = skill.activeRemaining > 0;
            const cdPct = ready ? 0 : (skill.cooldownRemaining / skill.cooldownTotal) * 100;

            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => onTriggerSkill(skill.id)}
                disabled={!ready}
                title={`${skill.name} (${skill.keyHint}) — ${skill.description}`}
                className={`relative flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-full border bg-[#0c111b]/95 transition-transform ${skillButtonSizeClass} ${
                  active
                    ? 'scale-105 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.45)]'
                    : ready
                      ? `${skillColors[skill.id]} hover:scale-105 cursor-pointer`
                      : 'border-white/15 opacity-75 cursor-not-allowed'
                }`}
              >
                {!ready && (
                  <div
                    className="absolute inset-0 bg-black/75"
                    style={{
                      clipPath: `inset(${100 - cdPct}% 0 0 0)`,
                    }}
                  />
                )}
                <Icon className={`relative z-10 ${skillIconSizeClass} ${ready ? '' : 'text-slate-400'}`} />
                <span className="font-mono-tech relative z-10 mt-0.5 text-[9px] font-bold leading-none text-slate-200">
                  {ready ? skill.keyHint : `${Math.ceil(skill.cooldownRemaining)}s`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Kanan Bawah: Kontrol Sentuh Otomatis pada Perangkat Layar Sentuh */}
        {isTouchDevice ? (
          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 touch-none select-none">
            <button
              type="button"
              onPointerDown={() => onTouchControl('left', true)}
              onPointerUp={() => onTouchControl('left', false)}
              onPointerLeave={() => onTouchControl('left', false)}
              onPointerCancel={() => onTouchControl('left', false)}
              className={`glass-panel flex items-center justify-center rounded-xl text-sm font-bold text-white active:scale-95 ${
                isNarrow ? 'h-11 w-10' : 'h-12 w-12'
              }`}
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchControl('right', true)}
              onPointerUp={() => onTouchControl('right', false)}
              onPointerLeave={() => onTouchControl('right', false)}
              onPointerCancel={() => onTouchControl('right', false)}
              className={`glass-panel flex items-center justify-center rounded-xl text-sm font-bold text-white active:scale-95 ${
                isNarrow ? 'h-11 w-10' : 'h-12 w-12'
              }`}
            >
              ▶
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchControl('brake', true)}
              onPointerUp={() => onTouchControl('brake', false)}
              onPointerLeave={() => onTouchControl('brake', false)}
              onPointerCancel={() => onTouchControl('brake', false)}
              className={`glass-panel flex items-center justify-center rounded-xl text-xs font-bold text-red-300 active:scale-95 ${
                isNarrow ? 'h-11 px-2.5' : 'h-12 px-3'
              }`}
            >
              REM
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchControl('throttle', true)}
              onPointerUp={() => onTouchControl('throttle', false)}
              onPointerLeave={() => onTouchControl('throttle', false)}
              onPointerCancel={() => onTouchControl('throttle', false)}
              className={`glass-panel flex items-center justify-center rounded-xl text-xs font-bold text-emerald-300 active:scale-95 ${
                isNarrow ? 'h-11 px-3' : 'h-12 px-4'
              }`}
            >
              GAS
            </button>
          </div>
        ) : (
          <div className={isCompact ? 'w-[140px] shrink-0' : 'w-60 shrink-0'} />
        )}
      </div>

      {/* MODAL JEDA */}
      {paused && !telemetry.raceFinished && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="glass-panel max-h-full w-full max-w-sm overflow-y-auto rounded-2xl p-5 text-center">
            <h2 className="font-display text-xl font-bold tracking-widest text-white">
              PERMAINAN DIJEDA
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Putaran {telemetry.lap}/{telemetry.totalLaps} · Posisi {telemetry.position}/{telemetry.totalRacers}
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 py-2.5 text-sm font-semibold text-white hover:brightness-110"
              >
                <Play className="h-4 w-4 fill-white" />
                Lanjutkan Balapan
              </button>
              {!isMultiplayer && (
                <button
                  type="button"
                  onClick={onRestartRace}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 py-2.5 text-sm font-medium text-white hover:bg-white/15"
                >
                  <RotateCcw className="h-4 w-4" />
                  Ulangi Lintasan
                </button>
              )}
              <button
                type="button"
                onClick={onExitToLobby}
                className="w-full rounded-xl border border-white/10 bg-transparent py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10"
              >
                {isMultiplayer ? 'Keluar dari Mabar' : 'Kembali ke Lobi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SELESAI BALAPAN */}
      {telemetry.raceFinished && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="glass-panel max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-6 text-center">
            <Trophy className="mx-auto h-10 w-10 text-amber-300" />
            <h2 className="font-display mt-2.5 text-xl sm:text-2xl font-bold tracking-wider text-white">
              {telemetry.finishPosition === 1
                ? 'JUARA PERTAMA!'
                : `FINIS POSISI KE-${telemetry.finishPosition}`}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Total Waktu: <span className="font-mono-tech text-white">{formatLapTime(telemetry.totalRaceTimeMs)}</span>
              {' · '}
              Putaran Tercepat:{' '}
              <span className="font-mono-tech text-amber-300">
                {telemetry.bestLapTimeMs ? formatLapTime(telemetry.bestLapTimeMs) : '--:--.--'}
              </span>
            </p>

            <div className="mt-5 flex gap-3">
              {!isMultiplayer && (
                <button
                  type="button"
                  onClick={onRestartRace}
                  className="flex-1 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 py-2.5 text-sm font-semibold text-white hover:brightness-110"
                >
                  Balap Lagi
                </button>
              )}
              <button
                type="button"
                onClick={onExitToLobby}
                className="flex-1 rounded-xl border border-white/20 bg-white/10 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                Kembali ke Lobi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
