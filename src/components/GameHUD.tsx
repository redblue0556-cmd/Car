import { useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  Camera,
  Droplets,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Wrench,
} from 'lucide-react';
import { getMirrorBox } from '../game/mirrorLayout';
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
  onTouchControl: (
    key: 'throttle' | 'brake' | 'left' | 'right' | 'handbrake',
    active: boolean
  ) => void;
}

function formatLapTime(ms: number): string {
  const min = Math.floor(ms / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const start = polarToCartesian(cx, cy, r, startAngleDeg);
  const end = polarToCartesian(cx, cy, r, endAngleDeg);
  const sweep = endAngleDeg - startAngleDeg;
  const largeArcFlag = sweep <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const OPPONENT_DOT_COLORS = ['#ef4444', '#3b82f6', '#f97316', '#eab308', '#a855f7'];

export function GameHUD({
  telemetry,
  paused,
  isMultiplayer = false,
  stageWidth,
  stageHeight,
  onTriggerSkill,
  onTogglePause,
  onCycleCamera,
  onRestartRace,
  onExitToLobby,
  onTouchControl,
}: GameHUDProps) {
  const [pressed, setPressed] = useState({
    left: false,
    right: false,
    brake: false,
    throttle: false,
    handbrake: false,
  });

  const isCompact = stageHeight <= 520 || stageWidth < 900;
  const isNarrow = stageWidth < 740;

  const mirrorBox = getMirrorBox(stageWidth, stageHeight);

  // Hitung bounding box lintasan untuk Minimap SVG
  const pts = telemetry.trackPathMinimap;
  let minX = -100;
  let maxX = 100;
  let minZ = -100;
  let maxZ = 100;
  if (pts.length > 0) {
    minX = Math.min(...pts.map((p) => p[0])) - 28;
    maxX = Math.max(...pts.map((p) => p[0])) + 28;
    minZ = Math.min(...pts.map((p) => p[1])) - 28;
    maxZ = Math.max(...pts.map((p) => p[1])) + 28;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const mapPoint = (x: number, z: number) => ({
    mx: ((x - minX) / spanX) * 104 + 12,
    my: ((z - minZ) / spanZ) * 104 + 12,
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

  // Cari skill Turbo (Nitro Boost) & Repair untuk HUD balap
  const turboSkill = telemetry.skills.find((s) => s.id === 'turbo');
  const repairSkill = telemetry.skills.find((s) => s.id === 'repair');

  const turboReady = turboSkill ? turboSkill.cooldownRemaining <= 0 : true;
  const turboActive = turboSkill ? turboSkill.activeRemaining > 0 : false;
  const nitroChargePct = turboActive
    ? Math.max(8, Math.round(((turboSkill?.activeRemaining ?? 0) / Math.max(1, turboSkill?.duration ?? 5)) * 100))
    : turboReady
      ? 100
      : Math.max(
          4,
          Math.round(
            (1 - (turboSkill?.cooldownRemaining ?? 0) / Math.max(1, turboSkill?.cooldownTotal ?? 45)) *
              100
          )
        );

  const repairReady = repairSkill ? repairSkill.cooldownRemaining <= 0 : true;

  // Geometri dial takometer / speedometer (135° sampai 405° = 270°)
  const rpmClamped = Math.max(0, Math.min(1, telemetry.rpmRatio));
  const startDeg = 135;
  const totalSweep = 270;
  const activeEndDeg = startDeg + rpmClamped * totalSweep;
  const redlineStartDeg = startDeg + 0.7 * totalSweep;
  const needleTip = polarToCartesian(70, 70, 52, activeEndDeg);
  const needleTail = polarToCartesian(70, 70, 12, activeEndDeg + 180);

  const handleControlDown = (
    key: 'throttle' | 'brake' | 'left' | 'right' | 'handbrake',
    e: ReactPointerEvent<HTMLElement>
  ) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Abaikan jika perangkat tidak mendukung pointer capture
    }
    setPressed((prev) => ({ ...prev, [key]: true }));
    onTouchControl(key, true);
  };

  const handleControlUp = (
    key: 'throttle' | 'brake' | 'left' | 'right' | 'handbrake',
    e: ReactPointerEvent<HTMLElement>
  ) => {
    e.preventDefault();
    setPressed((prev) => ({ ...prev, [key]: false }));
    onTouchControl(key, false);
  };

  const dialSizeClass = isNarrow
    ? 'h-[104px] w-[104px]'
    : isCompact
      ? 'h-[118px] w-[118px]'
      : 'h-[144px] w-[144px]';

  const steerSizeClass = isNarrow
    ? 'h-12 w-12'
    : isCompact
      ? 'h-14 w-14'
      : 'h-[68px] w-[68px]';

  const driftSizeClass = isNarrow
    ? 'h-10 w-10'
    : isCompact
      ? 'h-11 w-11'
      : 'h-12 w-12';

  const nitroSizeClass = isNarrow
    ? 'h-11 w-11'
    : isCompact
      ? 'h-12 w-12'
      : 'h-14 w-14';

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-30 flex flex-col justify-between ${
        isCompact ? 'p-2.5 sm:p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      {/* KACA SPION ATAS TENGAH — Bingkai cermin tepat di atas viewport WebGL rear-view */}
      {!paused && !telemetry.raceFinished && (
        <div
          className="pointer-events-none absolute overflow-hidden rounded-t-[10px] rounded-b-[16px] border-[3px] border-[#1f242d] ring-1 ring-white/30 shadow-[0_10px_28px_rgba(0,0,0,0.7)]"
          style={{
            left: `${mirrorBox.left}px`,
            top: `${mirrorBox.top}px`,
            width: `${mirrorBox.width}px`,
            height: `${mirrorBox.height}px`,
          }}
        >
          <div className="h-full w-full bg-gradient-to-b from-white/15 via-transparent to-black/20 shadow-[inset_0_0_10px_rgba(0,0,0,0.55)]" />
        </div>
      )}

      {/* BARIS ATAS HUD: Minimap + POS/LAP (Kiri) | Speedometer Analog-Digital + Bar + TIME (Kanan) */}
      <div className="flex items-start justify-between gap-2">
        {/* ATAS KIRI — Minimap Mengambang & POS / LAP */}
        <div className="flex items-start gap-2 sm:gap-3">
          <svg
            viewBox="0 0 128 128"
            className={`block shrink-0 drop-shadow-[0_3px_10px_rgba(0,0,0,0.65)] ${
              isNarrow ? 'h-[76px] w-[76px]' : isCompact ? 'h-[92px] w-[92px]' : 'h-28 w-28'
            }`}
          >
            {pathD && (
              <>
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(255,255,255,0.92)"
                  strokeWidth="8.5"
                  strokeLinejoin="round"
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(100,116,139,0.72)"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
              </>
            )}

            {telemetry.racersMinimap.map((r, idx) => {
              const { mx, my } = mapPoint(r.x, r.z);
              if (r.isPlayer) {
                const deg = 180 - (r.heading * 180) / Math.PI;
                return (
                  <g key={r.id} transform={`translate(${mx.toFixed(1)}, ${my.toFixed(1)})`}>
                    <circle r="5" fill="#0ea5e9" stroke="#ffffff" strokeWidth="1.8" />
                    <g transform={`rotate(${deg.toFixed(1)})`}>
                      <polygon
                        points="0,-9 4.5,2 0,0 -4.5,2"
                        fill="#ef4444"
                        stroke="#ffffff"
                        strokeWidth="1.1"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                );
              }
              const dotColor = r.isRemote
                ? '#38bdf8'
                : OPPONENT_DOT_COLORS[idx % OPPONENT_DOT_COLORS.length];
              return (
                <circle
                  key={r.id}
                  cx={mx}
                  cy={my}
                  r="4"
                  fill={dotColor}
                  stroke="#ffffff"
                  strokeWidth="1.4"
                />
              );
            })}
          </svg>

          {/* POS & LAP tepat di kanan minimap */}
          <div className="pt-0.5 select-none">
            <div>
              <div className="text-[9px] sm:text-[11px] font-bold tracking-wider text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                POS
              </div>
              <div
                className={`font-display font-bold leading-none tabular-nums text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
                  isCompact ? 'text-lg sm:text-xl' : 'text-2xl'
                }`}
              >
                {telemetry.position}{' '}
                <span className="text-white/75 text-[0.72em]">/ {telemetry.totalRacers}</span>
              </div>
            </div>

            <div className={isCompact ? 'mt-1.5' : 'mt-2.5'}>
              <div className="text-[9px] sm:text-[11px] font-bold tracking-wider text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                LAP
              </div>
              <div
                className={`font-display font-bold leading-none tabular-nums text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
                  isCompact ? 'text-lg sm:text-xl' : 'text-2xl'
                }`}
              >
                {telemetry.lap}{' '}
                <span className="text-white/75 text-[0.72em]">/ {telemetry.totalLaps}</span>
              </div>
            </div>

            {telemetry.waterDepthPct > 20 && !isNarrow && (
              <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-sky-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                <Droplets className="h-3 w-3 shrink-0" />
                <span>Basah {telemetry.waterDepthPct}%</span>
              </div>
            )}
          </div>
        </div>

        {/* ATAS KANAN — Tombol Aksi Ringkas + Speedometer Bulat + Bar + TIME */}
        <div className="flex items-start gap-2 sm:gap-3">
          {/* Tombol Mikro Jeda, Kamera & Perbaikan */}
          <div className="pointer-events-auto flex flex-col gap-1.5 pt-1">
            <button
              type="button"
              onClick={onTogglePause}
              title="Jeda Balapan (Esc)"
              aria-label="Jeda Balapan"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/40 bg-slate-950/55 text-white backdrop-blur-sm transition-transform hover:scale-105 active:scale-95"
            >
              <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button
              type="button"
              onClick={onCycleCamera}
              title={`Ganti Kamera (${telemetry.cameraMode})`}
              aria-label="Ganti Kamera"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/40 bg-slate-950/55 text-sky-200 backdrop-blur-sm transition-transform hover:scale-105 active:scale-95"
            >
              <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            {telemetry.healthPct < 98 && (
              <button
                type="button"
                disabled={!repairReady}
                onClick={() => onTriggerSkill('repair')}
                title="Perbaikan Cepat [1]"
                aria-label="Perbaikan Cepat"
                className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-transform ${
                  repairReady
                    ? 'border-emerald-300/80 bg-emerald-600/70 text-white hover:scale-105 active:scale-95'
                    : 'border-white/20 bg-slate-950/55 text-slate-400 opacity-60'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Dial Speedometer Bulat + Bar Boost/Kondisi + TIME */}
          <div className="flex flex-col items-end">
            <div className={`relative select-none ${dialSizeClass}`}>
              <svg viewBox="0 0 140 140" className="h-full w-full drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
                {/* Latar gelap semi-transparan */}
                <circle
                  cx="70"
                  cy="70"
                  r="66"
                  fill="rgba(10, 15, 25, 0.56)"
                  stroke="rgba(255,255,255,0.62)"
                  strokeWidth="2"
                />

                {/* Busur latar & redline kanan */}
                <path
                  d={describeArc(70, 70, 58, startDeg, startDeg + totalSweep)}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <path
                  d={describeArc(70, 70, 58, redlineStartDeg, startDeg + totalSweep)}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="5"
                  strokeLinecap="round"
                />

                {/* Busur RPM aktif */}
                {rpmClamped > 0.02 && (
                  <path
                    d={describeArc(70, 70, 58, startDeg, activeEndDeg)}
                    fill="none"
                    stroke={rpmClamped > 0.72 ? '#ef4444' : '#e2e8f0'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                )}

                {/* Garis skala & angka 0..10 */}
                {Array.from({ length: 21 }).map((_, idx) => {
                  const ratio = idx / 20;
                  const ang = startDeg + ratio * totalSweep;
                  const isMajor = idx % 2 === 0;
                  const outer = polarToCartesian(70, 70, 61, ang);
                  const inner = polarToCartesian(70, 70, isMajor ? 52 : 56, ang);
                  const isRed = idx >= 14;
                  return (
                    <line
                      key={idx}
                      x1={inner.x}
                      y1={inner.y}
                      x2={outer.x}
                      y2={outer.y}
                      stroke={isRed ? '#ef4444' : 'rgba(255,255,255,0.88)'}
                      strokeWidth={isMajor ? 2 : 1}
                    />
                  );
                })}

                {Array.from({ length: 11 }).map((_, num) => {
                  const ang = startDeg + (num / 10) * totalSweep;
                  const pos = polarToCartesian(70, 70, 44, ang);
                  const isRed = num >= 7;
                  return (
                    <text
                      key={num}
                      x={pos.x}
                      y={pos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isRed ? '#f87171' : '#f1f5f9'}
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      {num}
                    </text>
                  );
                })}

                {/* Jarum RPM merah */}
                <line
                  x1={needleTail.x}
                  y1={needleTail.y}
                  x2={needleTip.x}
                  y2={needleTip.y}
                  stroke="#ef4444"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle cx="70" cy="70" r="3.5" fill="#e2e8f0" />
              </svg>

              {/* Angka Kecepatan & Gigi di tengah dial */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-1.5">
                <span
                  className={`font-display font-bold leading-none tabular-nums text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] ${
                    isNarrow ? 'text-xl' : isCompact ? 'text-2xl' : 'text-[30px]'
                  }`}
                >
                  {telemetry.speedKmh}
                </span>
                <span className="mt-0.5 text-[7px] sm:text-[8px] font-bold tracking-[0.2em] text-slate-200">
                  KM/H
                </span>
                <div
                  className={`mt-1 flex items-center justify-center rounded border border-white/60 bg-slate-900/90 font-display font-bold leading-none text-white ${
                    isNarrow ? 'h-4 w-5 text-[10px]' : 'h-5 w-6 text-xs'
                  }`}
                >
                  {telemetry.gear}
                </div>
              </div>
            </div>

            {/* Bar Nitro/Boost Horizontal di bawah speedometer */}
            <div
              className={`mt-1.5 flex items-center gap-1.5 ${
                isNarrow ? 'w-[104px]' : isCompact ? 'w-[118px]' : 'w-[144px]'
              }`}
            >
              <svg
                viewBox="0 0 16 20"
                className="h-3.5 w-3 shrink-0 text-sky-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
                fill="currentColor"
              >
                <rect x="6" y="1" width="4" height="2" rx="0.6" />
                <path d="M5 4.5C5 3.67 5.67 3 6.5 3h3C10.33 3 11 3.67 11 4.5V16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.5z" />
              </svg>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-white/60 bg-slate-950/75 p-[1px]">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    turboActive
                      ? 'bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-200'
                      : 'bg-gradient-to-r from-sky-500 via-cyan-300 to-amber-300'
                  }`}
                  style={{ width: `${nitroChargePct}%` }}
                />
              </div>
            </div>

            {/* Indikator Kondisi Bodi tipis jika rusak */}
            {telemetry.healthPct < 100 && (
              <div
                className={`mt-1 h-1 overflow-hidden rounded-full bg-black/55 ${
                  isNarrow ? 'w-[104px]' : isCompact ? 'w-[118px]' : 'w-[144px]'
                }`}
              >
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
            )}

            {/* TIME tepat di kanan bawah bar */}
            <div className="mt-1 text-right select-none">
              <div className="text-[9px] sm:text-[10px] font-bold tracking-widest text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                TIME
              </div>
              <div
                className={`font-display font-bold leading-none tabular-nums text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
                  isNarrow ? 'text-base' : isCompact ? 'text-lg' : 'text-2xl'
                }`}
              >
                {formatLapTime(telemetry.lapTimeMs)}
              </div>
            </div>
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
          <div className="mt-1.5 text-[11px] font-bold tracking-[0.28em] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            BERSIAP DI GARIS START
          </div>
        </div>
      )}

      {/* BARIS BAWAH: Kontrol Kiri (Drift + Panah Kiri/Kanan) & Kontrol Kanan (Nitro Boost + Rem + Gas) */}
      <div className="flex items-end justify-between gap-2 select-none">
        {/* BAWAH KIRI — Tombol Ban Drift di atas tombol panah < > */}
        <div className="pointer-events-auto flex flex-col items-start gap-2 sm:gap-2.5 touch-none">
          {/* Tombol Rem Tangan / Drift (Ban Berasap) */}
          <button
            type="button"
            aria-label="Drift / Rem Tangan"
            title="Drift / Rem Tangan (Spasi)"
            onPointerDown={(e) => handleControlDown('handbrake', e)}
            onPointerUp={(e) => handleControlUp('handbrake', e)}
            onPointerCancel={(e) => handleControlUp('handbrake', e)}
            className={`ml-1 flex items-center justify-center rounded-full border-2 backdrop-blur-sm transition-transform touch-none ${driftSizeClass} ${
              pressed.handbrake
                ? 'scale-95 border-amber-300 bg-amber-500/35 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
                : 'border-white/75 bg-black/35 text-white shadow-[0_4px_14px_rgba(0,0,0,0.5)] hover:bg-white/15'
            }`}
          >
            <svg viewBox="0 0 36 36" className="h-6 w-6 sm:h-7 sm:w-7" fill="none">
              <circle cx="15" cy="18" r="9.5" stroke="currentColor" strokeWidth="2.6" />
              <circle cx="15" cy="18" r="4.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M15 8.5V13.5M15 22.5V27.5M5.5 18H10.5M19.5 18H24.5" stroke="currentColor" strokeWidth="1.6" />
              <path
                d="M22 26.5C25.5 26 29 24.5 32 22.5M23.5 29.5C27 29 30.5 27.5 33 25.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>

          {/* Tombol Kiri (<) dan Kanan (>) */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              aria-label="Belok Kiri"
              onPointerDown={(e) => handleControlDown('left', e)}
              onPointerUp={(e) => handleControlUp('left', e)}
              onPointerCancel={(e) => handleControlUp('left', e)}
              className={`flex items-center justify-center rounded-full border-2 backdrop-blur-sm transition-transform touch-none ${steerSizeClass} ${
                pressed.left
                  ? 'scale-95 border-white bg-white/35 text-white shadow-[0_0_20px_rgba(255,255,255,0.45)]'
                  : 'border-white/80 bg-white/15 text-white shadow-[0_6px_20px_rgba(0,0,0,0.45)] hover:bg-white/25'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7 sm:h-8 sm:w-8" fill="none">
                <path
                  d="M15 5L8 12L15 19"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              aria-label="Belok Kanan"
              onPointerDown={(e) => handleControlDown('right', e)}
              onPointerUp={(e) => handleControlUp('right', e)}
              onPointerCancel={(e) => handleControlUp('right', e)}
              className={`flex items-center justify-center rounded-full border-2 backdrop-blur-sm transition-transform touch-none ${steerSizeClass} ${
                pressed.right
                  ? 'scale-95 border-white bg-white/35 text-white shadow-[0_0_20px_rgba(255,255,255,0.45)]'
                  : 'border-white/80 bg-white/15 text-white shadow-[0_6px_20px_rgba(0,0,0,0.45)] hover:bg-white/25'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7 sm:h-8 sm:w-8" fill="none">
                <path
                  d="M9 5L16 12L9 19"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* BAWAH KANAN — NITRO BOOST + Pedal BRAKE/REM + Pedal GAS */}
        <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3.5 touch-none">
          {/* Kolom Kiri: NITRO BOOST di atas Pedal BRAKE / REM */}
          <div className="flex flex-col items-center gap-2 sm:gap-2.5">
            {/* Tombol NITRO BOOST Bulat Menyala Oranye */}
            <div className="flex flex-col items-center">
              <span className="mb-0.5 text-[9px] sm:text-[10px] font-extrabold tracking-widest text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                NITRO
              </span>
              <button
                type="button"
                disabled={!turboReady}
                onClick={() => onTriggerSkill('turbo')}
                title="Dorongan Nitro Boost [2]"
                aria-label="Nitro Boost"
                className={`relative flex items-center justify-center rounded-full border-2 transition-transform touch-none ${nitroSizeClass} ${
                  turboActive
                    ? 'scale-105 border-yellow-200 bg-gradient-to-br from-amber-400 via-orange-500 to-red-600 shadow-[0_0_26px_rgba(251,146,60,0.95)]'
                    : turboReady
                      ? 'border-amber-200/90 bg-gradient-to-br from-amber-500/85 via-orange-600/85 to-red-700/85 shadow-[0_0_20px_rgba(249,115,22,0.75)] hover:scale-105 active:scale-95'
                      : 'border-white/30 bg-slate-900/75 opacity-75'
                }`}
              >
                {!turboReady && turboSkill ? (
                  <span className="font-mono-tech text-xs font-bold text-amber-200">
                    {Math.ceil(turboSkill.cooldownRemaining)}s
                  </span>
                ) : (
                  <svg viewBox="0 0 28 28" className="h-6 w-6 sm:h-7 sm:w-7 text-white" fill="currentColor">
                    <path d="M18.8 4.2c-3.5.4-6.7 2.2-9 5.1L6.6 10l2.2 2.2-1.8 3.2 2.4 2.4 3.2-1.8L14.8 18l.7-3.2c2.9-2.3 4.7-5.5 5.1-9 .1-.9-.7-1.7-1.8-1.6zM15.4 12a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4z" />
                    <path d="M6.2 18.6c-1 .9-1.7 2.4-1.8 4 1.6-.1 3.1-.8 4-1.8l-2.2-2.2z" />
                  </svg>
                )}
              </button>
              <span className="mt-0.5 text-[9px] sm:text-[10px] font-extrabold tracking-widest text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                BOOST
              </span>
            </div>

            {/* Pedal BRAKE / REM Logam */}
            <div className="flex flex-col items-center">
              <span className="mb-0.5 text-[9px] sm:text-[10px] font-extrabold tracking-widest text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                BRAKE
              </span>
              <button
                type="button"
                aria-label="Rem / Mundur"
                onPointerDown={(e) => handleControlDown('brake', e)}
                onPointerUp={(e) => handleControlUp('brake', e)}
                onPointerCancel={(e) => handleControlUp('brake', e)}
                className={`block transition-transform touch-none ${
                  pressed.brake ? 'scale-95 translate-y-0.5 brightness-90' : 'hover:brightness-105'
                }`}
              >
                <svg
                  viewBox="0 0 112 78"
                  className={
                    isNarrow
                      ? 'h-[50px] w-[72px]'
                      : isCompact
                        ? 'h-[58px] w-[84px]'
                        : 'h-[66px] w-[96px]'
                  }
                >
                  <defs>
                    <linearGradient id="brakeMetal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f1f5f9" />
                      <stop offset="45%" stopColor="#cbd5e1" />
                      <stop offset="100%" stopColor="#64748b" />
                    </linearGradient>
                  </defs>
                  <rect
                    x="3"
                    y="3"
                    width="106"
                    height="72"
                    rx="12"
                    fill="url(#brakeMetal)"
                    stroke="#e2e8f0"
                    strokeWidth="3"
                  />
                  <rect
                    x="8"
                    y="8"
                    width="96"
                    height="62"
                    rx="8"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="2"
                  />
                  {/* 2 baris lubang bulat anti-selip */}
                  {[24, 45, 67, 88].map((cx) => (
                    <g key={cx}>
                      <circle cx={cx} cy="20" r="4.2" fill="#1e293b" />
                      <circle cx={cx} cy="34" r="4.2" fill="#1e293b" />
                    </g>
                  ))}
                  {/* Garis grip diagonal */}
                  {[18, 34, 50, 66, 82].map((x) => (
                    <polygon
                      key={x}
                      points={`${x},64 ${x + 8},45 ${x + 15},45 ${x + 7},64`}
                      fill="#1e293b"
                    />
                  ))}
                </svg>
              </button>
              <span className="mt-0.5 text-[9px] sm:text-[10px] font-extrabold tracking-widest text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                REM
              </span>
            </div>
          </div>

          {/* Kolom Kanan: Pedal GAS Logam Tinggi */}
          <button
            type="button"
            aria-label="Pedal Gas"
            onPointerDown={(e) => handleControlDown('throttle', e)}
            onPointerUp={(e) => handleControlUp('throttle', e)}
            onPointerCancel={(e) => handleControlUp('throttle', e)}
            className={`mb-2 block transition-transform touch-none ${
              pressed.throttle ? 'scale-95 translate-y-1 brightness-95' : 'hover:brightness-105'
            }`}
          >
            <svg
              viewBox="0 0 82 154"
              className={
                isNarrow
                  ? 'h-[104px] w-[56px]'
                  : isCompact
                    ? 'h-[120px] w-[64px]'
                    : 'h-[140px] w-[74px]'
              }
            >
              <defs>
                <linearGradient id="gasMetal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="48%" stopColor="#cbd5e1" />
                  <stop offset="100%" stopColor="#64748b" />
                </linearGradient>
              </defs>
              {/* Bentuk pedal gas tinggi membulat */}
              <path
                d="M14 6 C14 3, 68 3, 68 12 L76 138 C76 146, 68 150, 41 150 C14 150, 6 146, 6 138 L10 14 C10 9, 12 6, 14 6 Z"
                fill="url(#gasMetal)"
                stroke="#f1f5f9"
                strokeWidth="3"
              />
              <path
                d="M17 12 L65 14 L71 137 C71 142, 64 145, 41 145 C18 145, 11 142, 11 137 Z"
                fill="none"
                stroke="#475569"
                strokeWidth="1.8"
              />
              {/* 6 lubang bulat atas */}
              {[28, 42, 56].map((cx) => (
                <g key={cx}>
                  <circle cx={cx} cy="25" r="3.8" fill="#1e293b" />
                  <circle cx={cx} cy="40" r="3.8" fill="#1e293b" />
                </g>
              ))}
              {/* Garis tepi lubang atas */}
              <circle cx="42" cy="54" r="3.8" fill="#1e293b" />

              {/* Label GAS di tengah pedal */}
              <text
                x="41"
                y="84"
                textAnchor="middle"
                fill="#0f172a"
                fontSize="16"
                fontWeight="800"
                letterSpacing="1.5"
              >
                GAS
              </text>

              {/* 4 garis grip miring di bagian bawah */}
              {[96, 108, 120, 132].map((y) => (
                <polygon
                  key={y}
                  points={`18,${y + 8} 64,${y - 4} 64,${y + 2} 18,${y + 14}`}
                  fill="#1e293b"
                />
              ))}
            </svg>
          </button>
        </div>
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
              Total Waktu:{' '}
              <span className="font-mono-tech text-white">{formatLapTime(telemetry.totalRaceTimeMs)}</span>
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
