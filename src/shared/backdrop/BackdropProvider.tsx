import { useState, type ReactNode } from 'react';
import {
  BackdropContext,
  createBackdropStore,
  type BackdropStore,
} from './backdropStore';

export function BackdropProvider({ children }: { children: ReactNode }) {
  const [store] = useState<BackdropStore>(createBackdropStore);
  return <BackdropContext.Provider value={store}>{children}</BackdropContext.Provider>;
}
