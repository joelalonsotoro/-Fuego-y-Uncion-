export type RouteKey = 'inicio' | 'cultos' | 'eventos' | 'administrador';

export type EventoCategoria = 'fotos' | 'videos' | 'cumpleanos';

export type AdminSection = 'cultos' | EventoCategoria;

export type EventoFilter = 'todas' | EventoCategoria;

export interface ParteCulto {
  nombre: string;
  rol: string;
}

export interface CultoItem {
  id: string;
  nombre: string;
  fecha: string;
  hora: string;
  partes: ParteCulto[];
  mediaSrc?: string;
  mediaName?: string;
  mediaLink?: string;
  mediaLinks?: string[];
}

export interface MediaEntry {
  src: string;
  name?: string;
  type?: 'image' | 'video';
}

export interface EventoItem {
  id: string;
  categoria: EventoCategoria;
  titulo: string;
  fecha: string;
  descripcion: string;
  mediaSrc?: string;
  mediaName?: string;
  mediaLink?: string;
  mediaLinks?: string[];
  mediaItems?: MediaEntry[];
}

export interface AppStoreData {
  cultos: CultoItem[];
  eventos: EventoItem[];
  updatedAt?: string;
}
