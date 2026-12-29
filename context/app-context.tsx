import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useReducer, useState, useCallback } from "react";
import { ActivityIndicator, View, Text, Button } from "react-native";
import axios from "axios";
import { AppEvent, Booking, EventStatus, Role, SavedEvent, User } from "../types/models";
import { appReducer, AppState, INITIAL_STATE } from "./app-reducer";
import api, { apiError, setToken } from "../services/api";
const TOKEN_KEY = "@ayojon_token";
type Mutation =
  | { type: "LOGOUT" }
  | { type: "UPDATE_PROFILE"; payload: { userId: string; name: string; phone: string; bio: string; avatarUrl: string } }
  | { type: "TOGGLE_SAVED"; payload: SavedEvent }
  | { type: "CANCEL_BOOKING"; payload: string }
  | { type: "SET_EVENT_STATUS"; payload: { eventId: string; status: EventStatus } };
interface AppContextValue {
  state: AppState;
  currentUser: User | null;
  error: string;
  refresh: () => Promise<void>;
  login: (data: {email:string;password:string}) => Promise<User>;
  register: (data: {name:string;email:string;password:string;role:Role}) => Promise<User>;
  book: (data: {eventId:string;attendeeName:string;attendeeEmail:string}) => Promise<Booking>;
  saveEvent: (event: AppEvent, edit: boolean) => Promise<AppEvent>;
  dispatch: (action: Mutation) => Promise<void>;
}
const AppContext = createContext<AppContextValue | null>(null);
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, reduce] = useReducer(appReducer, INITIAL_STATE);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState("");
  const [startupError, setStartupError] = useState("");
  const clearSession = useCallback(async () => {
    setToken(null);
    await AsyncStorage.removeItem(TOKEN_KEY);
    reduce({type:"LOGOUT"});
    setError("");
  }, []);
  const refresh = useCallback(async () => {
    try {
      const {data} = await api.get<AppState>("/state");
      reduce({type:"LOAD",payload:data});
      setError("");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status===401) await clearSession();
      else setError(apiError(err));
    }
  }, [clearSession]);
  const start = useCallback(async () => {
    setStarting(true); setStartupError("");
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (token) {
        setToken(token);
        const {data} = await api.get<AppState>("/state");
        reduce({type:"LOAD",payload:data});
      }
    } catch(err) {
      if (axios.isAxiosError(err) && err.response?.status===401) await clearSession();
      else setStartupError(apiError(err));
    } finally { setStarting(false); }
  }, [clearSession]);
  useEffect(()=>{void start();},[start]);
  async function authenticate(path:string, payload:object) {
    const {data} = await api.post<{user:User;token:string}>(path,payload);
    setToken(data.token);
    try {
      const result = await api.get<AppState>("/state");
      await AsyncStorage.setItem(TOKEN_KEY,data.token);
      reduce({type:"LOAD",payload:result.data});
      setError("");
      return data.user;
    } catch(err) { setToken(null); throw err; }
  }
  async function login(data: {email:string;password:string}) { return authenticate("/auth/login",data); }
  async function register(data: {name:string;email:string;password:string;role:Role}) { return authenticate("/auth/register",data); }
  async function book(payload:{eventId:string;attendeeName:string;attendeeEmail:string}) {
    const {data}=await api.post<Booking>("/bookings",payload);
    await refresh();
    return data;
  }
  async function saveEvent(event:AppEvent, edit:boolean) {
    const {data}=edit ? await api.patch<AppEvent>("/events/"+event.id,event) : await api.post<AppEvent>("/events",event);
    await refresh();
    return data;
  }
  async function dispatch(action: Mutation) {
    switch(action.type) {
      case "LOGOUT":
        try { await api.post("/auth/logout"); } finally { await clearSession(); }
        return;
      case "UPDATE_PROFILE":
        await api.patch("/auth/profile",action.payload); break;
      case "TOGGLE_SAVED": {
        const id = action.payload.eventId;
        if (state.saved.some(s=>s.eventId===id && s.userId===action.payload.userId)) await api.delete("/state/saved/"+id);
        else await api.post("/state/saved/"+id);
        break;
      }
      case "CANCEL_BOOKING":
        await api.patch("/bookings/"+action.payload+"/cancel"); break;
      case "SET_EVENT_STATUS":
        await api.patch("/events/"+action.payload.eventId+"/status",{status:action.payload.status}); break;
    }
    await refresh();
  }
  const currentUser=state.users.find(u=>u.id===state.currentUserId)||null;
  if(starting || startupError) return (
    <View style={{flex:1,justifyContent:"center",padding:24,gap:16}}>
      {starting ? <ActivityIndicator size="large"/> : <>
        <Text>{startupError}</Text><Button title="Retry connection" onPress={start}/>
        <Button title="Return to login" onPress={async()=>{await clearSession();setStartupError("");}}/>
      </>}
    </View>
  );
  return <AppContext.Provider value={{state,currentUser,error,refresh,login,register,book,saveEvent,dispatch}}>{children}</AppContext.Provider>;
}
export function useApp() {
  const ctx=useContext(AppContext);
  if(!ctx) throw new Error("useApp must be inside AppProvider");
  return ctx;
}
