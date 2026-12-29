import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useApp } from "../context/app-context";
export function useServerLoading(reloadKey = 0) {
  const { refresh }=useApp();
  const [loading,setLoading]=useState(true);
  useFocusEffect(useCallback(()=>{
    let active=true;
    setLoading(true);
    refresh().finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[refresh,reloadKey]));
  return loading;
}
