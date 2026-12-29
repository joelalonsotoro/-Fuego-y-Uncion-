import { useRef, useState } from 'react';
import { Lock, Pencil, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { GitHubSyncCard } from '../components/GitHubSyncCard';
import {
  DEFAULT_STORE,
  downloadDatabaseJson,
  getSafeExternalUrl,
  parseDatabaseJson,
} from '../data/store';
import {
  MAX_GITHUB_FILE_BYTES,
  MAX_LOCAL_FILE_BYTES,
  clearGitHubConfig,
  commitDataJsonToGitHub,
  loadGitHubConfig,
  uploadMediaToGitHub,
  type GitHubConfig,
} from '../services/githubSync';
import type {
  AdminSection,
  AppStoreData,
  CultoItem,
  EventoCategoria,
  EventoItem,
  ParteCulto,
} from '../types';

interface AdminPageProps {
  store: AppStoreData;
  cultos: CultoItem[];
  eventos: EventoItem[];
  onAddCulto: (item: CultoItem) => { ok: boolean; error?: string };
  onUpdateCulto: (item: CultoItem) => { ok: boolean; error?: string };
  onDeleteCulto: (id: string) => { ok: boolean; error?: string };
  onAddEvento: (item: EventoItem) => { ok: boolean; error?: string };
  onUpdateEvento: (item: EventoItem) => { ok: boolean; error?: string };
  onDeleteEvento: (id: string) => { ok: boolean; error?: string };
  onRestoreSectionDefaults: (section: AdminSection) => { ok: boolean; error?: string };
  onReplaceStore: (next: AppStoreData) => { ok: boolean; error?: string };
  onReloadFromRemote: () => Promise<{ ok: boolean; error?: string }>;
  onLock?: () => void;
}

const SECTION_TABS: { key: AdminSection; label: string }[] = [
  { key: 'cultos', label: 'Cultos' },
  { key: 'fotos', label: 'Fotos' },
  { key: 'videos', label: 'Videos' },
  { key: 'cumpleanos', label: 'Cumpleaños' },
];

const SECTION_CONFIG: Record<
  AdminSection,
  {
    heading: string;
    editHeading: string;
    titleLabel: string;
    titlePlaceholder: string;
    datePlaceholder: string;
    showHora: boolean;
    detailLabel: string;
    detailPlaceholder: string;
    buttonText: string;
    updateText: string;
  }
> = {
  cultos: {
    heading: 'Publicar nuevo culto',
    editHeading: 'Editar culto',
    titleLabel: 'Nombre del culto',
    titlePlaceholder: 'Ej. Culto de Oración',
    datePlaceholder: 'Ej. Martes, 5 ene',
    showHora: true,
    detailLabel: 'Personas con parte y rol',
    detailPlaceholder: '',
    buttonText: 'Publicar culto',
    updateText: 'Guardar cambios',
  },
  fotos: {
    heading: 'Publicar galería de fotos',
    editHeading: 'Editar galería de fotos',
    titleLabel: 'Título de publicación',
    titlePlaceholder: 'Ej. Galería: Vigilia de Año Nuevo',
    datePlaceholder: 'Ej. 1 ene 2027',
    showHora: false,
    detailLabel: 'Descripción',
    detailPlaceholder: 'Describe brevemente las fotos de este evento...',
    buttonText: 'Publicar fotos',
    updateText: 'Guardar cambios',
  },
  videos: {
    heading: 'Publicar video',
    editHeading: 'Editar video',
    titleLabel: 'Título de publicación',
    titlePlaceholder: 'Ej. Predicación del Domingo',
    datePlaceholder: 'Ej. 3 ene 2027',
    showHora: false,
    detailLabel: 'Descripción',
    detailPlaceholder: 'Describe el mensaje o momento del video...',
    buttonText: 'Publicar video',
    updateText: 'Guardar cambios',
  },
  cumpleanos: {
    heading: 'Publicar cumpleaños',
    editHeading: 'Editar cumpleaños',
    titleLabel: 'Título de publicación',
    titlePlaceholder: 'Ej. Cumpleaños de enero',
    datePlaceholder: 'Ej. 4 ene 2027',
    showHora: false,
    detailLabel: 'Descripción',
    detailPlaceholder: 'Nombres y fechas de quienes celebran esta semana...',
    buttonText: 'Publicar cumpleaños',
    updateText: 'Guardar cambios',
  },
};

export function AdminPage({
  store,
  cultos,
  eventos,
  onAddCulto,
  onUpdateCulto,
  onDeleteCulto,
  onAddEvento,
  onUpdateEvento,
  onDeleteEvento,
  onRestoreSectionDefaults,
  onReplaceStore,
  onReloadFromRemote,
  onLock,
}: AdminPageProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('cultos');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [detalle, setDetalle] = useState('');
  const [partes, setPartes] = useState<ParteCulto[]>([]);
  const [parteNombre, setParteNombre] = useState('');
  const [parteRol, setParteRol] = useState('');

  const [sourceMode, setSourceMode] = useState<'archivo' | 'link'>('archivo');
  const [mediaLink, setMediaLink] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [existingMediaSrc, setExistingMediaSrc] = useState<string>('');
  const [existingMediaName, setExistingMediaName] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('Listo');
  const [statusKind, setStatusKind] = useState<'idle' | 'ok' | 'error'>('idle');
  const [dbFeedback, setDbFeedback] = useState<{ text: string; kind: 'idle' | 'ok' | 'error' }>({
    text: '',
    kind: 'idle',
  });
  const [syncingRemote, setSyncingRemote] = useState(false);
  const [syncingGitHub, setSyncingGitHub] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastCommitUrl, setLastCommitUrl] = useState<string | null>(null);
  const [githubConfig, setGithubConfig] = useState<GitHubConfig | null>(() => loadGitHubConfig());

  const fileInputRef = useRef<HTMLInputElement>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);

  const cfg = SECTION_CONFIG[activeSection];
  const isCultos = activeSection === 'cultos';

  const items = isCultos
    ? cultos
    : eventos.filter((ev) => ev.categoria === activeSection);

  const resetForm = () => {
    setEditingId(null);
    setTitulo('');
    setFecha('');
    setHora('');
    setDetalle('');
    setPartes([]);
    setParteNombre('');
    setParteRol('');
    setMediaLink('');
    setSelectedFile(null);
    setExistingMediaSrc('');
    setExistingMediaName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSectionChange = (section: AdminSection) => {
    setActiveSection(section);
    setConfirmDeleteId(null);
    resetForm();
    setStatusMessage('Listo');
    setStatusKind('idle');
  };

  const handleAddParte = () => {
    const n = parteNombre.trim();
    const r = parteRol.trim();
    if (!n || !r) {
      setStatusMessage('Completa nombre y rol para añadir una parte.');
      setStatusKind('error');
      return;
    }
    setPartes((prev) => [...prev, { nombre: n, rol: r }]);
    setParteNombre('');
    setParteRol('');
    setStatusMessage('Parte añadida');
    setStatusKind('idle');
  };

  const handleRemoveParte = (index: number) => {
    setPartes((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleStartEditCulto = (item: CultoItem) => {
    setEditingId(item.id);
    setTitulo(item.nombre);
    setFecha(item.fecha);
    setHora(item.hora);
    setPartes(item.partes.map((p) => ({ ...p })));
    setMediaLink(item.mediaLink || '');
    setSourceMode(item.mediaLink ? 'link' : 'archivo');
    setExistingMediaSrc(item.mediaSrc || '');
    setExistingMediaName(item.mediaName || '');
    setSelectedFile(null);
    setStatusMessage(`Editando "${item.nombre}"`);
    setStatusKind('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartEditEvento = (item: EventoItem) => {
    setEditingId(item.id);
    setTitulo(item.titulo);
    setFecha(item.fecha);
    setDetalle(item.descripcion);
    setMediaLink(item.mediaLink || '');
    setSourceMode(item.mediaLink ? 'link' : 'archivo');
    setExistingMediaSrc(item.mediaSrc || '');
    setExistingMediaName(item.mediaName || '');
    setSelectedFile(null);
    setStatusMessage(`Editando "${item.titulo}"`);
    setStatusKind('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const syncSnapshotIfConnected = async (
    nextStore: AppStoreData,
    commitMsg: string,
    extraNote?: string
  ) => {
    if (!githubConfig || !githubConfig.autoSync) return;
    setSyncingGitHub(true);
    setLastCommitUrl(null);
    const res = await commitDataJsonToGitHub(githubConfig, nextStore, commitMsg);
    setSyncingGitHub(false);
    if (!res.ok) {
      setDbFeedback({
        text: `Guardado local, pero falló GitHub: ${res.error || 'Error desconocido.'}`,
        kind: 'error',
      });
      return;
    }
    setLastCommitUrl(res.commitUrl || null);
    setDbFeedback({
      text: extraNote
        ? `GitHub actualizado (docs/data.json). ${extraNote}`
        : 'GitHub actualizado automáticamente (docs/data.json).',
      kind: 'ok',
    });
  };

  const commitResult = (result: { ok: boolean; error?: string }, successMsg: string) => {
    if (!result.ok) {
      setStatusMessage(result.error || 'No se pudo guardar el cambio.');
      setStatusKind('error');
      return false;
    }
    resetForm();
    setStatusMessage(successMsg);
    setStatusKind('ok');
    return true;
  };

  const readFileAsDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        resolve(typeof ev.target?.result === 'string' ? ev.target.result : '');
      };
      reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanTitulo = titulo.trim();
    const cleanFecha = fecha.trim();
    const cleanHora = hora.trim();
    const cleanLink = sourceMode === 'link' ? mediaLink.trim() : '';

    if (cleanLink && !getSafeExternalUrl(cleanLink)) {
      setStatusMessage('Ingresa un enlace válido (https:// o http://).');
      setStatusKind('error');
      return;
    }

    if (!cleanTitulo || !cleanFecha) {
      setStatusMessage('Completa el título y la fecha.');
      setStatusKind('error');
      return;
    }

    if (isCultos) {
      const nextPartes = [...partes];
      if (parteNombre.trim() && parteRol.trim()) {
        nextPartes.push({ nombre: parteNombre.trim(), rol: parteRol.trim() });
      }
      if (nextPartes.length === 0) {
        setStatusMessage('Añade al menos una persona con parte.');
        setStatusKind('error');
        return;
      }

      setSubmitting(true);
      let nextMediaSrc = sourceMode === 'link' ? '' : existingMediaSrc;
      let nextMediaName = selectedFile ? selectedFile.name : existingMediaName || '';
      let uploadedNote: string | undefined;

      if (sourceMode === 'archivo' && selectedFile && githubConfig) {
        setStatusMessage('Subiendo archivo a docs/media...');
        setStatusKind('idle');
        const upload = await uploadMediaToGitHub(githubConfig, selectedFile, cleanTitulo);
        if (!upload.ok || !upload.relativePath) {
          setSubmitting(false);
          setStatusMessage(upload.error || 'No se pudo subir el archivo a GitHub.');
          setStatusKind('error');
          return;
        }
        nextMediaSrc = upload.relativePath;
        nextMediaName = upload.fileName || selectedFile.name;
        uploadedNote = `Archivo guardado en ${upload.repoPath}. GitHub Pages puede tardar 1-2 min en mostrarlo.`;
      }

      const item: CultoItem = {
        id: editingId || `item_${Date.now()}`,
        nombre: cleanTitulo,
        fecha: cleanFecha,
        hora: cleanHora || '8:00 PM',
        partes: nextPartes,
        mediaSrc: nextMediaSrc,
        mediaName: nextMediaName,
        mediaLink: cleanLink,
      };

      const res = editingId ? onUpdateCulto(item) : onAddCulto(item);
      const nextStore: AppStoreData = {
        ...store,
        cultos: editingId
          ? store.cultos.map((c) => (c.id === item.id ? item : c))
          : [item, ...store.cultos],
      };

      const ok = commitResult(
        res,
        editingId ? 'Actualizado y sincronizado' : 'Publicado y sincronizado'
      );
      if (ok) {
        await syncSnapshotIfConnected(
          nextStore,
          editingId ? `Editar culto: ${item.nombre}` : `Nuevo culto: ${item.nombre}`,
          uploadedNote
        );
      }
      setSubmitting(false);
      return;
    }

    const cleanDetalle = detalle.trim();
    if (!cleanDetalle) {
      setStatusMessage('Escribe una breve descripción.');
      setStatusKind('error');
      return;
    }

    setSubmitting(true);
    let finalMediaSrc = sourceMode === 'link' ? '' : existingMediaSrc;
    let finalMediaName = selectedFile ? selectedFile.name : existingMediaName || '';
    let uploadedNote: string | undefined;

    if (sourceMode === 'archivo' && selectedFile) {
      if (githubConfig) {
        setStatusMessage('Subiendo archivo a docs/media...');
        setStatusKind('idle');
        const upload = await uploadMediaToGitHub(githubConfig, selectedFile, cleanTitulo);
        if (!upload.ok || !upload.relativePath) {
          setSubmitting(false);
          setStatusMessage(upload.error || 'No se pudo subir el archivo a GitHub.');
          setStatusKind('error');
          return;
        }
        finalMediaSrc = upload.relativePath;
        finalMediaName = upload.fileName || selectedFile.name;
        uploadedNote = `Archivo guardado en ${upload.repoPath}. GitHub Pages puede tardar 1-2 min en mostrarlo.`;
      } else {
        const isImage = selectedFile.type.startsWith('image/');
        const isVideo = selectedFile.type.startsWith('video/');
        if (selectedFile.size > MAX_LOCAL_FILE_BYTES) {
          setSubmitting(false);
          setStatusMessage(
            'El archivo supera 3 MB. Conecta GitHub para subir hasta 25 MB o usa un enlace.'
          );
          setStatusKind('error');
          return;
        }
        if (isImage || isVideo) {
          try {
            const dataUrl = await readFileAsDataUrl(selectedFile);
            finalMediaSrc = dataUrl || existingMediaSrc;
          } catch {
            setSubmitting(false);
            setStatusMessage('No se pudo leer el archivo seleccionado.');
            setStatusKind('error');
            return;
          }
        }
      }
    }

    const item: EventoItem = {
      id: editingId || `item_${Date.now()}`,
      categoria: activeSection as EventoCategoria,
      titulo: cleanTitulo,
      fecha: cleanFecha,
      descripcion: cleanDetalle,
      mediaSrc: finalMediaSrc,
      mediaName: finalMediaName,
      mediaLink: cleanLink,
    };

    const res = editingId ? onUpdateEvento(item) : onAddEvento(item);
    const nextStore: AppStoreData = {
      ...store,
      eventos: editingId
        ? store.eventos.map((ev) => (ev.id === item.id ? item : ev))
        : [item, ...store.eventos],
    };

    const ok = commitResult(
      res,
      editingId ? 'Actualizado y sincronizado' : 'Publicado y sincronizado'
    );
    if (ok) {
      await syncSnapshotIfConnected(
        nextStore,
        editingId ? `Editar ${item.categoria}: ${item.titulo}` : `Publicar ${item.categoria}: ${item.titulo}`,
        uploadedNote
      );
    }
    setSubmitting(false);
  };

  const handleConfirmDelete = async (id: string) => {
    const res = isCultos ? onDeleteCulto(id) : onDeleteEvento(id);
    if (!res.ok) {
      setStatusMessage(res.error || 'No se pudo eliminar.');
      setStatusKind('error');
      return;
    }

    const targetLabel = isCultos
      ? cultos.find((c) => c.id === id)?.nombre || id
      : eventos.find((ev) => ev.id === id)?.titulo || id;

    const nextStore: AppStoreData = isCultos
      ? { ...store, cultos: store.cultos.filter((c) => c.id !== id) }
      : { ...store, eventos: store.eventos.filter((ev) => ev.id !== id) };

    if (editingId === id) {
      resetForm();
    }
    setConfirmDeleteId(null);
    setStatusMessage('Eliminado y sincronizado');
    setStatusKind('ok');

    await syncSnapshotIfConnected(nextStore, `Eliminar: ${targetLabel}`);
  };

  const handleDownloadJson = () => {
    downloadDatabaseJson(store);
    setDbFeedback({
      text: 'data.json descargado. Súbelo como docs/data.json en tu repositorio.',
      kind: 'ok',
    });
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const raw = typeof ev.target?.result === 'string' ? ev.target.result : '';
      const parsed = parseDatabaseJson(raw);
      if (!parsed.ok) {
        setDbFeedback({ text: parsed.error, kind: 'error' });
        return;
      }
      const saved = onReplaceStore(parsed.data);
      if (!saved.ok) {
        setDbFeedback({ text: saved.error || 'No se pudo guardar la importación.', kind: 'error' });
        return;
      }
      resetForm();
      setDbFeedback({
        text: `Importado (${parsed.data.cultos.length} cultos · ${parsed.data.eventos.length} eventos).`,
        kind: 'ok',
      });
    };
    reader.onerror = () => {
      setDbFeedback({ text: 'No se pudo leer el archivo seleccionado.', kind: 'error' });
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSyncRemote = async () => {
    setSyncingRemote(true);
    const res = await onReloadFromRemote();
    setSyncingRemote(false);
    if (!res.ok) {
      setDbFeedback({ text: res.error || 'No se pudo sincronizar.', kind: 'error' });
      return;
    }
    resetForm();
    setLastCommitUrl(null);
    setDbFeedback({ text: 'Sincronizado con docs/data.json.', kind: 'ok' });
  };

  const handlePushNow = async () => {
    if (!githubConfig) return;
    setSyncingGitHub(true);
    setLastCommitUrl(null);
    const res = await commitDataJsonToGitHub(
      githubConfig,
      store,
      'Actualizar docs/data.json desde Administrador'
    );
    setSyncingGitHub(false);
    if (!res.ok) {
      setDbFeedback({ text: res.error || 'No se pudo subir data.json.', kind: 'error' });
      return;
    }
    setLastCommitUrl(res.commitUrl || null);
    setDbFeedback({
      text: 'docs/data.json actualizado en GitHub. Pages se actualiza en 1-2 min.',
      kind: 'ok',
    });
  };

  const handleDisconnectGitHub = () => {
    clearGitHubConfig();
    setGithubConfig(null);
    setLastCommitUrl(null);
    setDbFeedback({ text: 'Repositorio desconectado de este navegador.', kind: 'idle' });
  };

  const handleConfigChange = (next: GitHubConfig | null) => {
    setGithubConfig(next);
    if (next) {
      setDbFeedback({
        text: `Conectado a ${next.owner}/${next.repo} (${next.branch}).`,
        kind: 'ok',
      });
    }
  };

  const displayFileName = selectedFile
    ? selectedFile.name
    : existingMediaName || 'Seleccionar archivo local';

  const lastUpdatedLabel = store.updatedAt
    ? new Date(store.updatedAt).toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1 px-1">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F2F4FF] sm:text-[28px]">
              Administrador
            </h1>
            {onLock && (
              <button
                type="button"
                onClick={onLock}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[#1C2147] px-3 text-xs font-semibold text-[#B8BCE0] whitespace-nowrap shrink-0 transition-colors hover:bg-[#262C5C] hover:text-[#F2F4FF]"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bloquear</span>
              </button>
            )}
          </div>
          <p className="text-sm text-[#B8BCE0]">
            Publica, edita o elimina cultos y eventos sincronizados en tiempo real.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Secciones a gestionar"
          className="glass-surface grid w-full grid-cols-4 gap-1 rounded-full p-1 sm:w-auto sm:inline-flex"
        >
          {SECTION_TABS.map((tab) => {
            const active = activeSection === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSectionChange(tab.key)}
                className={`min-h-[40px] rounded-full px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3B82F6] sm:px-4 ${
                  active
                    ? 'bg-[#1C2147] text-[#F2F4FF]'
                    : 'text-[#B8BCE0] hover:text-[#F2F4FF]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Publish / Edit Form */}
        <section
          aria-labelledby="titulo-publicar"
          className="flex flex-col gap-3 lg:sticky lg:top-24 lg:col-span-5"
        >
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2
              id="titulo-publicar"
              className="font-display text-lg font-semibold text-[#F2F4FF]"
            >
              {editingId ? cfg.editHeading : cfg.heading}
            </h2>
            <span
              role="status"
              aria-live="polite"
              className={`text-xs font-medium ${
                statusKind === 'error'
                  ? 'text-[#FB7185]'
                  : statusKind === 'ok'
                  ? 'text-[#93C5FD]'
                  : 'text-[#B8BCE0]'
              }`}
            >
              {statusMessage}
            </span>
          </div>

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="glass-surface flex flex-col gap-4 rounded-2xl p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="campo-titulo"
                className="text-xs font-semibold text-[#B8BCE0]"
              >
                {cfg.titleLabel}
              </label>
              <input
                id="campo-titulo"
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder={cfg.titlePlaceholder}
                className="w-full rounded-xl border border-[#2D3366]/80 bg-[#141836]/90 px-3.5 py-2.5 text-[15px] text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              />
            </div>

            <div className={`grid gap-3 ${cfg.showHora ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="campo-fecha"
                  className="text-xs font-semibold text-[#B8BCE0]"
                >
                  Fecha
                </label>
                <input
                  id="campo-fecha"
                  type="text"
                  required
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  placeholder={cfg.datePlaceholder}
                  className="w-full rounded-xl border border-[#2D3366]/80 bg-[#141836]/90 px-3.5 py-2.5 text-[15px] text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                />
              </div>

              {cfg.showHora && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="campo-hora"
                    className="text-xs font-semibold text-[#B8BCE0]"
                  >
                    Hora
                  </label>
                  <input
                    id="campo-hora"
                    type="text"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                    placeholder="Ej. 8:00 PM"
                    className="w-full rounded-xl border border-[#2D3366]/80 bg-[#141836]/90 px-3.5 py-2.5 font-mono text-sm text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                  />
                </div>
              )}
            </div>

            {isCultos ? (
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-semibold text-[#B8BCE0]">
                  Personas con parte
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="parte-nombre"
                      className="text-xs font-medium text-[#B8BCE0]"
                    >
                      Nombre
                    </label>
                    <input
                      id="parte-nombre"
                      type="text"
                      value={parteNombre}
                      onChange={(e) => setParteNombre(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddParte();
                        }
                      }}
                      placeholder="Ej. Hna. Laura"
                      className="w-full rounded-xl border border-[#2D3366]/80 bg-[#141836]/90 px-3 py-2 text-sm text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="parte-rol"
                      className="text-xs font-medium text-[#B8BCE0]"
                    >
                      Rol
                    </label>
                    <input
                      id="parte-rol"
                      type="text"
                      value={parteRol}
                      onChange={(e) => setParteRol(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddParte();
                        }
                      }}
                      placeholder="Ej. Dirección"
                      className="w-full rounded-xl border border-[#2D3366]/80 bg-[#141836]/90 px-3 py-2 text-sm text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddParte}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-[#1C2147] px-4 text-xs font-semibold text-[#F2F4FF] transition-colors duration-150 hover:bg-[#262C5C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Añadir parte</span>
                </button>

                {partes.length > 0 && (
                  <ul className="divide-y divide-[#2D3366]/50 rounded-xl border border-[#2D3366]/60 bg-[#141836]/60 px-3">
                    {partes.map((p, idx) => (
                      <li
                        key={`${p.nombre}-${p.rol}-${idx}`}
                        className="flex items-center justify-between gap-3 py-2"
                      >
                        <span className="truncate text-sm text-[#F2F4FF]">
                          {p.nombre} <span className="text-[#7E84B3]">·</span>{' '}
                          <span className="text-[#B8BCE0]">{p.rol}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveParte(idx)}
                          aria-label={`Quitar ${p.nombre}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#B8BCE0] transition-colors hover:bg-[#262C5C] hover:text-[#F2F4FF]"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="campo-detalle"
                  className="text-xs font-semibold text-[#B8BCE0]"
                >
                  {cfg.detailLabel}
                </label>
                <textarea
                  id="campo-detalle"
                  rows={3}
                  required
                  value={detalle}
                  onChange={(e) => setDetalle(e.target.value)}
                  placeholder={cfg.detailPlaceholder}
                  className="w-full resize-y rounded-xl border border-[#2D3366]/80 bg-[#141836]/90 px-3.5 py-2.5 text-[15px] text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                />
              </div>
            )}

            {/* Media Attachment Selector */}
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#B8BCE0]">
                  Adjuntar contenido
                </span>
                <div
                  role="tablist"
                  aria-label="Origen del archivo"
                  className="inline-grid grid-cols-2 gap-1 rounded-full bg-[#141836] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sourceMode === 'archivo'}
                    onClick={() => setSourceMode('archivo')}
                    className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      sourceMode === 'archivo'
                        ? 'bg-[#1C2147] text-[#F2F4FF]'
                        : 'text-[#B8BCE0] hover:text-[#F2F4FF]'
                    }`}
                  >
                    Archivo local
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sourceMode === 'link'}
                    onClick={() => setSourceMode('link')}
                    className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      sourceMode === 'link'
                        ? 'bg-[#1C2147] text-[#F2F4FF]'
                        : 'text-[#B8BCE0] hover:text-[#F2F4FF]'
                    }`}
                  >
                    Link de página
                  </button>
                </div>
              </div>

              {sourceMode === 'archivo' ? (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="campo-archivo"
                    data-ripple="true"
                    className="flex min-h-[46px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#2D3366] bg-[#141836]/80 px-3.5 py-2.5 transition-colors duration-150 hover:border-[#3B82F6]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5 text-[#B8BCE0]">
                      <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate text-sm">{displayFileName}</span>
                    </span>
                    <span className="text-xs font-semibold text-[#F2F4FF] whitespace-nowrap shrink-0">
                      Examinar
                    </span>
                    <input
                      ref={fileInputRef}
                      id="campo-archivo"
                      type="file"
                      accept="image/*,video/*,.pdf"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setSelectedFile(file);
                      }}
                    />
                  </label>
                  <span className="text-[11px] text-[#7E84B3]">
                    {githubConfig
                      ? `Se subirá automáticamente a docs/media/ (máx. ${Math.round(MAX_GITHUB_FILE_BYTES / (1024 * 1024))} MB).`
                      : `Sin conexión a GitHub se guarda solo en este navegador (máx. ${Math.round(MAX_LOCAL_FILE_BYTES / (1024 * 1024))} MB).`}
                  </span>
                </div>
              ) : (
                <div>
                  <label htmlFor="campo-link" className="sr-only">
                    Link de la página
                  </label>
                  <input
                    id="campo-link"
                    type="url"
                    value={mediaLink}
                    onChange={(e) => setMediaLink(e.target.value)}
                    placeholder="https://ejemplo.com/recurso"
                    className="w-full rounded-xl border border-[#2D3366]/80 bg-[#141836]/90 px-3.5 py-2.5 text-[15px] text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <button
                type="submit"
                disabled={submitting || syncingGitHub}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#F2F4FF] px-5 text-sm font-semibold text-[#08091A] transition-opacity duration-150 hover:opacity-90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Publicando...'
                    : editingId
                    ? cfg.updateText
                    : cfg.buttonText}
                </span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setStatusMessage('Edición cancelada');
                    setStatusKind('idle');
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#1C2147] px-5 text-sm font-semibold text-[#F2F4FF] transition-colors duration-150 hover:bg-[#262C5C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <GitHubSyncCard
            cultosCount={cultos.length}
            eventosCount={eventos.length}
            lastUpdatedLabel={lastUpdatedLabel}
            githubConfig={githubConfig}
            syncingGitHub={syncingGitHub}
            syncingRemote={syncingRemote}
            lastCommitUrl={lastCommitUrl}
            dbFeedback={dbFeedback}
            onConfigChange={handleConfigChange}
            onDisconnect={handleDisconnectGitHub}
            onPushNow={handlePushNow}
            onDownloadJson={handleDownloadJson}
            onImportJsonClick={() => importJsonRef.current?.click()}
            onSyncRemote={handleSyncRemote}
            importInputRef={importJsonRef}
            onImportFileChange={handleImportJson}
          />
        </section>

        {/* Published List */}
        <section aria-labelledby="titulo-gestionar" className="flex flex-col gap-3 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2
              id="titulo-gestionar"
              className="font-display text-lg font-semibold text-[#F2F4FF]"
            >
              Publicados actualmente
            </h2>
            <span className="font-mono text-sm font-medium text-[#B8BCE0] tabular-nums">
              {items.length}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="glass-surface flex flex-col items-start gap-4 rounded-2xl p-6">
              <p className="text-[15px] text-[#B8BCE0]">
                No hay elementos publicados en esta sección.
              </p>
              <button
                type="button"
                onClick={() => {
                  const res = onRestoreSectionDefaults(activeSection);
                  const ok = commitResult(res, 'Ejemplos restaurados');
                  if (ok) {
                    const nextStore: AppStoreData = isCultos
                      ? { ...store, cultos: DEFAULT_STORE.cultos }
                      : {
                          ...store,
                          eventos: [
                            ...DEFAULT_STORE.eventos.filter((e) => e.categoria === activeSection),
                            ...store.eventos.filter((e) => e.categoria !== activeSection),
                          ],
                        };
                    void syncSnapshotIfConnected(nextStore, `Restaurar ejemplos en ${activeSection}`);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#1C2147] px-4 py-2 text-xs font-semibold text-[#F2F4FF] transition-colors duration-150 hover:bg-[#262C5C]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restaurar ejemplos</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {isCultos
                ? cultos.map((culto) => {
                    const isConfirming = confirmDeleteId === culto.id;
                    return (
                      <article
                        key={culto.id}
                        className="glass-surface flex flex-col justify-between gap-4 rounded-2xl p-5 shadow-sm sm:flex-row sm:items-start"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <h3 className="font-display text-[17px] font-semibold text-[#F2F4FF]">
                              {culto.nombre}
                            </h3>
                            <span className="font-mono text-xs font-medium text-[#B8BCE0] tabular-nums">
                              {culto.hora}
                            </span>
                          </div>
                          <span className="text-xs font-medium text-[#B8BCE0]">
                            {culto.fecha}
                          </span>
                          <p className="text-[14px] leading-relaxed text-[#B8BCE0] text-pretty">
                            {culto.partes.map((pt) => `${pt.nombre} (${pt.rol})`).join(', ')}
                          </p>
                          {culto.mediaLink && (
                            <span className="truncate text-xs font-medium text-[#93C5FD]">
                              Enlace: {culto.mediaLink}
                            </span>
                          )}
                          {!culto.mediaLink && culto.mediaSrc?.startsWith('./media/') && (
                            <span className="truncate font-mono text-xs text-[#93C5FD]">
                              {culto.mediaSrc}
                            </span>
                          )}
                          {!culto.mediaLink && !culto.mediaSrc?.startsWith('./media/') && culto.mediaName && (
                            <span className="truncate text-xs font-medium text-[#93C5FD]">
                              Archivo: {culto.mediaName}
                            </span>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEditCulto(culto)}
                            aria-label={`Editar ${culto.nombre}`}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1C2147] px-3.5 text-xs font-semibold text-[#F2F4FF] transition-colors hover:bg-[#262C5C]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </button>

                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(culto.id)}
                                className="inline-flex min-h-[38px] items-center rounded-full bg-[#FB7185] px-3.5 text-xs font-semibold text-[#1A050A] transition-opacity hover:opacity-90"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex min-h-[38px] items-center rounded-full bg-[#141836] px-3 text-xs font-semibold text-[#B8BCE0] hover:text-[#F2F4FF]"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(culto.id)}
                              aria-label={`Eliminar ${culto.nombre}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1C2147] px-3.5 text-xs font-semibold text-[#F2F4FF] transition-colors hover:bg-[#262C5C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Eliminar</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                : (items as EventoItem[]).map((ev) => {
                    const isConfirming = confirmDeleteId === ev.id;
                    return (
                      <article
                        key={ev.id}
                        className="glass-surface flex flex-col justify-between gap-4 rounded-2xl p-5 shadow-sm sm:flex-row sm:items-start"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <h3 className="font-display text-[17px] font-semibold text-[#F2F4FF]">
                            {ev.titulo}
                          </h3>
                          <span className="text-xs font-medium text-[#B8BCE0] tabular-nums">
                            {ev.fecha}
                          </span>
                          <p className="text-[14px] leading-relaxed text-[#B8BCE0] text-pretty">
                            {ev.descripcion}
                          </p>
                          {ev.mediaLink && (
                            <span className="truncate text-xs font-medium text-[#93C5FD]">
                              Enlace: {ev.mediaLink}
                            </span>
                          )}
                          {!ev.mediaLink && ev.mediaSrc?.startsWith('./media/') && (
                            <span className="truncate font-mono text-xs text-[#93C5FD]">
                              {ev.mediaSrc}
                            </span>
                          )}
                          {!ev.mediaLink && !ev.mediaSrc?.startsWith('./media/') && ev.mediaName && (
                            <span className="truncate text-xs font-medium text-[#93C5FD]">
                              Archivo: {ev.mediaName}
                            </span>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEditEvento(ev)}
                            aria-label={`Editar ${ev.titulo}`}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1C2147] px-3.5 text-xs font-semibold text-[#F2F4FF] transition-colors hover:bg-[#262C5C]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </button>

                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(ev.id)}
                                className="inline-flex min-h-[38px] items-center rounded-full bg-[#FB7185] px-3.5 text-xs font-semibold text-[#1A050A] transition-opacity hover:opacity-90"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex min-h-[38px] items-center rounded-full bg-[#141836] px-3 text-xs font-semibold text-[#B8BCE0] hover:text-[#F2F4FF]"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ev.id)}
                              aria-label={`Eliminar ${ev.titulo}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1C2147] px-3.5 text-xs font-semibold text-[#F2F4FF] transition-colors hover:bg-[#262C5C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Eliminar</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
