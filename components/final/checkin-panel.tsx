import { useState } from "react";
import { Alert, Text } from "react-native";
import { useApp } from "../../context/app-context";
import { useApiData } from "../../hooks/use-api-data";
import api,{apiError} from "../../services/api";
import Button from "../ui/button";
import Panel from "./panel";
type Entry={action:"check_in"|"undo";created_at:string};
// Member 1 N2
export default function CheckinPanel({ticketId}:{ticketId:string}){
 const {state,refresh}=useApp();
 const booking=state.bookings.find(b=>b.id===ticketId);
 const {data,loading,error,load}=useApiData<Entry[]>("/bookings/"+ticketId+"/check-in-history");
 const [busy,setBusy]=useState(false);
 const [failure,setFailure]=useState("");
 const [success,setSuccess]=useState("");
 async function undo(){
  setBusy(true);setFailure("");setSuccess("");
  try{await api.patch("/bookings/"+ticketId+"/undo-check-in");await refresh();await load();setSuccess("Check-in reversed. Ticket can be scanned again.");}
  catch(err){setFailure(apiError(err));}
  finally{setBusy(false);}
 }
 return <Panel title="Check-in correction & history" loading={loading} error={failure||error} retry={load} success={success}>
  <Text>{booking?.checkedInAt?"Currently checked in":"Not checked in"}</Text>
  <Button title="Undo check-in" variant="danger" disabled={!booking?.checkedInAt} loading={busy} onPress={()=>Alert.alert("Undo check-in?","This changes the attendance record.",[{text:"Cancel",style:"cancel"},{text:"Undo",style:"destructive",onPress:undo}])}/>
  {data?.length?data.map((entry,i)=><Text key={i}>{entry.action==="undo"?"Reversed":"Checked in"} — {new Date(entry.created_at).toLocaleString()}</Text>):<Text>No new check-in history yet.</Text>}
 </Panel>;
}
