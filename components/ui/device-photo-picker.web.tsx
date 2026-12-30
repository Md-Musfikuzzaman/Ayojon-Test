import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useEffect, useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import api, { apiError } from "../../services/api";
import { Colors, Radius } from "../../constants/theme";
import Button from "./button";

interface Props { onChange:(url:string)=>void; onBusyChange:(busy:boolean)=>void; avatar?:boolean; disabled?:boolean }

// Web gallery uses the file picker. Camera uses the browser's actual webcam.
export default function DevicePhotoPicker({onChange,onBusyChange,avatar=false,disabled}:Props) {
  const [busy,setBusy]=useState(false);
  const [open,setOpen]=useState(false);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState("");
  const video=useRef<HTMLVideoElement>(null);
  const stream=useRef<MediaStream|null>(null);
  useEffect(() => {
    if (!open) return;
    let canceled=false;
    if (!navigator.mediaDevices?.getUserMedia) { setError("Camera needs a secure browser connection (HTTPS or localhost)."); return; }
    navigator.mediaDevices.getUserMedia({video:{facingMode:avatar?"user":"environment"},audio:false}).then(media=>{
      if(canceled){media.getTracks().forEach(t=>t.stop());return;}
      stream.current=media;
      if(video.current){video.current.srcObject=media;void video.current.play().catch(()=>setError("Camera preview could not start."));}
    }).catch(()=>{ if(!canceled)setError("Camera unavailable. Connect a webcam and allow camera permission, or use Gallery."); });
    return ()=>{canceled=true;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;};
  },[open,avatar]);
  const upload=async (base64:string) => {
    if(!base64||base64.length>1_400_000)throw new Error("Photo is too large. Choose a smaller image.");
    const {data}=await api.post<{path:string}>("/media",{image:base64});
    onChange(api.defaults.baseURL!.replace(/\/$/,"")+data.path);
  };
  const run=async (work:()=>Promise<void>)=>{
    setError("");setBusy(true);onBusyChange(true);
    try{await work();}catch(e){setError(apiError(e));}finally{setBusy(false);onBusyChange(false);}
  };
  const choose=()=>void run(async()=>{
    const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:["images"],quality:0.85});
    if(result.canceled)return;
    const asset=result.assets[0], max=avatar?480:1200;
    const ctx=ImageManipulator.manipulate(asset.uri);
    if(Math.max(asset.width,asset.height)>max)ctx.resize(asset.width>=asset.height?{width:max}:{height:max});
    const image=await ctx.renderAsync(), jpeg=await image.saveAsync({format:SaveFormat.JPEG,compress:0.7,base64:true});
    await upload(jpeg.base64||"");
  });
  const capture=()=>void run(async()=>{
    const v=video.current;if(!v||!v.videoWidth||!v.videoHeight)throw new Error("Camera is not ready.");
    const canvas=document.createElement("canvas"), scale=Math.min(1,(avatar?480:1200)/Math.max(v.videoWidth,v.videoHeight));
    canvas.width=Math.round(v.videoWidth*scale);canvas.height=Math.round(v.videoHeight*scale);
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Cannot capture image.");
    ctx.drawImage(v,0,0,canvas.width,canvas.height);
    const base64=canvas.toDataURL("image/jpeg",0.7).split(",")[1];
    await upload(base64);setOpen(false);setReady(false);
  });
  const close=()=>{setOpen(false);setReady(false);setError("");};
  return <View>
    <View style={styles.row}>
      <Button title="Camera" icon="camera-outline" size="sm" variant="secondary" style={styles.flex} disabled={busy||disabled} onPress={()=>{setReady(false);setError("");setOpen(true);}}/>
      <Button title="Gallery" icon="images-outline" size="sm" variant="secondary" style={styles.flex} disabled={busy||disabled} onPress={choose}/>
    </View>
    {error&&!open?<Text style={styles.error}>{error}</Text>:null}
    <Modal visible={open} transparent animationType="fade" onRequestClose={()=>{if(!busy)close();}}>
      <View style={styles.overlay}><View style={styles.dialog}>
        <Text style={styles.title}>Take a photo</Text>
        {open?<video ref={video} muted playsInline autoPlay onLoadedData={()=>setReady(true)} style={{width:"100%",maxHeight:320,backgroundColor:"#172033",borderRadius:12}}/>:null}
        {error?<Text style={styles.error}>{error}</Text>:null}
        <View style={styles.row}><Button title="Cancel" variant="secondary" style={styles.flex} disabled={busy} onPress={close}/><Button title="Capture" icon="camera" style={styles.flex} disabled={!ready} loading={busy} onPress={capture}/></View>
      </View></View>
    </Modal>
  </View>;
}
const styles=StyleSheet.create({row:{flexDirection:"row",gap:8,marginVertical:10},flex:{flex:1},overlay:{flex:1,justifyContent:"center",alignItems:"center",backgroundColor:"#0008",padding:16},dialog:{backgroundColor:Colors.surface,maxWidth:480,width:"100%",borderRadius:Radius.xl,padding:16},title:{fontWeight:"700",fontSize:18,color:Colors.text,marginBottom:12},error:{color:Colors.danger,marginVertical:8}});
