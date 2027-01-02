import type { LoopView } from "@/loop";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// What the screen shows: the view of the seat at the bottom, and every name
export interface Table {
  view: LoopView;
  // The name of the player in each seat: names[2] is in seat 2
  names: string[];
}

export interface TableState {
  // Null on the start screen
  current: Table | null;
}

const initialState: TableState = { current: null };

// Redux only holds the latest view. The game runs in src/loop
const viewSlice = createSlice({
  name: "table",
  initialState,
  reducers: {
    showTable: (state, action: PayloadAction<Table>) => {
      state.current = action.payload;
    },
    clearTable: state => {
      state.current = null;
    },
  },
});

export const { showTable, clearTable } = viewSlice.actions;

export default viewSlice.reducer;
