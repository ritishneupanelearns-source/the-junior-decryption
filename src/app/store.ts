import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { binaryReducer } from '../features/binary';

const rootReducer = combineReducers({
  binary: binaryReducer,
});

export function createAppStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
  });
}

export const store = createAppStore();

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
