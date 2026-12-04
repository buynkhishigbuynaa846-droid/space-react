import React from 'react';
import { RotateCcw, Eye, EyeOff, Languages } from 'lucide-react';
import { BODIES } from '../data/bodies';

const SPEED_OPTIONS = [0.5, 1, 2.5];

export default function HudOverlay({
  lang,
  onToggleLang,
  showOrbits,
  onToggleOrbits,
  timeScale,
  onChangeTimeScale,
  onResetCamera,
  selectedId,
  hoveredId,
  onSelectBody,
  onHoverBody,
}) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-[#090d16]/75 px-3.5 py-2 backdrop-blur-xl">
          <h1 className="text-xs font-semibold tracking-wider text-white sm:text-sm">
            {lang === 'mn'
              ? 'НАРНЫ АЙМАГ • АЖИГЛАЛТЫН 3D'
              : 'SOLAR SYSTEM • 3D OBSERVATORY'}
          </h1>
          <p className="text-[11px] text-slate-300/80">
            {lang === 'mn'
              ? 'Чирж өнцөг соль • Дарж төвлөр • Ойртоод scroll-оор эргүүл'
              : 'Drag to orbit • Click to focus • Scroll to spin on close-up'}
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center rounded-xl border border-white/15 bg-[#090d16]/75 p-1 text-xs backdrop-blur-xl">
            {SPEED_OPTIONS.map((spd) => {
              const active = timeScale === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeTimeScale(spd)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border border-sky-300/35 bg-sky-400/25 text-sky-200'
                      : 'border border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleOrbits}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#090d16]/75 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-xl transition hover:border-white/30 hover:text-white"
          >
            {showOrbits ? (
              <Eye className="h-3.5 w-3.5 text-sky-300" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-slate-400" />
            )}
            <span>{lang === 'mn' ? 'Тойрог зам' : 'Orbits'}</span>
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#090d16]/75 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-xl transition hover:border-white/30 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 backdrop-blur-xl transition hover:bg-sky-500/25"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{lang === 'mn' ? 'MN / EN' : 'EN / MN'}</span>
          </button>
        </div>
      </header>

      <nav
        aria-label={lang === 'mn' ? 'Гаригууд' : 'Celestial Bodies'}
        className="pointer-events-auto mx-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/15 bg-[#090d16]/80 px-2.5 py-2 backdrop-blur-xl"
      >
        {BODIES.map((body) => {
          const isSelected = selectedId === body.id;
          const isHovered = hoveredId === body.id;

          return (
            <button
              key={body.id}
              type="button"
              onClick={() => onSelectBody(body.id)}
              onMouseEnter={() => onHoverBody(body.id)}
              onMouseLeave={() => onHoverBody(null)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                isSelected
                  ? 'border border-white/35 bg-white/20 text-white'
                  : isHovered
                  ? 'border border-white/20 bg-white/10 text-white'
                  : 'border border-transparent text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: body.accent }}
              />
              <span>{body.name[lang]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}