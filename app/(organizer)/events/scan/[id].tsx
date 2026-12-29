import { CameraView, useCameraPermissions } from "expo-camera";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Text, View, Linking } from "react-native";
import Button from "../../../../components/ui/button";
import FormField from "../../../../components/ui/form-field";
import Screen from "../../../../components/ui/screen";
import ScreenHeader from "../../../../components/ui/screen-header";
import Banner from "../../../../components/ui/banner";
import { useApp } from "../../../../context/app-context";
import api, { apiError } from "../../../../services/api";
import { normaliseTicketId, validateTicketId } from "../../../../utils/validation";
import { useIsFocused } from "@react-navigation/native";

export default function ScanTicketScreen() {
  const { id } = useLocalSearchParams<{id:string}>();
  const {state,currentUser,refresh}=useApp();
  const [permission,requestPermission]=useCameraPermissions();
  const [cameraOpen,setCameraOpen]=useState(false);
  const [ticketInput,setTicketInput]=useState("");
  const [checking,setChecking]=useState(false);
  const [error,setError]=useState("");
  const locked=useRef(false);
  const focused=useIsFocused();
  const event=state.events.find(e=>e.id===id);
  async function check(input:string) {
    if (locked.current) return;
    const ticketId=normaliseTicketId(input);
    const invalid=validateTicketId(ticketId);
    if(invalid){setError(invalid);return;}
    locked.current=true;setChecking(true);setError("");setCameraOpen(false);
    try {
      const {data}=await api.post("/bookings/check-in",{eventId:id,ticketId});
      await refresh();
      setTicketInput("");
      router.push({pathname:"/events/check-in/[ticketId]",params:{ticketId,eventId:id,outcome:data.outcome,reason:data.reason}});
    } catch(err){setError(apiError(err));}
    finally {locked.current=false;setChecking(false);}
  }
  async function openCamera() {
    try {
      const result=permission?.granted?permission:await requestPermission();
      if(result.granted) {setCameraOpen(true);setError("");}
      else setError("Camera permission denied. Enter a ticket ID manually, or enable camera in Settings.");
    } catch {setError("Camera is unavailable. Use manual ticket ID entry.");}
  }
  if(!event||event.organizerId!==currentUser?.id) return <Screen><Text>Event not available.</Text></Screen>;
  return <Screen scroll>
    <ScreenHeader title="Scan ticket" subtitle={event.title}/>
    {error?<Banner type="error" message={error}/>:null}
    {cameraOpen&&focused&&permission?.granted ? <View style={{height:260,borderRadius:18,overflow:"hidden",marginBottom:10}}>
      <CameraView style={{flex:1}} facing="back" barcodeScannerSettings={{barcodeTypes:["qr"]}} onBarcodeScanned={checking?undefined:({data})=>{setTicketInput(data);void check(data);}}/>
    </View>:null}
    <Button title={cameraOpen?"Close camera":"Open QR scanner"} onPress={cameraOpen?()=>setCameraOpen(false):openCamera} icon="qr-code-outline" disabled={checking}/>
    {permission&&!permission.canAskAgain&&!permission.granted?<Button title="Open settings" variant="secondary" onPress={()=>void Linking.openSettings()}/>:null}
    <Text style={{marginTop:18,marginBottom:10}}>Or type the ticket ID shown below the QR.</Text>
    <FormField label="Ticket ID" value={ticketInput} onChangeText={setTicketInput} autoCapitalize="characters" placeholder="AYO-1024"/>
    <Button title="Check in" onPress={()=>check(ticketInput)} loading={checking}/>
  </Screen>;
}
