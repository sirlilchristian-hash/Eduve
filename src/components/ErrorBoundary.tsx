import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = `Access or sync error (${parsed.operationType} on ${parsed.path}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-neutral-900 border border-neutral-800 rounded-xl p-8">
            <p className="text-xs font-mono uppercase tracking-widest text-[#D91E2A] mb-2">
              Service Notice
            </p>
            <h1 className="text-2xl font-display font-bold mb-3">
              We hit a temporary interruption
            </h1>
            <p className="text-sm text-neutral-300 leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Reload Eduve Portal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
