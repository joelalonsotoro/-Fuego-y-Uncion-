import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';

const ADMIN_KEY_HASH = '3d458c4660fd8b4be17db54494973021b535aa55d80808f9b15426e5b832b219';
export const ADMIN_SESSION_KEY = 'fuego_uncion_admin_unlocked_v1';

export function isAdminSessionUnlocked(): boolean {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdminSessionUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface AdminAccessGateProps {
  onUnlock: () => void;
  onCancel: () => void;
}

export function AdminAccessGate({ onUnlock, onCancel }: AdminAccessGateProps) {
  const [clave, setClave] = useState('');
  const [showClave, setShowClave] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = clave.trim();
    if (!trimmed) {
      setError('Ingresa la clave de acceso.');
      return;
    }

    setChecking(true);
    setError('');
    try {
      const digest = await sha256Hex(trimmed);
      if (digest === ADMIN_KEY_HASH) {
        setAdminSessionUnlocked(true);
        onUnlock();
        return;
      }
      setError('Clave incorrecta. Inténtalo de nuevo.');
      setClave('');
    } catch {
      setError('No se pudo verificar la clave en este navegador.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <section
      aria-labelledby="titulo-acceso-admin"
      className="flex min-h-[60vh] items-center justify-center py-8"
    >
      <div className="glass-surface modal-enter flex w-full max-w-md flex-col gap-5 rounded-2xl p-6 shadow-xl shadow-black/30 sm:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1C2147] text-[#3B82F6] ring-1 ring-white/10">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1
              id="titulo-acceso-admin"
              className="font-display text-xl font-bold tracking-tight text-[#F2F4FF] sm:text-2xl"
            >
              Acceso de administrador
            </h1>
            <p className="text-sm text-[#B8BCE0]">
              Ingresa la clave para gestionar cultos y eventos.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-access-key"
              className="text-xs font-semibold text-[#B8BCE0]"
            >
              Clave de acceso
            </label>
            <div className="relative flex items-center">
              <input
                id="admin-access-key"
                type={showClave ? 'text' : 'password'}
                required
                autoFocus
                autoComplete="current-password"
                value={clave}
                onChange={(e) => {
                  setClave(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ingresa la clave"
                className="w-full rounded-xl border border-[#2D3366]/80 bg-[#141836]/90 py-3 pr-11 pl-4 text-[15px] text-[#F2F4FF] placeholder:text-[#7E84B3] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              />
              <button
                type="button"
                onClick={() => setShowClave((prev) => !prev)}
                aria-label={showClave ? 'Ocultar clave' : 'Mostrar clave'}
                className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-lg text-[#B8BCE0] transition-colors hover:text-[#F2F4FF]"
              >
                {showClave ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#FB7185]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={checking}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#F2F4FF] px-5 text-sm font-semibold text-[#08091A] transition-opacity duration-150 hover:opacity-90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            {checking ? 'Verificando...' : 'Entrar al panel'}
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-[#1C2147] px-5 text-xs font-semibold text-[#B8BCE0] transition-colors duration-150 hover:bg-[#262C5C] hover:text-[#F2F4FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Volver a inicio</span>
          </button>
        </form>
      </div>
    </section>
  );
}
