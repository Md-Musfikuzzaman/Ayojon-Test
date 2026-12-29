import { useState } from "react";
import { Text, Alert } from "react-native";
import { useApiData } from "../../hooks/use-api-data";
import api,{apiError} from "../../services/api";
import Button from "../ui/button";
import Panel from "./panel";
type Waitlist={joined:boolean;position:number;total:number};
// Member 2 N1
export default function WaitlistPanel({eventId,canJoin}:{eventId:string;canJoin:boolean}){
 const path="/features/events/"+eventId+"/waitlist";
 const {data,loading,error,load}=useApiData<Waitlist>(path);
 const [busy,setBusy]=useState(false);
 const [failure,setFailure]=useState("");
 const [success,setSuccess]=useState("");
 async function update(leave:boolean){
  setBusy(true);setFailure("");setSuccess("");
  try{const {data:result}=leave?await api.delete(path):await api.post(path);await load();setSuccess(result.message);}
  catch(err){setFailure(apiError(err));}finally{setBusy(false);}
 }
 return <Panel title="Event waitlist" loading={loading} error={failure||error} retry={load} success={success}>
  <Text>{data?.joined?"Your position: "+data.position+" of "+data.total:canJoin?"Event full. Join the waitlist to track your position.":"Waitlist is available when an open event is full."}</Text>
  {data?.joined?<><Text>Waitlist does not reserve a seat. If a seat opens, book it using the main booking button.</Text><Button title="Leave waitlist" variant="danger" loading={busy} onPress={()=>Alert.alert("Leave waitlist?","Your position will be removed.",[{text:"Cancel"},{text:"Leave",onPress:()=>update(true)}])}/></>:<Button title="Join waitlist" onPress={()=>update(false)} disabled={!canJoin||!data} loading={busy}/>}
  <Button title="Refresh position" variant="secondary" onPress={load}/>
 </Panel>;
}
