import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'WebGL / Rendering error',
    };
  }

  componentDidCatch(error, info) {
    console.error('SolarSystem ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#04060c] px-6 text-center text-slate-100">
          <div className="max-w-md rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-md">
            <h2 className="text-lg font-semibold tracking-wide">
              3D Харагдацын нөөц горим / Rendering Fallback
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              3D орчныг ачаалахад саад гарлаа. Та дахин оролдох эсвэл хөтчийн WebGL тохиргоог шалгана уу.
            </p>
            <p className="mt-2 rounded bg-black/40 p-2 font-mono text-xs text-amber-300/90">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-4 rounded-xl border border-sky-400/40 bg-sky-500/20 px-4 py-2 text-sm font-medium text-sky-200 transition hover:bg-sky-500/30"
            >
              Дахин ачаалах / Retry
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}