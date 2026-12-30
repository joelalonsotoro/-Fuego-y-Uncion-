import { useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileUp,
  GitBranch,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import {
  DEFAULT_GITHUB_REPO,
  GITHUB_PATHS,
  saveGitHubConfig,
  validateGitHubConnection,
  type GitHubConfig,
} from '../services/githubSync';

interface GitHubSyncCardProps {
  cultosCount: number;
  eventosCount: number;
  lastUpdatedLabel: string | null;
  githubConfig: GitHubConfig | null;
  syncingGitHub: boolean;
  syncingRemote: boolean;
  lastCommitUrl: string | null;
  dbFeedback: { text: string; kind: 'idle' | 'ok' | 'error' };
  onConfigChange: (config: GitHubConfig | null) => void;
  onDisconnect: () => void;
  onPushNow: () => Promise<void>;
  onDownloadJson: () => void;
  onImportJsonClick: () => void;
  onSyncRemote: () => Promise<void>;
  importInputRef: React.RefObject<HTMLInputElement | null>;
  onImportFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function GitHubSyncCard({
  cultosCount,
  eventosCount,
  lastUpdatedLabel,
  githubConfig,
  syncingGitHub,
  syncingRemote,
  lastCommitUrl,
  dbFeedback,
  onConfigChange,
  onDisconnect,
  onPushNow,
  onDownloadJson,
  onImportJsonClick,
  onSyncRemote,
  importInputRef,
  onImportFileChange,
}: GitHubSyncCardProps) {
  const [showConfigForm, setShowConfigForm] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [owner, setOwner] = useState(githubConfig?.owner || DEFAULT_GITHUB_REPO.owner);
  const [repo, setRepo] = useState(githubConfig?.repo || DEFAULT_GITHUB_REPO.repo);
  const [branch, setBranch] = useState(githubConfig?.branch || DEFAULT_GITHUB_REPO.branch);
  const [token, setToken] = useState(githubConfig?.token || '');
  const [autoSync, setAutoSync] = useState(githubConfig?.autoSync ?? true);
  const [testing, setTesting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleOpenEdit = () => {
    setOwner(githubConfig?.owner || DEFAULT_GITHUB_REPO.owner);
    setRepo(githubConfig?.repo || DEFAULT_GITHUB_REPO.repo);
    setBranch(githubConfig?.branch || DEFAULT_GITHUB_REPO.branch);
    setToken(githubConfig?.token || '');
    setAutoSync(githubConfig?.autoSync ?? true);
    setFormError('');
    setShowConfigForm(true);
  };

  const handleConnect = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError('');
    const candidate: GitHubConfig = {
      owner: owner.trim(),
      repo: repo.trim(),
      branch: branch.trim() || 'main',
      token: token.trim(),
      autoSync,
    };

    setTesting(true);
    const result = await validateGitHubConnection(candidate);
    setTesting(false);

    if (!result.ok) {
      setFormError(result.error || 'No se pudo conectar con GitHub.');
      return;
    }

    saveGitHubConfig(candidate);
    onConfigChange(candidate);
    setShowConfigForm(false);
  };

  const handleToggleAutoSync = () => {
    if (!githubConfig) return;
    const updated: GitHubConfig = {
      ...githubConfig,
      autoSync: !githubConfig.autoSync,
    };
    saveGitHubConfig(updated);
    onConfigChange(updated);
  };

  return (
    <div className="glass-surface mt-2 flex flex-col gap-4 rounded-2xl p-5 shadow-sm">
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#F2F4FF]">
            Base de datos en GitHub
          </h2>
          <span className="font-mono text-xs text-[#B8BCE0] tabular-nums">
            {githubConfig ? 'Conectado' : 'Local'}
          </span>
        </div>
        <p className="text-[13px] leading-relaxed text-[#B8BCE0] text-pretty">
          Los datos se guardan en{' '}
          <code className="font-mono text-xs text-[#F2F4FF]">{GITHUB_PATHS.dataJson}</code> y las
          fotos o videos en{' '}
          <code className="font-mono text-xs text-[#F2F4FF]">{GITHUB_PATHS.mediaDir}/</code>.
        </p>
        <span className="text-xs text-[#7E84B3] tabular-nums">
          {cultosCount} cultos · {eventosCount} eventos
          {lastUpdatedLabel ? ` · Actualizado ${lastUpdatedLabel}` : ''}
        </span>
      </div>

      {/* Connected state */}
      {githubConfig && !showConfigForm && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#2D3366]/70 bg-[#141836]/70 p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F2F4FF]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3B82F6]" aria-hidden="true" />
                <span className="truncate">
                  {githubConfig.owner}/{githubConfig.repo}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#B8BCE0]">
                <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{githubConfig.branch}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleOpenEdit}
              className="text-xs font-semibold text-[#93C5FD] whitespace-nowrap shrink-0 hover:underline"
            >
              Editar
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#B8BCE0]">
            <input
              type="checkbox"
              checked={githubConfig.autoSync}
              onChange={handleToggleAutoSync}
              className="h-4 w-4 rounded border-[#2D3366] bg-[#08091A] text-[#3B82F6] focus:ring-[#3B82F6]"
            />
            <span>Actualizar docs/data.json automáticamente al guardar cambios</span>
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void onPushNow()}
              disabled={syncingGitHub}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-4 text-xs font-semibold text-white whitespace-nowrap transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <CloudUpload
                className={`h-4 w-4 shrink-0 ${syncingGitHub ? 'animate-pulse' : ''}`}
                aria-hidden="true"
              />
              <span>{syncingGitHub ? 'Guardando...' : 'Subir data.json ahora'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onDisconnect();
                setShowConfigForm(false);
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#1C2147] px-3.5 text-xs font-semibold text-[#B8BCE0] whitespace-nowrap transition-colors hover:bg-[#262C5C] hover:text-[#F2F4FF]"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Desconectar</span>
            </button>
          </div>
        </div>
      )}

      {/* Disconnected CTA */}
      {!githubConfig && !showConfigForm && (
        <button
          type="button"
          onClick={handleOpenEdit}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-5 text-sm font-semibold text-white transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F4FF]"
        >
          <CloudUpload className="h-4 w-4" aria-hidden="true" />
          <span>Conectar con GitHub</span>
        </button>
      )}

      {/* Connection Form */}
      {showConfigForm && (
        <form
          onSubmit={(e) => void handleConnect(e)}
          className="flex flex-col gap-3 rounded-xl border border-[#2D3366]/70 bg-[#141836]/80 p-3.5"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="gh-owner" className="text-xs font-medium text-[#B8BCE0]">
                Usuario
              </label>
              <input
                id="gh-owner"
                type="text"
                required
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder={DEFAULT_GITHUB_REPO.owner}
                autoComplete="off"
                className="w-full rounded-lg border border-[#2D3366]/80 bg-[#0E1128] px-3 py-2 text-sm text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="gh-repo" className="text-xs font-medium text-[#B8BCE0]">
                Repositorio
              </label>
              <input
                id="gh-repo"
                type="text"
                required
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder={DEFAULT_GITHUB_REPO.repo}
                autoComplete="off"
                className="w-full rounded-lg border border-[#2D3366]/80 bg-[#0E1128] px-3 py-2 text-sm text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="gh-branch" className="text-xs font-medium text-[#B8BCE0]">
              Rama
            </label>
            <input
              id="gh-branch"
              type="text"
              required
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="main"
              autoComplete="off"
              className="w-full rounded-lg border border-[#2D3366]/80 bg-[#0E1128] px-3 py-2 font-mono text-sm text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="gh-token" className="text-xs font-medium text-[#B8BCE0]">
              Token de GitHub (Contents: Read and write)
            </label>
            <div className="relative flex items-center">
              <input
                id="gh-token"
                type={showToken ? 'text' : 'password'}
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="github_pat_..."
                autoComplete="off"
                className="w-full rounded-lg border border-[#2D3366]/80 bg-[#0E1128] py-2 pr-10 pl-3 font-mono text-sm text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Ocultar token' : 'Mostrar token'}
                className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-md text-[#B8BCE0] hover:text-[#F2F4FF]"
              >
                {showToken ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <span className="text-[11px] leading-snug text-[#7E84B3]">
              El token solo se guarda en este navegador y nunca se incluye en el código ni en
              data.json.
            </span>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#B8BCE0]">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="h-4 w-4 rounded border-[#2D3366] bg-[#08091A] text-[#3B82F6] focus:ring-[#3B82F6]"
            />
            <span>Sincronizar automáticamente al publicar, editar o eliminar</span>
          </label>

          {formError && <p className="text-xs font-medium text-[#FB7185]">{formError}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={testing}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-full bg-[#F2F4FF] px-4 text-xs font-semibold text-[#08091A] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {testing ? 'Verificando...' : 'Guardar y conectar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowConfigForm(false);
                setFormError('');
              }}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#1C2147] px-4 text-xs font-semibold text-[#F2F4FF] transition-colors hover:bg-[#262C5C]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Manual JSON backup & restore controls */}
      <div className="flex flex-col gap-2 border-t border-[#2D3366]/55 pt-3">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onDownloadJson}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#1C2147] px-2.5 text-xs font-semibold text-[#F2F4FF] whitespace-nowrap transition-colors hover:bg-[#262C5C]"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Descargar</span>
          </button>
          <button
            type="button"
            onClick={onImportJsonClick}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#1C2147] px-2.5 text-xs font-semibold text-[#F2F4FF] whitespace-nowrap transition-colors hover:bg-[#262C5C]"
          >
            <FileUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Importar</span>
          </button>
          <button
            type="button"
            onClick={() => void onSyncRemote()}
            disabled={syncingRemote}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#1C2147] px-2.5 text-xs font-semibold text-[#F2F4FF] whitespace-nowrap transition-colors hover:bg-[#262C5C] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${syncingRemote ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{syncingRemote ? '...' : 'Recargar'}</span>
          </button>
        </div>
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={onImportFileChange}
        />
      </div>

      {dbFeedback.text && (
        <div
          role="status"
          aria-live="polite"
          className={`flex flex-col gap-1 text-xs font-medium ${
            dbFeedback.kind === 'error' ? 'text-[#FB7185]' : 'text-[#93C5FD]'
          }`}
        >
          <span>{dbFeedback.text}</span>
          {lastCommitUrl && dbFeedback.kind === 'ok' && (
            <a
              href={lastCommitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F2F4FF] underline"
            >
              <span>Ver commit en GitHub</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
