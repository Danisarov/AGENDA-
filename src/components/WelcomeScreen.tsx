import React, { useMemo, useRef, useState } from 'react';
import { Moon, Settings, Sun, X } from 'lucide-react';
import { useAgenda } from '../context/AgendaContext';
import { useDesign } from '../context/DesignContext';
import { SettingsModal } from './SettingsModal';
import { PageFrame } from './PageFrame';
import { VelaLogo } from './VelaLogo';
import heroPlannerImg from '../assets/images/vela_futuristic_hero_1798639414204.jpg';

function detectIPadContext(): { isIPad: boolean; isStandalone: boolean } {
  if (typeof window === 'undefined') return { isIPad: false, isStandalone: false };
  const ua = navigator.userAgent || '';
  const isIPad =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua));
  const nav = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    nav.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;
  return { isIPad, isStandalone };
}

export const WelcomeScreen: React.FC = () => {
  const { login, loginWithRedirect, authError, clearAuthError, theme, toggleTheme } = useAgenda();
  const { design } = useDesign();
  const [loading, setLoading] = useState(false);
  const [redirectLoading, setRedirectLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRedirectHint, setShowRedirectHint] = useState(false);
  const [showDesign, setShowDesign] = useState(false);
  const attemptRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  const { isIPad, isStandalone } = useMemo(() => detectIPadContext(), []);
  const visibleError = error || authError;

  const cancelPendingLogin = () => {
    attemptRef.current += 1;
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setLoading(false);
    setRedirectLoading(false);
  };

  const handleLogin = async () => {
    setError(null);
    clearAuthError();
    setShowRedirectHint(false);
    const attemptId = ++attemptRef.current;
    setLoading(true);

    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      if (attemptRef.current !== attemptId) return;
      attemptRef.current += 1;
      setLoading(false);
      setShowRedirectHint(true);
      setError(
        isIPad
          ? 'En iPad Safari la ventana de Google quedó bloqueada o no respondió. Permite ventanas emergentes en Ajustes → Safari o usa el acceso alternativo.'
          : 'La ventana de Google tardó demasiado en responder. Intenta de nuevo o usa el acceso alternativo.'
      );
    }, 20000);

    try {
      await login();
      if (attemptRef.current !== attemptId) return;
    } catch (err) {
      if (attemptRef.current !== attemptId) return;
      const code = (err as { code?: string } | null)?.code || '';
      const msg = err instanceof Error ? err.message : '';
      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed')) {
        setError('Inicio de sesión cancelado.');
        setShowRedirectHint(isIPad);
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setShowRedirectHint(true);
        setError(
          isIPad
            ? 'Tu iPad bloqueó la ventana de Google. Activa las ventanas emergentes en Ajustes → Safari o toca «Acceso alternativo».'
            : 'Tu navegador bloqueó la ventana emergente de Google. Permítela o toca «Acceso alternativo».'
        );
      } else if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        setError('Este dominio aún no está autorizado en Firebase Authentication.');
      } else if (
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        setShowRedirectHint(true);
        setError('Este modo de app no admite ventanas emergentes de Google. Prueba el acceso alternativo o abre Vela en Safari.');
      } else {
        setShowRedirectHint(true);
        setError('No pudimos conectar con Google. Verifica tu conexión, permite ventanas emergentes o usa el acceso alternativo.');
      }
    } finally {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (attemptRef.current === attemptId) {
        setLoading(false);
      }
    }
  };

  const handleRedirectLogin = async () => {
    setError(null);
    clearAuthError();
    setRedirectLoading(true);
    try {
      await loginWithRedirect();
    } catch (err) {
      setRedirectLoading(false);
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('unauthorized-domain')) {
        setError('Este dominio aún no está autorizado para redirección en Firebase Authentication.');
      } else {
        setError('No se pudo abrir el acceso alternativo. Abre Vela en Safari (no dentro de otra app) y permite ventanas emergentes.');
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = glowRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.background = `radial-gradient(520px circle at ${x}% ${y}%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 65%)`;
  };

  return (
    <div
      className="relative min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-12 items-stretch overflow-hidden"
      onPointerMove={handlePointerMove}
    >
      {/* Minimalist left panel with serene dynamic ambient motion */}
      <div className="relative z-10 lg:col-span-6 flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div
            className="welcome-aurora-a absolute -top-28 -left-24 w-[380px] h-[380px] rounded-full blur-[95px] opacity-28"
            style={{ background: 'var(--accent)' }}
          />
          <div
            className="welcome-aurora-b absolute -bottom-32 -right-20 w-[360px] h-[360px] rounded-full blur-[100px] opacity-22"
            style={{ background: 'var(--sage)' }}
          />
          <div className="welcome-dot-drift absolute inset-0 opacity-20" />
          <div
            ref={glowRef}
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              background:
                'radial-gradient(520px circle at 22% 35%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 65%)',
            }}
          />
        </div>

        <PageFrame borderStyle={design.borderStyle === 'none' ? 'none' : 'thin'} className="m-4 rounded-2xl opacity-30" />

        <div className="relative z-10 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowDesign(true)}
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
            title="Configuración"
            aria-label="Configuración"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
            aria-label="Cambiar tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="relative z-10 my-16 lg:my-0 max-w-md space-y-6">
          <div className="space-y-4">
            <VelaLogo size="lg" />
            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-sm leading-relaxed">
              Tu agenda espacial, cuadernos inteligentes y pizarra digital sincronizada entre iPad y PC.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleLogin}
              disabled={loading || redirectLoading}
              className="px-7 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-medium shadow-sm transition-colors disabled:opacity-65 cursor-pointer whitespace-nowrap"
            >
              {loading
                ? 'Conectando...'
                : redirectLoading
                ? 'Redirigiendo...'
                : 'Ingresar con Google'}
            </button>

            {loading && (
              <button
                type="button"
                onClick={cancelPendingLogin}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]/85 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>
            )}
          </div>

          {(isStandalone || isIPad) && !visibleError && (
            <button
              type="button"
              onClick={handleRedirectLogin}
              disabled={loading || redirectLoading}
              className="text-xs underline text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
            >
              Acceso alternativo para iPad
            </button>
          )}

          {visibleError && (
            <div className="text-xs font-medium text-[var(--text-primary)] rounded-xl border border-[var(--accent)]/45 bg-[var(--surface-panel)]/90 backdrop-blur-xs px-4 py-3 space-y-2.5">
              <p className="leading-relaxed">{visibleError}</p>
              {showRedirectHint && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRedirectLogin}
                    disabled={redirectLoading}
                    className="px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
                  >
                    {redirectLoading ? 'Redirigiendo...' : 'Acceso alternativo'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogin}
                    className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/70 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="h-4" aria-hidden="true" />
      </div>

      {/* Futuristic studio right panel */}
      <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-screen overflow-hidden bg-[var(--surface-sidebar)]">
        <img
          src={heroPlannerImg}
          alt="Tableta digital futurista con lápiz sobre escritorio oscuro"
          referrerPolicy="no-referrer"
          className="welcome-kenburns w-full h-full object-cover contrast-[1.05]"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to right, var(--surface-canvas) 0%, transparent 24%)',
          }}
        />
      </div>

      {showDesign && <SettingsModal initialTab="design" onClose={() => setShowDesign(false)} />}
    </div>
  );
};
