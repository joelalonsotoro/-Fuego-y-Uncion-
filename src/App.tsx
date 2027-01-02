import { useCallback, useEffect, useState } from 'react';
import {
  AdminAccessGate,
  isAdminSessionUnlocked,
  setAdminSessionUnlocked,
} from './components/AdminAccessGate';
import { AmbientBackground } from './components/AmbientBackground';
import { BottomNav } from './components/BottomNav';
import { EventModal } from './components/EventModal';
import { GlassHeader } from './components/GlassHeader';
import { RippleListener } from './components/RippleListener';
import { useChurchStore } from './data/store';
import { AdminPage } from './pages/AdminPage';
import { CultosPage } from './pages/CultosPage';
import { EventosPage } from './pages/EventosPage';
import { InicioPage } from './pages/InicioPage';
import type { EventoItem, RouteKey } from './types';

function readRouteFromHash(): RouteKey {
  if (typeof window === 'undefined') return 'inicio';
  const hash = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  if (hash === 'cultos') return 'cultos';
  if (hash === 'eventos') return 'eventos';
  if (hash === 'administrador' || hash === 'admin') return 'administrador';
  return 'inicio';
}

export default function App() {
  const [route, setRoute] = useState<RouteKey>(() => readRouteFromHash());
  const [selectedEvento, setSelectedEvento] = useState<EventoItem | null>(null);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState<number>(0);
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => isAdminSessionUnlocked());
  const {
    store,
    addCulto,
    updateCulto,
    deleteCulto,
    addEvento,
    updateEvento,
    deleteEvento,
    restoreSectionDefaults,
    replaceStore,
    reloadFromRemote,
  } = useChurchStore();

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback((next: RouteKey) => {
    setRoute(next);
    if (typeof window !== 'undefined') {
      const nextHash = `#${next}`;
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenEvento = useCallback((evento: EventoItem, initialIndex = 0) => {
    setSelectedEvento(evento);
    setSelectedMediaIndex(initialIndex);
  }, []);

  const handleCloseEvento = useCallback(() => {
    setSelectedEvento(null);
    setSelectedMediaIndex(0);
  }, []);

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-[#08091A] text-[#F2F4FF]">
      <AmbientBackground />
      <RippleListener />

      <GlassHeader activeRoute={route} onNavigate={handleNavigate} />

      <main
        className={`relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pt-5 sm:px-6 md:px-8 md:pt-8 md:pb-14 ${
          route === 'administrador' ? 'pb-12' : 'pb-28'
        }`}
      >
        {route === 'inicio' && (
          <InicioPage
            cultos={store.cultos}
            eventos={store.eventos}
            onNavigate={handleNavigate}
            onSelectEvento={handleOpenEvento}
          />
        )}

        {route === 'cultos' && (
          <CultosPage cultos={store.cultos} onNavigate={handleNavigate} />
        )}

        {route === 'eventos' && (
          <EventosPage
            eventos={store.eventos}
            onSelectEvento={handleOpenEvento}
          />
        )}

        {route === 'administrador' &&
          (adminUnlocked ? (
            <AdminPage
              store={store}
              cultos={store.cultos}
              eventos={store.eventos}
              onAddCulto={addCulto}
              onUpdateCulto={updateCulto}
              onDeleteCulto={deleteCulto}
              onAddEvento={addEvento}
              onUpdateEvento={updateEvento}
              onDeleteEvento={deleteEvento}
              onRestoreSectionDefaults={restoreSectionDefaults}
              onReplaceStore={replaceStore}
              onReloadFromRemote={reloadFromRemote}
              onLock={() => {
                setAdminSessionUnlocked(false);
                setAdminUnlocked(false);
                handleNavigate('inicio');
              }}
            />
          ) : (
            <AdminAccessGate
              onUnlock={() => setAdminUnlocked(true)}
              onCancel={() => handleNavigate('inicio')}
            />
          ))}
      </main>

      <footer className="relative z-10 mx-auto hidden w-full max-w-6xl border-t border-[#2D3366]/45 px-8 py-6 text-xs text-[#7E84B3] md:flex md:items-center md:justify-between">
        <span>Fuego y Unción</span>
        <span>Cultos: Martes y Jueves 8:00 PM · Domingo 9:30 AM</span>
      </footer>

      <BottomNav activeRoute={route} onNavigate={handleNavigate} />

      <EventModal
        evento={selectedEvento}
        initialMediaIndex={selectedMediaIndex}
        onClose={handleCloseEvento}
      />
    </div>
  );
}
