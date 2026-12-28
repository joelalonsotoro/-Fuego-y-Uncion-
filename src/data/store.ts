import { useCallback, useEffect, useState } from 'react';
import type { AppStoreData, CultoItem, EventoCategoria, EventoItem } from '../types';
import churchLogo from '../assets/images/church_logo_1798497074698.jpg';
import eventoFotosImg from '../assets/images/evento_fotos_1798497076177.jpg';
import eventoVideoImg from '../assets/images/evento_video_1798497076896.jpg';
import eventoCumpleanosImg from '../assets/images/evento_cumpleanos_1798497077907.jpg';

export const STORAGE_KEY = 'fuego_uncion_data_v1';

export const ASSETS = {
  logo: churchLogo,
  fotos: eventoFotosImg,
  videos: eventoVideoImg,
  cumpleanos: eventoCumpleanosImg,
} as const;

export const CATEGORY_LABELS: Record<EventoCategoria, string> = {
  fotos: 'Fotos',
  videos: 'Videos',
  cumpleanos: 'Cumpleaños',
};

export const WEEKLY_SCHEDULES = [
  { day: 'Martes', time: '8:00 PM' },
  { day: 'Jueves', time: '8:00 PM' },
  { day: 'Domingo', time: '9:30 AM' },
] as const;

export const DEFAULT_STORE: AppStoreData = {
  cultos: [
    {
      id: 'c1',
      nombre: 'Culto de Oración',
      fecha: 'Martes, 29 dic',
      hora: '8:00 PM',
      partes: [
        { nombre: 'Hna. Laura Méndez', rol: 'Dirección' },
        { nombre: 'Ministerio Emmanuel', rol: 'Alabanza' },
        { nombre: 'Hno. Carlos Rivera', rol: 'Oración inicial' },
        { nombre: 'Ptr. David Morales', rol: 'Palabra' },
      ],
    },
    {
      id: 'c2',
      nombre: 'Culto de Enseñanza',
      fecha: 'Jueves, 31 dic',
      hora: '8:00 PM',
      partes: [
        { nombre: 'Hno. Mateo Torres', rol: 'Dirección' },
        { nombre: 'Sofía Vargas', rol: 'Alabanza' },
        { nombre: 'Hna. Elena Cruz', rol: 'Lectura bíblica' },
        { nombre: 'Ptra. Marta Morales', rol: 'Enseñanza' },
      ],
    },
    {
      id: 'c3',
      nombre: 'Culto Dominical',
      fecha: 'Domingo, 3 ene',
      hora: '9:30 AM',
      partes: [
        { nombre: 'Hno. Andrés Navarro', rol: 'Dirección' },
        { nombre: 'Coro Fuego y Unción', rol: 'Alabanza' },
        { nombre: 'Hna. Lucía Peña', rol: 'Ofrendas' },
        { nombre: 'Ptr. David Morales', rol: 'Predicación' },
      ],
    },
  ],
  eventos: [
    {
      id: 'e1',
      categoria: 'fotos',
      titulo: 'Galería: Noche de Adoración',
      fecha: '27 dic 2026',
      descripcion:
        'Revive los momentos más especiales de nuestro último encuentro en el templo junto a toda la congregación.',
      mediaSrc: ASSETS.fotos,
      mediaLink: '',
    },
    {
      id: 'e2',
      categoria: 'videos',
      titulo: 'Resumen: Culto de Nochebuena',
      fecha: '24 dic 2026',
      descripcion:
        'Mira el mensaje completo y los cantos especiales de nuestra celebración navideña en familia.',
      mediaSrc: ASSETS.videos,
      mediaLink: '',
    },
    {
      id: 'e3',
      categoria: 'cumpleanos',
      titulo: 'Cumpleaños de esta semana',
      fecha: '28 dic 2026',
      descripcion:
        'Celebramos con alegría la vida de Hna. Sofía Vargas (29 dic) y Hno. Mateo Torres (2 ene). ¡Dios los bendiga!',
      mediaSrc: ASSETS.cumpleanos,
      mediaLink: '',
    },
  ],
};

function cloneDefaultStore(): AppStoreData {
  return {
    cultos: DEFAULT_STORE.cultos.map((c) => ({
      ...c,
      partes: c.partes.map((p) => ({ ...p })),
    })),
    eventos: DEFAULT_STORE.eventos.map((e) => ({ ...e })),
  };
}

function normalizeLegacyMediaSrc(evento: EventoItem): EventoItem {
  if (!evento.mediaSrc) {
    return evento;
  }
  // If previously persisted data contains old hotlinked Google URLs, replace with reliable local assets
  if (evento.mediaSrc.startsWith('https://lh3.googleusercontent.com/aida/')) {
    return {
      ...evento,
      mediaSrc: ASSETS[evento.categoria] ?? ASSETS.fotos,
    };
  }
  return evento;
}

export function loadStore(): AppStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = cloneDefaultStore();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<AppStoreData>;
    if (parsed && Array.isArray(parsed.cultos) && Array.isArray(parsed.eventos)) {
      return {
        cultos: parsed.cultos as CultoItem[],
        eventos: (parsed.eventos as EventoItem[]).map(normalizeLegacyMediaSrc),
      };
    }
  } catch {
    // Fallback cleanly to seeded defaults when storage is unavailable
  }
  return cloneDefaultStore();
}

export function saveStore(data: AppStoreData): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'El archivo es demasiado grande para guardarse en este navegador. Prueba con una imagen más pequeña o un enlace.',
    };
  }
}

export function getFallbackMedia(categoria: EventoCategoria): string {
  return ASSETS[categoria] ?? ASSETS.fotos;
}

export function getSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function useChurchStore() {
  const [store, setStore] = useState<AppStoreData>(() => loadStore());

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setStore(loadStore());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = useCallback((next: AppStoreData): { ok: boolean; error?: string } => {
    const result = saveStore(next);
    if (result.ok) {
      setStore(next);
    }
    return result;
  }, []);

  const addCulto = useCallback(
    (item: CultoItem) => {
      return persist({
        ...store,
        cultos: [item, ...store.cultos],
      });
    },
    [persist, store]
  );

  const updateCulto = useCallback(
    (item: CultoItem) => {
      return persist({
        ...store,
        cultos: store.cultos.map((c) => (c.id === item.id ? item : c)),
      });
    },
    [persist, store]
  );

  const deleteCulto = useCallback(
    (id: string) => {
      return persist({
        ...store,
        cultos: store.cultos.filter((c) => c.id !== id),
      });
    },
    [persist, store]
  );

  const addEvento = useCallback(
    (item: EventoItem) => {
      return persist({
        ...store,
        eventos: [item, ...store.eventos],
      });
    },
    [persist, store]
  );

  const updateEvento = useCallback(
    (item: EventoItem) => {
      return persist({
        ...store,
        eventos: store.eventos.map((e) => (e.id === item.id ? item : e)),
      });
    },
    [persist, store]
  );

  const deleteEvento = useCallback(
    (id: string) => {
      return persist({
        ...store,
        eventos: store.eventos.filter((e) => e.id !== id),
      });
    },
    [persist, store]
  );

  const restoreSectionDefaults = useCallback(
    (section: 'cultos' | EventoCategoria) => {
      if (section === 'cultos') {
        return persist({
          ...store,
          cultos: cloneDefaultStore().cultos,
        });
      }
      const defaultItems = cloneDefaultStore().eventos.filter((e) => e.categoria === section);
      const otherItems = store.eventos.filter((e) => e.categoria !== section);
      return persist({
        ...store,
        eventos: [...defaultItems, ...otherItems],
      });
    },
    [persist, store]
  );

  return {
    store,
    addCulto,
    updateCulto,
    deleteCulto,
    addEvento,
    updateEvento,
    deleteEvento,
    restoreSectionDefaults,
  };
}
