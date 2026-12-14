import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { AppErrorBoundary } from '../shared';
import { store, type AppStore } from './store';

interface AppProvidersProps {
  children: ReactNode;
  customStore?: AppStore;
}

export function AppProviders({ children, customStore = store }: AppProvidersProps) {
  return (
    <Provider store={customStore}>
      <AppErrorBoundary>
        <BrowserRouter>{children}</BrowserRouter>
      </AppErrorBoundary>
    </Provider>
  );
}
