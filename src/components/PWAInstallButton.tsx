import React, { useState } from 'react';
import { Download, Monitor, Share, Tablet, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-1.5 text-xs font-semibold' : 'px-3.5 py-2 text-xs font-semibold w-full justify-center'
        }`}
        title={isIOS ? 'Instalar en iPad' : 'Instalar en Windows o iPad'}
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
        <span>{compact ? 'Instalar' : isIOS ? 'Instalar en iPad' : 'Instalar en Windows / iPad'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 print:hidden"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  Instala Vela
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Úsala como aplicación nativa en ambos dispositivos con sincronización en vivo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Tablet className="w-4 h-4 text-[var(--accent)]" />
                  <span>En iPad (Safari)</span>
                </div>
                <ol className="mt-2 space-y-1.5 text-sm text-[var(--text-secondary)] list-decimal list-inside">
                  <li>
                    Toca el icono <Share className="inline w-3.5 h-3.5 mx-0.5" /> <strong>Compartir</strong> en Safari.
                  </li>
                  <li>Selecciona <strong>Agregar a pantalla de inicio</strong>.</li>
                  <li>Abre Vela a pantalla completa con tu Apple Pencil.</li>
                </ol>
              </div>

              <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Monitor className="w-4 h-4 text-[var(--accent)]" />
                  <span>En Windows (Edge o Chrome)</span>
                </div>
                <ol className="mt-2 space-y-1.5 text-sm text-[var(--text-secondary)] list-decimal list-inside">
                  <li>Haz clic en el icono <strong>Instalar aplicación</strong> en la barra de direcciones.</li>
                  <li>Inicia sesión con tu cuenta privada de Google.</li>
                  <li>Verás cada trazo que dibujes en el iPad al instante.</li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] py-2.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 right-4 z-50 rounded-xl border border-[var(--accent)] bg-[var(--surface-panel)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-md print:hidden">
      Sin conexión — los cambios se sincronizarán al volver internet.
    </div>
  );
};
