import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Errore imprevisto durante la sincronizzazione dati.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const rawMsg = String(this.state.message || '');
      const isDbError = /firestore|firebase|sql|postgres|neon|database|network|fetch|permission/i.test(rawMsg);
      let title = isDbError ? 'Avviso Connessione Dati' : 'Errore Interfaccia Temporaneo';
      let friendlyMsg = isDbError
        ? 'Si è verificato un problema temporaneo con il collegamento al database.'
        : 'Si è verificato un errore imprevisto nell’interfaccia. Ricarica la pagina per ripristinare la vista.';
      try {
        const parsed = JSON.parse(rawMsg);
        if (parsed?.error) {
          friendlyMsg = String(parsed.error);
          title = 'Avviso Connessione Dati';
        }
      } catch {
        // Not a JSON FirestoreErrorInfo string
      }

      return (
        <div className="min-h-screen w-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-mono">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-base font-bold text-white">{title}</h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{friendlyMsg}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Ricarica Applicazione</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
