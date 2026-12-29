import { useState } from "react";
import api,{apiError} from "../../services/api";
import Button from "../ui/button";
import FormField from "../ui/form-field";
import Panel from "./panel";
// Member 1 N1
export default function PasswordPanel(){
 const [open,setOpen]=useState(false);
 const [current,setCurrent]=useState("");
 const [next,setNext]=useState("");
 const [confirm,setConfirm]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");
 async function save(){
  if(next.length<8||next!==confirm){setError("Use at least 8 characters and matching passwords.");return;}
  setBusy(true);setError("");setSuccess("");
  try{const {data}=await api.patch("/auth/password",{currentPassword:current,newPassword:next});setSuccess(data.message);setCurrent("");setNext("");setConfirm("");setOpen(false);}
  catch(err){setError(apiError(err));}
  finally{setBusy(false);}
 }
 return <Panel title="Account security" error={error} success={success}>
  {!open?<Button title="Change password" variant="secondary" onPress={()=>{setOpen(true);setError("");setSuccess("");}}/>:
  <>
   <FormField label="Current password" secureTextEntry value={current} onChangeText={setCurrent}/>
   <FormField label="New password" secureTextEntry value={next} onChangeText={setNext}/>
   <FormField label="Confirm password" secureTextEntry value={confirm} onChangeText={setConfirm}/>
   <Button title="Update password" onPress={save} loading={busy}/>
   <Button title="Cancel" variant="secondary" disabled={busy} onPress={()=>{setOpen(false);setCurrent("");setNext("");setConfirm("");setError("");}}/>
  </>}
 </Panel>;
}
