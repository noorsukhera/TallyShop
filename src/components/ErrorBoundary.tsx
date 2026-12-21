import React from 'react';
import { RefreshCw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('TallyShop runtime error:', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F6F7] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="flex justify-center">
              <BrandLogo size="lg" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-gray-900">Something went wrong</h1>
              <p className="text-sm text-gray-600 leading-relaxed">
                Your shop records are safely saved on this device. Reload the app to pick up where you left off.
              </p>
            </div>
            {this.state.message && (
              <p className="text-xs font-mono text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-2.5 break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]"
            >
              <RefreshCw className="w-4 h-4" />
              Reload TallyShop
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
