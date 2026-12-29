import { AppEvent, Booking, SavedEvent, User } from "../types/models";
export interface AppState {
  currentUserId: string | null;
  users: User[];
  events: AppEvent[];
  bookings: Booking[];
  saved: SavedEvent[];
}
export const INITIAL_STATE: AppState = { currentUserId: null, users: [], events: [], bookings: [], saved: [] };
export type AppAction = { type: "LOAD"; payload: AppState } | { type: "LOGOUT" };
// Pure reducer. Only successful server responses replace the shared store.
export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "LOAD": return action.payload;
    case "LOGOUT": return INITIAL_STATE;
    default: return state;
  }
}
