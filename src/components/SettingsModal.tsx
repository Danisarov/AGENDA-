import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Cloud,
  Download,
  Fingerprint,
  HelpCircle,
  Highlighter,
  Lock,
  LogOut,
  Moon,
  Palette,
  PenTool,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAgenda } from '../context/AgendaContext';
import { useDesign } from '../context/DesignContext';
import { useSecurity } from '../context/SecurityContext';
import {
  BOARD_STYLES,
  BORDER_STYLES,
  FONT_OPTIONS,
  SUGGESTED_BG_COLORS,
  SUGGESTED_BOARD_COLORS,
  SUGGESTED_PAPER_COLORS,
  SUGGESTED_TEXT_COLORS,
  VINTAGE_PALETTES,
  WALLPAPERS,
} from '../lib/designThemes';
import { CloudSyncBadge } from './CloudSyncBadge';
import { PageFrame } from './PageFrame';
import { PageLockSetupModal } from './PageLockOverlay';
import { PWAInstallButton } from './PWAInstallButton';
import { VelaLogo } from './VelaLogo';

export type SettingsTab =
  | 'account'
  | 'users'
  | 'design'
  | 'notifications'
  | 'tutorial'
  | 'about'
  | 'reset';

interface SettingsModalProps {
  initialTab?: SettingsTab;
  onClose: () => void;
}

const TABS: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
  { id: 'account', label: 'Cuenta', icon: <UserCheck className="w-4 h-4 shrink-0" /> },
  { id: 'users', label: 'Usuarios', icon: <Users className="w-4 h-4 shrink-0" /> },
  { id: 'design', label: 'Personalización', icon: <Palette className="w-4 h-4 shrink-0" /> },
  { id: 'notifications', label: 'Notificaciones', icon: <Bell className="w-4 h-4 shrink-0" /> },
  { id: 'tutorial', label: 'Tutorial', icon: <HelpCircle className="w-4 h-4 shrink-0" /> },
  { id: 'reset', label: 'Restaurar', icon: <RotateCcw className="w-4 h-4 shrink-0" /> },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  initialTab = 'design',
  onClose,
}) => {
  const {
    user,
    folders,
    pages,
    reminders,
    customTemplates,
    theme,
    toggleTheme,
    logout,
    lastSyncedAt,
  } = useAgenda();
  const {
    design,
    setPalette,
    setCustomAccent,
    setCustomBg,
    setCustomText,
    setCustomPaper,
    setCustomBoardBg,
    setBoardStyle,
    setWallpaper,
    setBorderStyle,
    setFontId,
    randomizeDesign,
    resetDesign,
    activeAccent,
    activeBg,
    activeText,
    activePaperBg,
    activeBoardBg,
  } = useDesign();
  const {
    hasPin,
    isBiometricSupported,
    hasBiometric,
    lockedPageIds,
    notifPrefs,
    userPrefs,
    setNotifPrefs,
    setUserPrefs,
    resetNotifPrefs,
    removePin,
    registerBiometric,
    removeBiometric,
    relockAllPages,
    resetSecurity,
  } = useSecurity();

  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmResetKey, setConfirmResetKey] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      showNotice('Este navegador no admite notificaciones del sistema.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      setNotifPrefs({ enabled: true });
      showNotice('Notificaciones activadas correctamente.');
    } else {
      showNotice('Permiso de notificaciones denegado en el navegador.');
    }
  };

  const handleTestNotification = () => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      showNotice('Primero activa el permiso de notificaciones.');
      return;
    }
    try {
      new Notification('Vela Agenda', {
        body: 'Así recibirás tus recordatorios inteligentes.',
      });
      showNotice('Aviso de prueba enviado.');
    } catch {
      showNotice('No se pudo mostrar el aviso en este entorno.');
    }
  };

  const handleExportBackup = () => {
    const payload = {
      app: 'Vela',
      exportedAt: new Date().toISOString(),
      account: user?.email || '',
      folders,
      pages,
      reminders,
      customTemplates,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vela-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Respaldo descargado en formato JSON.');
  };

  const modal = (
    <div
      className="fixed inset-0 z-[98] flex items-center justify-center bg-black/55 backdrop-blur-xs p-2 sm:p-5 print:hidden"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Configuración"
        className="w-full max-w-4xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 bg-[var(--surface-sidebar)] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight truncate">
              Configuración
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
              Cuenta, usuarios, personalización, notificaciones, bloqueos y restauración.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              aria-label="Cerrar configuración"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Adaptive Layout: horizontal tab strip on mobile, left rail on md+ */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          <nav
            aria-label="Secciones de configuración"
            className="flex md:flex-col gap-1 p-2 sm:p-3 border-b md:border-b-0 md:border-r border-[var(--border-hairline)] bg-[var(--surface-sidebar)]/60 overflow-x-auto md:overflow-y-auto md:w-52 shrink-0"
          >
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setConfirmResetKey(null);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content pane */}
          <div className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 space-y-6">
            {feedback && (
              <div className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]">
                {feedback}
              </div>
            )}

            {/* TAB 1: CUENTA & SEGURIDAD */}
            {tab === 'account' && (
              <div className="space-y-6">
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {user?.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Cuenta'}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full border border-[var(--border-hairline)] object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-display text-lg font-bold flex items-center justify-center shrink-0">
                        {(user?.displayName || user?.email || 'V').slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {user?.displayName || 'Cuenta privada'}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">{user?.email}</p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-[var(--sage)] font-medium">
                        <Cloud className="w-3.5 h-3.5" />
                        <span>
                          Sincronización activa
                          {lastSyncedAt
                            ? ` · ${lastSyncedAt.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}`
                            : ''}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#A85858]/40 text-xs font-semibold text-[#A85858] hover:bg-[#A85858]/10 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Cerrar sesión</span>
                  </button>
                </section>

                {/* Live cloud sync & Keep session active */}
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        Sesión persistente y guardado en la nube
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Tu sesión queda recordada automáticamente en este dispositivo junto con una copia local sin conexión.
                      </p>
                    </div>
                    <div className="w-full sm:w-52 shrink-0">
                      <CloudSyncBadge />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-3 space-y-1">
                      <p className="font-semibold text-[var(--text-primary)]">En iPad (Safari)</p>
                      <ul className="space-y-1 text-[11px] text-[var(--text-secondary)] list-disc list-inside leading-relaxed">
                        <li>Usa Safari normal (no navegación privada).</li>
                        <li>Agrega Vela a la pantalla de inicio desde Compartir.</li>
                        <li>Mantén desactivada la opción «Bloquear todas las cookies».</li>
                      </ul>
                    </div>
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-3 space-y-1">
                      <p className="font-semibold text-[var(--text-primary)]">En PC (Chrome / Edge)</p>
                      <ul className="space-y-1 text-[11px] text-[var(--text-secondary)] list-disc list-inside leading-relaxed">
                        <li>Permite cookies y almacenamiento para Vela.</li>
                        <li>No borres los datos del sitio al cerrar el navegador.</li>
                        <li>Todo lo que escribes o dibujas se sincroniza al instante.</li>
                      </ul>
                    </div>
                  </div>
                </section>

                {/* Page Lock & Biometrics */}
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          Bloqueo de páginas (código y huella)
                        </h3>
                        <p className="text-xs text-[var(--text-muted)]">
                          Protege páginas sensibles con un PIN de 4–6 dígitos o biometría en este dispositivo.
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                      {lockedPageIds.length} bloqueada{lockedPageIds.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPinSetup(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{hasPin ? 'Configurar / revisar PIN' : 'Crear código PIN'}</span>
                    </button>

                    {lockedPageIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          relockAllPages();
                          showNotice('Todas las páginas protegidas fueron bloqueadas.');
                        }}
                        className="px-3.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Bloquear todas ahora
                      </button>
                    )}

                    {hasPin && (
                      <button
                        type="button"
                        onClick={() => {
                          removePin();
                          showNotice('Se eliminó el código PIN y todos los bloqueos locales.');
                        }}
                        className="px-3.5 py-2 rounded-lg border border-[#A85858]/40 text-xs font-medium text-[#A85858] hover:bg-[#A85858]/10 cursor-pointer"
                      >
                        Quitar PIN
                      </button>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[var(--border-hairline)]/60 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Fingerprint className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Desbloqueo con huella / Face ID / Windows Hello
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {hasBiometric
                            ? 'Activado en este dispositivo.'
                            : isBiometricSupported
                            ? 'Disponible en este equipo.'
                            : 'No disponible en este navegador (usa PIN).'}
                        </p>
                      </div>
                    </div>
                    {hasBiometric ? (
                      <button
                        type="button"
                        onClick={() => {
                          removeBiometric();
                          showNotice('Huella desactivada en este dispositivo.');
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:border-[#A85858] hover:text-[#A85858] cursor-pointer"
                      >
                        Desactivar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await registerBiometric(
                            user?.email || '',
                            user?.displayName || ''
                          );
                          showNotice(res.message);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
                      >
                        Activar huella
                      </button>
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 space-y-2.5">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Instalar en iPad y Windows
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Úsala como app dedicada y sincroniza en vivo lo que escribes o dibujas.
                  </p>
                  <div className="pt-1 max-w-xs">
                    <PWAInstallButton />
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: USUARIOS */}
            {tab === 'users' && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Perfil del espacio privado
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Personaliza cómo se identifica tu perfil y dispositivo en esta agenda.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-medium text-[var(--text-secondary)]">
                        Nombre o alias
                      </label>
                      <input
                        type="text"
                        value={userPrefs.alias}
                        onChange={(e) => setUserPrefs({ alias: e.target.value })}
                        placeholder={user?.displayName || 'Tu nombre'}
                        className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--text-secondary)]">
                        Rol / etiqueta
                      </label>
                      <input
                        type="text"
                        value={userPrefs.roleLabel}
                        onChange={(e) => setUserPrefs({ roleLabel: e.target.value })}
                        placeholder="Ej: Propietaria, Trabajo, Personal"
                        className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-[var(--text-secondary)]">
                        Nombre de este dispositivo
                      </label>
                      <input
                        type="text"
                        value={userPrefs.deviceLabel}
                        onChange={(e) => setUserPrefs({ deviceLabel: e.target.value })}
                        placeholder="Ej: iPad Air, Notebook Windows"
                        className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 space-y-3">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Acceso privado garantizado
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Tus cuadernos, páginas, trazos y recordatorios están aislados únicamente para tu cuenta de Google ({user?.email}). Ningún otro usuario puede ver ni publicar tu información.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                    {[
                      { label: 'Cuadernos', val: folders.length },
                      { label: 'Páginas', val: pages.length },
                      { label: 'Recordatorios', val: reminders.length },
                      { label: 'Plantillas', val: customTemplates.length },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-3 text-center"
                      >
                        <p className="font-display text-xl font-bold text-[var(--text-primary)] tabular-nums">
                          {s.val}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">{s.label}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 3: PERSONALIZACIÓN */}
            {tab === 'design' && (
              <div className="space-y-6">
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Temáticas y color de pizarra
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          randomizeDesign();
                          showNotice('¡Nuevo estilo aplicado!');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Sorpréndeme</span>
                      </button>
                      <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
                        <span>Acento:</span>
                        <input
                          type="color"
                          value={activeAccent}
                          onChange={(e) => setCustomAccent(e.target.value)}
                          className="w-6 h-6 rounded border border-[var(--border-hairline)] cursor-pointer bg-transparent p-0"
                          aria-label="Color de acento personalizado"
                        />
                        {design.customAccent && (
                          <button
                            type="button"
                            onClick={() => setCustomAccent(null)}
                            className="text-[11px] underline text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Restaurar
                          </button>
                        )}
                      </label>
                    </div>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <p className="text-[11px] font-semibold text-[var(--accent)] mb-2">
                        Futuristas y Espaciales
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {VINTAGE_PALETTES.filter((p) => p.group === 'futurista').map((p) => {
                          const selected = design.paletteId === p.id && !design.customBg;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setPalette(p.id)}
                              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 hover:border-[var(--accent)]/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center -space-x-1.5">
                                  {p.swatch.map((hex, i) => (
                                    <span
                                      key={i}
                                      className="w-5 h-5 rounded-full border border-white/25"
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </div>
                                {selected && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                              </div>
                              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                                {p.label}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                                {p.subtitle}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)] mb-2">
                        Fondos Intensos (Letras Blancas)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {VINTAGE_PALETTES.filter((p) => p.group === 'intenso').map((p) => {
                          const selected = design.paletteId === p.id && !design.customBg;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setPalette(p.id)}
                              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]'
                                  : 'border-white/20 hover:border-white/60'
                              }`}
                              style={{ backgroundColor: p.swatch[0], color: '#FFFFFF' }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="w-4 h-4 rounded-full border border-white/60"
                                  style={{ backgroundColor: p.swatch[2] }}
                                />
                                {selected && <Check className="w-3.5 h-3.5 text-white" />}
                              </div>
                              <p className="mt-2 text-xs font-semibold text-white">{p.label}</p>
                              <p className="text-[10.5px] text-white/80 leading-snug">{p.subtitle}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)] mb-2">
                        Tinta Electrónica y Modernos
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {VINTAGE_PALETTES.filter((p) => p.group === 'moderno').map((p) => {
                          const selected = design.paletteId === p.id && !design.customBg;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setPalette(p.id)}
                              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 hover:border-[var(--accent)]/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center -space-x-1.5">
                                  {p.swatch.map((hex, i) => (
                                    <span
                                      key={i}
                                      className="w-5 h-5 rounded-full border border-black/15"
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </div>
                                {selected && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                              </div>
                              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                                {p.label}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                                {p.subtitle}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-[var(--text-muted)] mb-2">
                        Otros tonos clásicos
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {VINTAGE_PALETTES.filter((p) => p.group === 'vintage').map((p) => {
                          const selected = design.paletteId === p.id && !design.customBg;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setPalette(p.id)}
                              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 hover:border-[var(--accent)]/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center -space-x-1.5">
                                  {p.swatch.map((hex, i) => (
                                    <span
                                      key={i}
                                      className="w-5 h-5 rounded-full border border-white/40"
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </div>
                                {selected && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                              </div>
                              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                                {p.label}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                                {p.subtitle}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Custom Background & Text Color Pickers */}
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/45 p-4 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Color de fondo sugerido (cambia la pizarra también)
                      </h3>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                        <span>Libre</span>
                        <input
                          type="color"
                          value={activeBg}
                          onChange={(e) => setCustomBg(e.target.value)}
                          className="w-6 h-6 rounded border border-[var(--border-hairline)] cursor-pointer bg-transparent p-0"
                          aria-label="Color de fondo personalizado"
                        />
                        {design.customBg && (
                          <button
                            type="button"
                            onClick={() => setCustomBg(null)}
                            className="underline text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {SUGGESTED_BG_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setCustomBg(c.hex)}
                          title={c.label}
                          className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                            activeBg.toLowerCase() === c.hex.toLowerCase()
                              ? 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--surface-panel)] ring-[var(--accent)] border-white'
                              : 'border-[var(--border-hairline)] hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-hairline)]/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Color de letras
                      </h3>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                        <span>Libre</span>
                        <input
                          type="color"
                          value={activeText}
                          onChange={(e) => setCustomText(e.target.value)}
                          className="w-6 h-6 rounded border border-[var(--border-hairline)] cursor-pointer bg-transparent p-0"
                          aria-label="Color de texto personalizado"
                        />
                        {design.customText && (
                          <button
                            type="button"
                            onClick={() => setCustomText(null)}
                            className="underline text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {SUGGESTED_TEXT_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setCustomText(c.hex)}
                          title={c.label}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all ${
                            activeText.toLowerCase() === c.hex.toLowerCase()
                              ? 'border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-[var(--border-hairline)]/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Color de papel (hojas y nota de pizarra)
                      </h3>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                        <span>Libre</span>
                        <input
                          type="color"
                          value={activePaperBg}
                          onChange={(e) => setCustomPaper(e.target.value)}
                          className="w-6 h-6 rounded border border-[var(--border-hairline)] cursor-pointer bg-transparent p-0"
                          aria-label="Color de papel personalizado"
                        />
                        {design.customPaper && (
                          <button
                            type="button"
                            onClick={() => setCustomPaper(null)}
                            className="underline text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {SUGGESTED_PAPER_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setCustomPaper(c.hex)}
                          title={c.label}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all ${
                            activePaperBg.toLowerCase() === c.hex.toLowerCase() && design.customPaper
                              ? 'border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-[var(--border-hairline)]/50 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Fondo de pizarra (sincronizado en todos tus dispositivos)
                      </h3>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                        <span>Libre</span>
                        <input
                          type="color"
                          value={activeBoardBg}
                          onChange={(e) => setCustomBoardBg(e.target.value)}
                          className="w-6 h-6 rounded border border-[var(--border-hairline)] cursor-pointer bg-transparent p-0"
                          aria-label="Color de fondo de pizarra personalizado"
                        />
                        {design.customBoardBg && (
                          <button
                            type="button"
                            onClick={() => setCustomBoardBg(null)}
                            className="underline text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {SUGGESTED_BOARD_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setCustomBoardBg(c.hex)}
                          title={c.label}
                          className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                            activeBoardBg.toLowerCase() === c.hex.toLowerCase() && design.customBoardBg
                              ? 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--surface-panel)] ring-[var(--accent)] border-white'
                              : 'border-[var(--border-hairline)] hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                      {BOARD_STYLES.map((bs) => {
                        const active = (design.boardStyle || 'dots') === bs.id;
                        return (
                          <button
                            key={bs.id}
                            type="button"
                            onClick={() => setBoardStyle(bs.id)}
                            className={`rounded-xl border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)]/60'
                            }`}
                          >
                            <p className="text-[11px] font-semibold leading-tight">{bs.label}</p>
                            <p className="text-[10px] text-[var(--text-muted)] leading-tight mt-0.5">{bs.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                <section className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Fondos de pantalla sugeridos
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {WALLPAPERS.map((wp) => {
                      const selected = design.wallpaperId === wp.id;
                      const bg = theme === 'dark' ? wp.previewStyle.dark : wp.previewStyle.light;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => setWallpaper(wp.id)}
                          className={`rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                            selected
                              ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                              : 'border-[var(--border-hairline)] hover:border-[var(--accent)]/60'
                          }`}
                        >
                          <div
                            className="h-12 w-full bg-[var(--surface-canvas)] relative"
                            style={{
                              backgroundImage: bg,
                              backgroundSize: wp.size || 'auto',
                            }}
                          >
                            {selected && (
                              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
                          <div className="p-2 bg-[var(--surface-panel)]">
                            <p className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                              {wp.label}
                            </p>
                            <p className="text-[10px] text-[var(--text-muted)] truncate">
                              {wp.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Bordes de página
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {BORDER_STYLES.map((b) => {
                      const selected = design.borderStyle === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setBorderStyle(b.id)}
                          className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                            selected
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                              : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)]/60'
                          }`}
                        >
                          <div className="relative h-10 rounded-lg bg-[var(--surface-canvas)] overflow-hidden mb-2">
                            <PageFrame borderStyle={b.id} />
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {b.label}
                            </p>
                            {selected && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Tipografías propuestas ({FONT_OPTIONS.length} estilos)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {FONT_OPTIONS.map((f) => {
                      const selected = design.fontId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFontId(f.id)}
                          className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                            selected
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                              : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/50 hover:border-[var(--accent)]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="text-lg font-semibold text-[var(--text-primary)] leading-tight"
                              style={{ fontFamily: f.family }}
                            >
                              Aa · {f.label}
                            </span>
                            {selected && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                          </div>
                          <p
                            className="mt-1.5 text-xs text-[var(--text-secondary)] truncate"
                            style={{ fontFamily: f.family }}
                          >
                            {f.sample}
                          </p>
                          <p className="mt-1 text-[10px] text-[var(--text-muted)]">{f.subtitle}</p>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 4: NOTIFICACIONES */}
            {tab === 'notifications' && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        Avisos de recordatorios
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Estado del navegador:{' '}
                        <span className="font-semibold text-[var(--text-primary)]">
                          {notifPerm === 'granted'
                            ? 'Permitidas'
                            : notifPerm === 'denied'
                            ? 'Bloqueadas'
                            : notifPerm === 'unsupported'
                            ? 'No soportadas'
                            : 'Sin configurar'}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                        <button
                          type="button"
                          onClick={handleRequestNotifications}
                          className="px-3.5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
                        >
                          Permitir avisos
                        </button>
                      )}
                      {notifPerm === 'granted' && (
                        <button
                          type="button"
                          onClick={handleTestNotification}
                          className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                        >
                          Enviar prueba
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-[var(--border-hairline)]/60">
                    <label className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Activar alertas de recordatorios
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Muestra avisos en este dispositivo antes de cada evento.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifPrefs.enabled}
                        onChange={(e) => setNotifPrefs({ enabled: e.target.checked })}
                        className="w-4 h-4 accent-[var(--accent)]"
                      />
                    </label>

                    <label className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Sonido sutil al avisar
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Permite el sonido del sistema cuando llegue una alerta.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifPrefs.sound}
                        onChange={(e) => setNotifPrefs({ sound: e.target.checked })}
                        className="w-4 h-4 accent-[var(--accent)]"
                      />
                    </label>

                    <label className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Modo silencio nocturno (22:00 – 07:30)
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Evita interrupciones fuera de tu horario activo.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifPrefs.quietHours}
                        onChange={(e) => setNotifPrefs({ quietHours: e.target.checked })}
                        className="w-4 h-4 accent-[var(--accent)]"
                      />
                    </label>

                    <div className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Anticipación del aviso
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Cuánto tiempo antes quieres recibir cada recordatorio.
                        </p>
                      </div>
                      <select
                        value={notifPrefs.leadMinutes}
                        onChange={(e) =>
                          setNotifPrefs({
                            leadMinutes: Number(e.target.value) as 0 | 5 | 15 | 30 | 60,
                          })
                        }
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] px-3 py-1.5 text-xs outline-none cursor-pointer"
                      >
                        <option value={0}>A la hora exacta</option>
                        <option value={5}>5 minutos antes</option>
                        <option value={15}>15 minutos antes</option>
                        <option value={30}>30 minutos antes</option>
                        <option value={60}>1 hora antes</option>
                      </select>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 5: TUTORIAL */}
            {tab === 'tutorial' && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    Guía rápida de Vela
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Todo lo que necesitas para escribir con Apple Pencil, usar el teclado y sincronizar tus días entre iPad y PC sin perder nada.
                  </p>
                </section>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      icon: <PenTool className="w-4 h-4 text-[var(--accent)]" />,
                      title: '1. Apple Pencil sin interferencias',
                      body: 'Activa el botón «Solo lápiz» en la barra superior para apoyar la palma en la pantalla sin rayar ni mover la hoja. Cambia entre pluma fina, bolígrafo, caligrafía, pincel o resaltador.',
                    },
                    {
                      icon: <Highlighter className="w-4 h-4 text-[#B5893D]" />,
                      title: '2. Texto con teclado y globo flotante',
                      body: 'Pulsa «Teclado» para escribir en cualquier hoja o nota fijada. Toca el icono de subrayado junto a Teclado para abrir el globo flotante con subrayado inferior, superior, tachado y colores fluorescentes.',
                    },
                    {
                      icon: <SlidersHorizontal className="w-4 h-4 text-[var(--sage)]" />,
                      title: '3. Más espacio para escribir',
                      body: 'Usa la flecha hacia arriba en la barra superior para contraer lápices y colores a la franja mínima «Herramientas». También puedes ocultar el encabezado completo para usar toda la hoja.',
                    },
                    {
                      icon: <Calendar className="w-4 h-4 text-[var(--accent)]" />,
                      title: '4. Hoy, Semana y Mes',
                      body: 'Desliza con el dedo entre días, semanas o meses cuando no estés en modo lápiz. En «Mes», toca cualquier día para abrir el resumen, borrar pendientes individuales o limpiar todo lo escrito de ese día.',
                    },
                    {
                      icon: <Cloud className="w-4 h-4 text-[var(--sage)]" />,
                      title: '5. Guardado y sesión activa',
                      body: 'Cada trazo y texto se guarda automáticamente en la nube. Revisa el indicador verde de nube en la barra lateral o superior. Aunque cambies de app o se corte internet, tus cambios quedan protegidos localmente.',
                    },
                    {
                      icon: <BookOpen className="w-4 h-4 text-[var(--accent)]" />,
                      title: '6. Plantillas, stickers y PDF',
                      body: 'Crea actas, checklists, asistencias y minutas desde «Plantillas». Inserta stickers laborales o de fechas importantes, protege páginas con PIN/huella y descarga cualquier hoja en PDF.',
                    },
                  ].map((step) => (
                    <div
                      key={step.title}
                      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/55 p-4 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[var(--surface-panel)] border border-[var(--border-hairline)] inline-flex items-center justify-center shrink-0">
                          {step.icon}
                        </span>
                        <h4 className="text-xs font-bold text-[var(--text-primary)]">{step.title}</h4>
                      </div>
                      <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                        {step.body}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-[var(--sage)]/35 bg-[var(--sage)]/10 p-4 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[var(--sage)] shrink-0 mt-0.5" />
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                    <strong>Consejo para iPad:</strong> Si necesitas agregar más texto cuando se llena la pantalla, usa el botón <strong>+ Hoja</strong> para continuar en una nueva página sin perder el formato fijo.
                  </p>
                </div>
              </div>
            )}

            {/* TAB 6: ACERCA DE */}
            {tab === 'about' && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/65 p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <VelaLogo size="md" />
                      <p className="text-xs text-[var(--text-secondary)] mt-2">
                        Agenda digital futurista, cuadernos personalizables y pizarra sincronizada para iPad y PC.
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)] tabular-nums">
                      Versión 3.2
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-hairline)]/60">
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-3.5 space-y-1">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Creadora
                      </p>
                      <p className="font-display text-base font-bold text-[var(--text-primary)]">
                        Daniela Roa V.
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-3.5 space-y-1">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Fecha de creación
                      </p>
                      <p className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                        Diciembre 2026
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-3.5 space-y-1">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Última actualización
                      </p>
                      <p className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                        30 de diciembre de 2026
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Estado de sincronización en la nube
                    </p>
                    <CloudSyncBadge />
                  </div>
                </section>

                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/55 p-4 sm:p-5 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Novedades de esta actualización
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc list-inside leading-relaxed">
                    <li>Calendario adaptado a Chile con feriados, santoral diario y domingos en rojo.</li>
                    <li>Lista del día integrada directamente dentro de la hoja y reflejada en Semana y Mes.</li>
                    <li>Cuadernos unificados y personalizables (color, fondo, líneas, ícono, fuente y marco).</li>
                    <li>Trazos de Apple Pencil con proporción exacta entre iPad y PC.</li>
                    <li>Copiar y pegar todo tipo de contenido entre Hoy, Semana y Mes.</li>
                    <li>Tema estético (colores, fuente y papel) sincronizado en todos tus dispositivos.</li>
                  </ul>
                </section>
              </div>
            )}

            {/* TAB 7: RESTAURAR */}
            {tab === 'reset' && (
              <div className="space-y-4">
                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Descargar copia de respaldo
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Guarda un archivo JSON con todos tus cuadernos, páginas, notas y recordatorios.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exportar JSON</span>
                  </button>
                </section>

                <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 divide-y divide-[var(--border-hairline)]/60 overflow-hidden">
                  <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Restaurar personalización
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Vuelve a la paleta, fondo, borde y tipografía predeterminados.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        resetDesign();
                        showNotice('Diseño restablecido a valores originales.');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      Restablecer
                    </button>
                  </div>

                  <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Restaurar notificaciones
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Reinicia el tiempo de anticipación, sonido y silencio nocturno.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        resetNotifPrefs();
                        showNotice('Preferencias de notificaciones reiniciadas.');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      Restablecer
                    </button>
                  </div>

                  <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#A85858]">
                        Restablecer PIN y bloqueos de este dispositivo
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Elimina el código local, la huella registrada y desbloquea todas las páginas. No borra tus notas.
                      </p>
                    </div>
                    {confirmResetKey === 'security' ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            resetSecurity();
                            setConfirmResetKey(null);
                            showNotice('Bloqueos locales y PIN eliminados.');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#A85858] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetKey(null)}
                          className="px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResetKey('security')}
                        className="px-3 py-1.5 rounded-lg border border-[#A85858]/40 text-xs font-medium text-[#A85858] hover:bg-[#A85858]/10 cursor-pointer"
                      >
                        Limpiar bloqueos
                      </button>
                    )}
                  </div>

                  <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Recargar aplicación
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Refresca la conexión en tiempo real y la caché visual.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Recargar</span>
                    </button>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-[var(--border-hairline)] bg-[var(--surface-sidebar)] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
            <span className="truncate">
              {userPrefs.deviceLabel || 'Dispositivo actual'} · {user?.email || ''}
            </span>
            <button
              type="button"
              onClick={() => setTab('about')}
              className="shrink-0 opacity-60 hover:opacity-100 hover:text-[var(--accent)] transition-opacity cursor-pointer"
              title="Acerca de Vela"
            >
              Daniela Roa V. · Dic 2026
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>

      {showPinSetup && (
        <PageLockSetupModal
          onClose={() => setShowPinSetup(false)}
          onDone={() => showNotice('Configuración de seguridad actualizada.')}
        />
      )}
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modal, document.body);
};
