import { useCallback, useEffect, useState } from "react";
import api,{apiError} from "../services/api";
// Week 8 pattern: GET, loading, error, response, retry.
export function useApiData<T>(path:string) {
  const [data,setData]=useState<T|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try {const res=await api.get<T>(path);setData(res.data);}
    catch(err){setError(apiError(err));}
    finally{setLoading(false);}
  },[path]);
  useEffect(()=>{void load();},[load]);
  return {data,loading,error,load};
}
