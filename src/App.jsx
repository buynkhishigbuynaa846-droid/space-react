import React, { useCallback, useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import SolarSystemCanvas from './components/SolarSystemCanvas';
import HudOverlay from './components/HudOverlay';
import PlanetInfoCard from './components/PlanetInfoCard';
import { BODIES } from './data/bodies';

export default function App() {
  const [lang, setLang] = useState('mn');
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [showOrbits, setShowOrbits] = useState(true);
  const [timeScale, setTimeScale] = useState(1);
  const [resetSignal, setResetSignal] = useState(0);

  const handleToggleLang = useCallback(() => {
    setLang((prev) => (prev === 'mn' ? 'en' : 'mn'));
  }, []);

  const handleToggleOrbits = useCallback(() => {
    setShowOrbits((prev) => !prev);
  }, []);

  const handleResetCamera = useCallback(() => {
    setSelectedId(null);
    setHoveredId(null);
    setResetSignal((n) => n + 1);
  }, []);

  const handleCloseCard = useCallback(() => {
    setSelectedId(null);
  }, []);

  const selectedBody = BODIES.find((b) => b.id === selectedId) || null;

  return (
    <ErrorBoundary>
      <main className="relative h-screen w-screen overflow-hidden bg-[#03050a] text-slate-100">
        <SolarSystemCanvas
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelectBody={setSelectedId}
          onHoverBody={setHoveredId}
          showOrbits={showOrbits}
          timeScale={timeScale}
          resetSignal={resetSignal}
        />

        <HudOverlay
          lang={lang}
          onToggleLang={handleToggleLang}
          showOrbits={showOrbits}
          onToggleOrbits={handleToggleOrbits}
          timeScale={timeScale}
          onChangeTimeScale={setTimeScale}
          onResetCamera={handleResetCamera}
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelectBody={setSelectedId}
          onHoverBody={setHoveredId}
        />

        <PlanetInfoCard
          body={selectedBody}
          lang={lang}
          onClose={handleCloseCard}
        />
      </main>
    </ErrorBoundary>
  );
}