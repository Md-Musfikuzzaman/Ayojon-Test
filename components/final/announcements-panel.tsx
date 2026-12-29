import { useState } from "react";
import { Text, View, Alert } from "react-native";
import { useApiData } from "../../hooks/use-api-data";
import api,{apiError} from "../../services/api";
import FormField from "../ui/form-field";
import Button from "../ui/button";
import Panel from "./panel";
type Announcement={id:string;message:string;created_at:string};
// Member 3 N1
export default function AnnouncementsPanel({eventId,editable=false}:{eventId:string;editable?:boolean}){
 const path="/features/events/"+eventId+"/announcements";
 const {data,loading,error,load}=useApiData<Announcement[]>(path);
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [failure,setFailure]=useState("");
 const [success,setSuccess]=useState("");
 async function change(id?:string){
  if(!id&&!message.trim()){setFailure("Write an announcement first.");return;}
  setBusy(true);setFailure("");setSuccess("");
  try{if(id) await api.delete(path+"/"+id);else await api.post(path,{message});setMessage("");await load();setSuccess(id?"Announcement deleted.":"Announcement published.");}
  catch(err){setFailure(apiError(err));}finally{setBusy(false);}
 }
 return <Panel title="Announcements" loading={loading} error={failure||error} retry={load} success={success}>
  {data?.length?data.map(a=><View key={a.id} style={{gap:6,padding:10,backgroundColor:"#F4F0FF",borderRadius:8}}><Text>{a.message}</Text><Text style={{fontSize:12}}>{new Date(a.created_at).toLocaleString()}</Text>{editable?<Button title="Delete" variant="danger" size="sm" disabled={busy} onPress={()=>Alert.alert("Delete announcement?","Attendees will no longer see it.",[{text:"Cancel"},{text:"Delete",onPress:()=>change(a.id)}])}/>:null}</View>):<Text>No announcements yet.</Text>}
  {editable?<><FormField label="New announcement" value={message} onChangeText={setMessage} multiline/><Button title="Publish announcement" onPress={()=>change()} loading={busy}/></>:<Button title="Refresh announcements" variant="secondary" onPress={load}/>}
 </Panel>;
}
