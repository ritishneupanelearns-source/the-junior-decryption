import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { binaryReducer } from '../features/binary';
import { morseReducer } from '../features/morse';
import { paintReducer } from '../features/paint';
import { passwordReducer } from '../features/password';

const rootReducer = combineReducers({
  binary: binaryReducer,
  morse: morseReducer,
  password: passwordReducer,
  paint: paintReducer,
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
