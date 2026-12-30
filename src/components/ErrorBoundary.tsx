import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Error inesperado' };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Ocurrió un inconveniente al cargar o guardar tus datos.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error && String(parsed.error).includes('Quota exceeded')) {
          friendly = 'Se alcanzó el límite diario de cuota en la nube. Intenta nuevamente mañana.';
        } else if (parsed?.error && String(parsed.error).includes('permission')) {
          friendly = 'Tu sesión no tiene permisos para acceder a este recurso. Vuelve a iniciar sesión.';
        }
      } catch {
        // non-JSON message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--surface-canvas)] p-6">
          <div className="max-w-md w-full rounded-2xl bg-[var(--surface-panel)] border border-[var(--border-hairline)] p-8 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[var(--text-primary)]">
              Algo interrumpió la agenda
            </h2>
            <p className="mt-3 text-sm text-[var(--text-secondary)]">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold transition-colors cursor-pointer"
            >
              Recargar Vela
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
