import { useState,useEffect } from "react";
import { Text, Alert } from "react-native";
import { useApiData } from "../../hooks/use-api-data";
import api,{apiError} from "../../services/api";
import Button from "../ui/button";
import FormField from "../ui/form-field";
import Panel from "./panel";
// Member 3 N2
export default function AttendeeNotePanel({ticketId}:{ticketId:string}){
 const path="/features/tickets/"+ticketId+"/note";
 const {data,loading,error,load}=useApiData<{note:string}>(path);
 const [note,setNote]=useState("");
 const [busy,setBusy]=useState(false);
 const [failure,setFailure]=useState("");
 const [success,setSuccess]=useState("");
 useEffect(()=>{setNote(data?.note||"");},[data]);
 async function save(remove=false){
  if(!remove&&!note.trim()){setFailure("Enter a note.");return;}
  setBusy(true);setFailure("");setSuccess("");
  try{const {data:result}=remove?await api.delete(path):await api.patch(path,{note});await load();setSuccess(result.message);}
  catch(err){setFailure(apiError(err));}finally{setBusy(false);}
 }
 return <Panel title="Private attendee note" loading={loading} error={failure||error} retry={load} success={success}>
  <Text>Only the event organizer can see this note.</Text>
  <FormField label="Note" multiline value={note} onChangeText={setNote}/>
  <Button title="Save note" loading={busy} onPress={()=>save()}/>
  {data?.note?<Button title="Delete note" variant="danger" disabled={busy} onPress={()=>Alert.alert("Delete note?","This removes the saved note.",[{text:"Cancel"},{text:"Delete",onPress:()=>save(true)}])}/>:null}
 </Panel>;
}
