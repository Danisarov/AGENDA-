import React from 'react';
import { AlertCircle, Cloud, CloudOff, CloudUpload } from 'lucide-react';
import { useAgenda } from '../context/AgendaContext';

interface CloudSyncBadgeProps {
  compact?: boolean;
  onClick?: () => void;
}

/**
 * Displays live cloud persistence state tied to real Firestore writes and connectivity.
 */
export const CloudSyncBadge: React.FC<CloudSyncBadgeProps> = ({ compact = false, onClick }) => {
  const { syncState, lastSyncedAt, syncError } = useAgenda();

  const timeLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
    : '';

  const config =
    syncState === 'syncing'
      ? {
          icon: <CloudUpload className="w-3.5 h-3.5 shrink-0 animate-pulse" />,
          label: 'Guardando...',
          title: 'Sincronizando tus cambios con la nube',
          colorClass:
            'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]',
          dotClass: 'bg-[var(--accent)] animate-pulse',
        }
      : syncState === 'offline'
      ? {
          icon: <CloudOff className="w-3.5 h-3.5 shrink-0" />,
          label: 'Local (sin red)',
          title: 'Sin conexión a internet. Lo escrito queda guardado en este dispositivo y se subirá al reconectar.',
          colorClass:
            'border-[#B5893D]/40 bg-[#B5893D]/15 text-[#B5893D]',
          dotClass: 'bg-[#B5893D]',
        }
      : syncState === 'error'
      ? {
          icon: <AlertCircle className="w-3.5 h-3.5 shrink-0" />,
          label: 'Revisar nube',
          title: syncError || 'No se pudo confirmar el último guardado en la nube.',
          colorClass:
            'border-[#A85858]/40 bg-[#A85858]/15 text-[#A85858]',
          dotClass: 'bg-[#A85858]',
        }
      : {
          icon: <Cloud className="w-3.5 h-3.5 shrink-0" />,
          label: timeLabel ? `Guardado · ${timeLabel}` : 'En la nube',
          title: timeLabel
            ? `Todo guardado y sincronizado en la nube (${timeLabel})`
            : 'Sincronización en la nube activa',
          colorClass:
            'border-[var(--sage)]/35 bg-[var(--sage)]/12 text-[var(--sage)]',
          dotClass: 'bg-[var(--sage)]',
        };

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={config.title}
        aria-label={config.title}
        className={`relative p-2 rounded-lg border transition-colors cursor-pointer ${config.colorClass}`}
      >
        {config.icon}
        <span className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${config.dotClass}`} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      title={config.title}
      aria-label={config.title}
      className={`w-full inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer hover:opacity-90 ${config.colorClass}`}
    >
      <span className="inline-flex items-center gap-1.5 min-w-0">
        {config.icon}
        <span className="truncate">{config.label}</span>
      </span>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotClass}`} />
    </button>
  );
};
