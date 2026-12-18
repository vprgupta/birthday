import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-dvh w-full flex-col items-center justify-center bg-[#231C24] px-6 text-center text-[#FAF3E8]">
          <p className="font-script text-5xl text-warm-gold-gradient">Happy Birthday, Aarti!</p>
          <p className="mt-3 max-w-sm text-sm text-[#E5D5CA]">
            Something interrupted the 3D view on this browser. Tap below to reload the celebration.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-11 items-center rounded-full bg-[#D8B268] px-6 text-xs font-semibold text-[#2A1F24] transition-colors hover:bg-[#EBD094]"
          >
            Reload Celebration
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);
