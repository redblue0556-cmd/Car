import { useEffect, useRef, useState } from 'react';

interface LoadingScreenProps {
  onComplete: () => void;
}

const STATUS_MESSAGES = [
  'Menginisialisasi kota…',
  'Memuat kendaraan…',
  'Menyiapkan sistem cuaca…',
  'Mengkalibrasi refleksi air Water.js…',
];

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const start = performance.now();
    const duration = 2000;
    let raf = 0;
    let doneTimeout = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);

      if (elapsed < duration) {
        raf = requestAnimationFrame(tick);
      } else {
        setFadingOut(true);
        doneTimeout = window.setTimeout(() => {
          onCompleteRef.current();
        }, 520);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(doneTimeout);
    };
  }, []);

  const statusIdx = Math.min(
    STATUS_MESSAGES.length - 1,
    Math.floor((progress / 100) * STATUS_MESSAGES.length)
  );

  return (
    <div
      className={`absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#070A10] transition-opacity duration-500 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Foto realistis jalan kota senja dengan efek lensa halus sedikit buram */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src="./src/assets/images/loading_dusk_city_1795844303508.jpg"
          alt="Jalan kota metropolitan saat senja"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover scale-105 blur-[2.5px] opacity-65"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(10,14,24,0.35) 0%, rgba(7,10,16,0.88) 78%, rgba(5,7,12,0.98) 100%)',
          }}
        />
      </div>

      {/* Konten Utama Layar Pemuatan */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center px-6 text-center">
        <p className="mb-2 text-[10px] sm:text-xs font-medium tracking-[0.26em] text-amber-300/85">
          THREE.JS · WATER.JS · REALTIME 3D
        </p>

        <h1 className="font-display title-silver-shimmer flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xl font-normal tracking-[0.22em] sm:text-3xl sm:tracking-[0.28em] md:text-[2.45rem]">
          <span className="whitespace-nowrap">CITY RACING</span>
          <span className="inline">—</span>
          <span className="whitespace-nowrap">REALISTIC MASTER</span>
        </h1>

        <p className="mt-3 text-xs font-normal tracking-wide text-slate-300/90 sm:text-base">
          Pengalaman berkendara seolah di dunia nyata
        </p>

        {/* Bar Pemuatan Ramping Biru Keemasan */}
        <div className="mt-6 sm:mt-10 w-full max-w-md">
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/12">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-400 to-amber-300 transition-[width] duration-75 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-300/90">
            <span className="tracking-wide text-slate-300">{STATUS_MESSAGES[statusIdx]}</span>
            <span className="font-mono-tech font-medium text-amber-200">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
