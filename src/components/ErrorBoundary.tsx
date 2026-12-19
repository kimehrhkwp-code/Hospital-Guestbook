import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Application Error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#E2E8E5] rounded-2xl p-8 text-center">
            <h1 className="font-display-serif text-xl font-semibold text-[#192421]">
              화면을 불러오지 못했습니다
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5A6B66]">
              일시적인 오류가 발생했습니다. 페이지를 새로고침하면 다시 이용하실 수 있습니다.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E6B62] text-white text-sm font-medium hover:bg-[#16544D] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B62]/40 focus-visible:ring-offset-2"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>새로고침</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
