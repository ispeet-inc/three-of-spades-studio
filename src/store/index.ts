import { configureStore } from "@reduxjs/toolkit";
import tableReducer from "./viewSlice";

// A new store, for the app or for a test
export const createStore = () =>
  configureStore({
    reducer: { table: tableReducer },
    middleware: getDefaultMiddleware => getDefaultMiddleware({ thunk: false }),
  });

export const store = createStore();

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
