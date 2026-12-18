import React from 'react';
import { TriangleAlert } from 'lucide-react';
import { Message } from './parts';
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
    if (!this.state.hasError) return this.props.children;
    return (
      <Message icon={TriangleAlert} title="Something went wrong" text="Go back to the menu and try again.">
        <button type="button" className="gbtn" onClick={this.handleGoBack}>Back to menu</button>
        <button type="button" className="gbtn o" onClick={this.handleReload}>Reload this page</button>
      </Message>
    );
  }
}
