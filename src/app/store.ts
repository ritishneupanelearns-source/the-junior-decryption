import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { binaryReducer } from '../features/binary';
import { morseReducer } from '../features/morse';
import { passwordReducer } from '../features/password';

const rootReducer = combineReducers({
  binary: binaryReducer,
  morse: morseReducer,
  password: passwordReducer,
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
