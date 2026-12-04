import React from 'react';
import { X, Orbit, Thermometer, Clock, Sparkles, Satellite } from 'lucide-react';

export default function PlanetInfoCard({ body, lang, onClose }) {
  if (!body) return null;

  const labels = {
    close: lang === 'mn' ? 'Хаах' : 'Close',
    orbit: lang === 'mn' ? 'Зай' : 'Distance',
    temp: lang === 'mn' ? 'Температур' : 'Temperature',
    period: lang === 'mn' ? 'Хугацаа' : 'Period',
    feature: lang === 'mn' ? 'Онцлог' : 'Characteristics',
    obs: lang === 'mn' ? 'Ажиглалт' : 'Orbital Observation',
    moons: lang === 'mn' ? 'Дагуулууд' : 'Moons',
  };

  return (
    <aside
      aria-label={body.name[lang]}
      className="pointer-events-auto fixed bottom-24 right-4 z-20 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-white/15 bg-[#090d16]/80 p-4 text-slate-100 shadow-2xl backdrop-blur-xl transition-all duration-300 sm:bottom-24 sm:right-6"
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: body.accent }}
            />
            <h2 className="text-base font-semibold tracking-tight text-white">
              {body.name[lang]}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-300/85">{body.subtitle[lang]}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:border-white/25 hover:bg-white/15 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl border border-white/10 bg-white/5 p-2">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Orbit className="h-3 w-3 text-sky-300" />
            <span>{labels.orbit}</span>
          </div>
          <p className="mt-1 font-medium text-slate-100">{body.stats.distance[lang]}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-2">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Thermometer className="h-3 w-3 text-amber-300" />
            <span>{labels.temp}</span>
          </div>
          <p className="mt-1 font-medium text-slate-100">{body.stats.temp[lang]}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-2">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Clock className="h-3 w-3 text-emerald-300" />
            <span>{labels.period}</span>
          </div>
          <p className="mt-1 font-medium text-slate-100">{body.stats.period[lang]}</p>
        </div>
      </div>

      <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-200/90">
        <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-amber-200/90">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{labels.feature}</span>
          </div>
          <p>{body.feature[lang]}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-sky-200/90">
            <Satellite className="h-3.5 w-3.5" />
            <span>{labels.obs}</span>
          </div>
          <p>{body.observation[lang]}</p>
        </div>
      </div>

      {body.moons?.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300">
          <span className="text-slate-400">{labels.moons}:</span>
          {body.moons.map((m) => (
            <span
              key={m.name.en}
              className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5"
            >
              {m.name[lang]}
            </span>
          ))}
        </div>
      )}
    </aside>
  );
}