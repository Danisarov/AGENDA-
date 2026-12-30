import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Delete, Fingerprint, Lock, ShieldCheck, Unlock, X } from 'lucide-react';
import { useAgenda } from '../context/AgendaContext';
import { useSecurity } from '../context/SecurityContext';

interface PageLockOverlayProps {
  pageId: string;
  title?: string;
}

/**
 * Displayed over locked pages/planners. Supports 4–6 digit PIN pad and
 * WebAuthn fingerprint / Face ID / Windows Hello unlock when configured.
 */
export const PageLockOverlay: React.FC<PageLockOverlayProps> = ({
  pageId,
  title = 'Página bloqueada',
}) => {
  const { hasBiometric, verifyPin, verifyBiometric, unlockPageTemporarily, removePageLock } =
    useSecurity();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const attemptPin = async (code: string) => {
    if (code.length < 4 || checking) return;
    setChecking(true);
    const ok = await verifyPin(code);
    setChecking(false);
    if (ok) {
      setError(null);
      setPin('');
      unlockPageTemporarily(pageId);
    } else if (code.length >= 4) {
      setError('Código incorrecto. Intenta nuevamente.');
      setPin('');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        setError(null);
        setPin((prev) => (prev.length < 6 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && pin.length >= 4) {
        attemptPin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleBiometric = async () => {
    setError(null);
    const res = await verifyBiometric();
    if (res.ok) {
      unlockPageTemporarily(pageId);
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="print-hide absolute inset-0 z-[50] flex items-center justify-center bg-[var(--surface-panel)]/98 backdrop-blur-md p-4 rounded-2xl">
      <div className="w-full max-w-xs flex flex-col items-center text-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">{title}</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Ingresa tu código PIN {hasBiometric ? 'o usa tu huella' : ''} para ver esta página.
          </p>
        </div>

        {/* PIN dots */}
        <div className="flex items-center gap-2.5 h-6">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <span
              key={idx}
              className={`rounded-full transition-all ${
                idx < pin.length
                  ? 'w-3 h-3 bg-[var(--accent)]'
                  : idx < 4
                  ? 'w-2.5 h-2.5 border border-[var(--border-hairline)]'
                  : 'w-2 h-2 border border-dashed border-[var(--border-hairline)]/60'
              }`}
            />
          ))}
        </div>

        {error && <p className="text-xs font-medium text-[#A85858]">{error}</p>}

        {/* Numeric keypad */}
        <div className="grid grid-cols-3 gap-2 w-full max-w-[240px]">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => {
                setError(null);
                setPin((prev) => (prev.length < 6 ? prev + digit : prev));
              }}
              className="h-12 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-base font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPin((prev) => prev.slice(0, -1))}
            aria-label="Borrar dígito"
            className="h-12 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)] flex items-center justify-center text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Delete className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setPin((prev) => (prev.length < 6 ? prev + '0' : prev));
            }}
            className="h-12 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-base font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            disabled={pin.length < 4 || checking}
            onClick={() => attemptPin(pin)}
            aria-label="Desbloquear"
            className="h-12 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-35 text-[var(--accent-fg)] flex items-center justify-center cursor-pointer"
          >
            <Unlock className="w-4 h-4" />
          </button>
        </div>

        {hasBiometric && (
          <button
            type="button"
            onClick={handleBiometric}
            className="w-full max-w-[240px] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
          >
            <Fingerprint className="w-4 h-4" />
            <span>Desbloquear con huella</span>
          </button>
        )}

        <button
          type="button"
          onClick={async () => {
            if (pin.length >= 4 && (await verifyPin(pin))) {
              removePageLock(pageId);
            } else {
              setError('Ingresa el PIN primero para quitar el bloqueo.');
            }
          }}
          className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] underline cursor-pointer"
        >
          Quitar bloqueo de esta página
        </button>
      </div>
    </div>
  );
};

interface PageLockSetupModalProps {
  pageId?: string;
  pageTitle?: string;
  onClose: () => void;
  onDone?: () => void;
}

/**
 * Configures a 4–6 digit PIN and optional WebAuthn fingerprint unlock.
 */
export const PageLockSetupModal: React.FC<PageLockSetupModalProps> = ({
  pageId,
  pageTitle,
  onClose,
  onDone,
}) => {
  const { user } = useAgenda();
  const { hasPin, isBiometricSupported, hasBiometric, setPin, lockPage, registerBiometric } =
    useSecurity();

  const [code, setCode] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [enableBio, setEnableBio] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!hasPin) {
      if (!/^\d{4,6}$/.test(code)) {
        setFeedback('El código debe tener entre 4 y 6 números.');
        return;
      }
      if (code !== confirmCode) {
        setFeedback('Los códigos no coinciden.');
        return;
      }
      setSaving(true);
      await setPin(code);
    }

    if (enableBio && !hasBiometric) {
      const res = await registerBiometric(user?.email || '', user?.displayName || '');
      if (!res.ok) {
        setFeedback(res.message);
      }
    }

    if (pageId) {
      lockPage(pageId);
    }
    setSaving(false);
    onDone?.();
    onClose();
  };

  const modal = (
    <div
      className="fixed inset-0 z-[99] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 print:hidden"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)] leading-tight">
                {pageId ? 'Bloquear página' : 'Configurar bloqueo'}
              </h3>
              {pageTitle && (
                <p className="text-[11px] text-[var(--text-muted)] truncate max-w-[200px]">
                  {pageTitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!hasPin && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Nuevo código PIN (4 a 6 dígitos)
              </label>
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4,6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-3.5 py-2 text-sm tracking-[0.4em] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Confirmar código PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4,6}"
                maxLength={6}
                required
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-3.5 py-2 text-sm tracking-[0.4em] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
        )}

        {isBiometricSupported && !hasBiometric && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 cursor-pointer">
            <input
              type="checkbox"
              checked={enableBio}
              onChange={(e) => setEnableBio(e.target.checked)}
              className="mt-0.5 accent-[var(--accent)]"
            />
            <span className="text-xs text-[var(--text-secondary)] leading-snug">
              <strong className="text-[var(--text-primary)] flex items-center gap-1">
                <Fingerprint className="w-3.5 h-3.5 text-[var(--accent)]" />
                Activar desbloqueo con huella
              </strong>
              Usa Touch ID, Face ID o Windows Hello de este dispositivo.
            </span>
          </label>
        )}

        <p className="text-[11px] text-[var(--text-muted)] leading-snug">
          El código se guarda cifrado en este dispositivo. Tu cuenta privada de Google sigue protegiendo tus datos en la nube.
        </p>

        {feedback && <p className="text-xs font-medium text-[#A85858]">{feedback}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
          >
            {pageId ? 'Bloquear ahora' : 'Guardar código'}
          </button>
        </div>
      </form>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modal, document.body);
};
