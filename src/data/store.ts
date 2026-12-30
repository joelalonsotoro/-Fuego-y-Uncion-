import { useCallback, useEffect, useState } from 'react';
import type { AppStoreData, CultoItem, EventoCategoria, EventoItem, MediaEntry } from '../types';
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

const BUNDLED_ASSET_VALUES = new Set<string>([
  ASSETS.logo,
  ASSETS.fotos,
  ASSETS.videos,
  ASSETS.cumpleanos,
]);

function inferMediaType(src: string): 'image' | 'video' {
  const lower = src.toLowerCase();
  if (lower.startsWith('data:video/')) return 'video';
  const clean = lower.split('?')[0].split('#')[0];
  if (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v') ||
    clean.endsWith('.ogv')
  ) {
    return 'video';
  }
  return 'image';
}

function normalizeMediaSrc(evento: EventoItem): EventoItem {
  const next: EventoItem = { ...evento };
  if (next.mediaSrc && next.mediaSrc.startsWith('https://lh3.googleusercontent.com/aida/')) {
    next.mediaSrc = ASSETS[next.categoria] ?? ASSETS.fotos;
  }
  if (Array.isArray(next.mediaItems)) {
    next.mediaItems = next.mediaItems
      .filter((item) => item && typeof item.src === 'string' && item.src.trim().length > 0)
      .map((item) => {
        const src = item.src.startsWith('https://lh3.googleusercontent.com/aida/')
          ? ASSETS[next.categoria] ?? ASSETS.fotos
          : item.src;
        return {
          ...item,
          src,
          type: item.type || inferMediaType(src),
        };
      });
  }
  return next;
}

export function getEventoMediaList(evento: EventoItem): MediaEntry[] {
  if (Array.isArray(evento.mediaItems) && evento.mediaItems.length > 0) {
    return evento.mediaItems.map((item) => ({
      src: item.src,
      name: item.name,
      type: item.type || inferMediaType(item.src),
    }));
  }
  if (evento.mediaSrc) {
    return [
      {
        src: evento.mediaSrc,
        name: evento.mediaName,
        type: inferMediaType(evento.mediaSrc),
      },
    ];
  }
  return [
    {
      src: getFallbackMedia(evento.categoria),
      type: evento.categoria === 'videos' ? 'video' : 'image',
    },
  ];
}

function isValidStoreShape(value: unknown): value is AppStoreData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppStoreData>;
  return Array.isArray(candidate.cultos) && Array.isArray(candidate.eventos);
}

export function buildPortableDatabaseJson(store: AppStoreData): AppStoreData {
  return {
    updatedAt: new Date().toISOString(),
    cultos: store.cultos.map((c) => {
      const links = getItemLinks(c);
      return {
        ...c,
        partes: Array.isArray(c.partes) ? c.partes.map((p) => ({ ...p })) : [],
        mediaLink: links[0] || '',
        ...(links.length > 0 ? { mediaLinks: links } : {}),
      };
    }),
    eventos: store.eventos.map((e) => {
      const isBundledDefault = Boolean(e.mediaSrc && BUNDLED_ASSET_VALUES.has(e.mediaSrc));
      const links = getItemLinks(e);
      const cleanMediaItems = Array.isArray(e.mediaItems)
        ? e.mediaItems
            .filter((item) => item && typeof item.src === 'string' && !BUNDLED_ASSET_VALUES.has(item.src))
            .map((item) => ({
              src: item.src,
              name: item.name,
              type: item.type || inferMediaType(item.src),
            }))
        : undefined;
      return {
        ...e,
        // Keep data URLs, ./media/ paths, and custom external URLs; clear Vite-hashed default paths
        mediaSrc: isBundledDefault ? '' : e.mediaSrc || '',
        mediaLink: links[0] || '',
        ...(links.length > 0 ? { mediaLinks: links } : {}),
        ...(cleanMediaItems && cleanMediaItems.length > 0 ? { mediaItems: cleanMediaItems } : {}),
      };
    }),
  };
}

export function downloadDatabaseJson(store: AppStoreData): void {
  const payload = buildPortableDatabaseJson(store);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'data.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseDatabaseJson(rawText: string): { ok: true; data: AppStoreData } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!isValidStoreShape(parsed)) {
      return {
        ok: false,
        error: 'El archivo JSON debe contener las listas "cultos" y "eventos".',
      };
    }
    return {
      ok: true,
      data: {
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        cultos: parsed.cultos as CultoItem[],
        eventos: (parsed.eventos as EventoItem[]).map(normalizeMediaSrc),
      },
    };
  } catch {
    return {
      ok: false,
      error: 'No se pudo leer el archivo. Verifica que sea un JSON válido.',
    };
  }
}

export function loadStore(): AppStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return cloneDefaultStore();
    }
    const parsed = JSON.parse(raw) as unknown;
    if (isValidStoreShape(parsed)) {
      return {
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
        cultos: parsed.cultos as CultoItem[],
        eventos: (parsed.eventos as EventoItem[]).map(normalizeMediaSrc),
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

export function getItemLinks(item: { mediaLink?: string; mediaLinks?: string[] }): string[] {
  const rawList =
    Array.isArray(item.mediaLinks) && item.mediaLinks.length > 0
      ? item.mediaLinks
      : item.mediaLink
      ? [item.mediaLink]
      : [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of rawList) {
    if (typeof raw !== 'string') continue;
    const safe = getSafeExternalUrl(raw);
    if (safe && !seen.has(safe)) {
      seen.add(safe);
      result.push(safe);
    }
  }
  return result;
}

function parseTimestamp(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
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

  // Load latest published database from ./data.json in the GitHub Pages repo
  useEffect(() => {
    let cancelled = false;

    const syncRemoteDatabase = async () => {
      try {
        const res = await fetch('./data.json', { cache: 'no-store' });
        if (!res.ok) return;
        const remote = (await res.json()) as unknown;
        if (cancelled || !isValidStoreShape(remote)) return;

        const hasLocal = Boolean(window.localStorage.getItem(STORAGE_KEY));
        const localCurrent = loadStore();
        const remoteTime = parseTimestamp(remote.updatedAt);
        const localTime = parseTimestamp(localCurrent.updatedAt);

        // Apply remote data.json if there are no local edits yet or if the repo file is newer
        if (!hasLocal || remoteTime > localTime) {
          const next: AppStoreData = {
            updatedAt: typeof remote.updatedAt === 'string' ? remote.updatedAt : undefined,
            cultos: remote.cultos,
            eventos: remote.eventos.map(normalizeMediaSrc),
          };
          saveStore(next);
          if (!cancelled) {
            setStore(next);
          }
        }
      } catch {
        // Offline or unavailable: keep local/default store silently
      }
    };

    void syncRemoteDatabase();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((next: AppStoreData, stamp = true): { ok: boolean; error?: string } => {
    const payload: AppStoreData = stamp
      ? { ...next, updatedAt: new Date().toISOString() }
      : next;
    const result = saveStore(payload);
    if (result.ok) {
      setStore(payload);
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

  const replaceStore = useCallback(
    (next: AppStoreData) => {
      return persist(next, true);
    },
    [persist]
  );

  const reloadFromRemote = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('./data.json', { cache: 'no-store' });
      if (!res.ok) {
        return { ok: false, error: 'No se encontró data.json en el servidor.' };
      }
      const remote = (await res.json()) as unknown;
      if (!isValidStoreShape(remote)) {
        return { ok: false, error: 'El archivo data.json remoto no tiene un formato válido.' };
      }
      const next: AppStoreData = {
        updatedAt: typeof remote.updatedAt === 'string' ? remote.updatedAt : undefined,
        cultos: remote.cultos,
        eventos: remote.eventos.map(normalizeMediaSrc),
      };
      const saved = persist(next, false);
      return saved.ok ? { ok: true } : saved;
    } catch {
      return { ok: false, error: 'No se pudo conectar con data.json.' };
    }
  }, [persist]);

  return {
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
  };
}
