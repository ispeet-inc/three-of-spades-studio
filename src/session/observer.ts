// Observer tabs only watch. The player's tab writes, for each seat that can be
// watched, what that seat sees, and an observer tab reads just its own
import type { Seat } from "@/engine";
import type { Table } from "@/store/viewSlice";

export const OBSERVED_SEATS: readonly Seat[] = [0, 1, 2];

export const observerKey = (seat: number) => `threeOfSpadesView-${seat}`;

// Writes what each observed seat sees. Observers make no moves
export const publishViews = (
  names: string[],
  viewOf: (seat: Seat) => Table["view"]
) => {
  try {
    for (const seat of OBSERVED_SEATS) {
      const view = viewOf(seat);
      view.game.moves = [];
      localStorage.setItem(observerKey(seat), JSON.stringify({ view, names }));
    }
  } catch (error) {
    // The game goes on without observers
    console.warn("Failed to share the game with observers:", error);
  }
};

// The saved table, or null if there is none that can be read
const parseTable = (saved: string | null): Table | null => {
  try {
    const table = saved ? (JSON.parse(saved) as Table) : null;
    const isTable = table?.view?.game && Array.isArray(table.names);
    return isTable ? table : null;
  } catch (error) {
    console.error("Failed to parse saved game:", error);
    return null;
  }
};

// Shows this seat's table now and after every change. Returns how to stop
export const watchViews = (seat: number, show: (table: Table) => void) => {
  const key = observerKey(seat);
  // Passes a saved table on, if there is one
  const read = (saved: string | null) => {
    const table = parseTable(saved);
    if (table) show(table);
  };
  // Another tab wrote to localStorage
  const onStorage = (event: StorageEvent) => {
    if (event.key === key) read(event.newValue);
  };

  read(localStorage.getItem(key));
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
};
