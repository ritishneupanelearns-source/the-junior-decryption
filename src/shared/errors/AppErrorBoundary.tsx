import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StateFeedback } from '../ui/StateFeedback';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('AppErrorBoundary caught an error:', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main style={{ maxWidth: '640px', margin: '3rem auto', padding: '0 1rem' }}>
          <StateFeedback
            kind="error"
            title="Byte tripped over a wire!"
            description={this.state.errorMessage}
            actionLabel="Try Again"
            onAction={this.handleReset}
          />
        </main>
      );
    }

    return this.props.children;
  }
}
