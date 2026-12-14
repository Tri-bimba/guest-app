import React from 'react';
import { logError } from '../lib/posthog';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[guest-app ErrorBoundary]:', error, errorInfo);
    logError(error, { source: 'error_boundary', path: window.location.pathname, componentStack: errorInfo?.componentStack?.slice(0, 2000) });
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && this.props.locationKey && prevProps.locationKey !== this.props.locationKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoBack = () => {
    this.setState({ hasError: false, error: null });
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/';
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
          padding: '24px',
          fontFamily: 'Inter, sans-serif',
          color: '#0f172a'
        }}>
          <div style={{
            maxWidth: '420px',
            width: '100%',
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: '24px',
            padding: '36px 24px',
            textAlign: 'center',
            boxShadow: '0 12px 36px rgba(15, 23, 42, 0.08)'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🍽️</div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 10px' }}>
              Menu Temporarily Unavailable
            </h2>
            <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.5, margin: '0 0 24px' }}>
              Something went wrong while loading this page. You can return to the menu or refresh.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                onClick={this.handleGoBack}
                style={{
                  width: '100%',
                  background: '#0f172a',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '12px 20px',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.2)'
                }}
              >
                ← Return to Menu
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                style={{
                  width: '100%',
                  background: '#f1f5f9',
                  color: '#334155',
                  border: '1px solid #cbd5e1',
                  borderRadius: '12px',
                  padding: '12px 20px',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                ↻ Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
