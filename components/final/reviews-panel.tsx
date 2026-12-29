import { useState,useEffect } from "react";
import { Text, Alert, View } from "react-native";
import { useApiData } from "../../hooks/use-api-data";
import api,{apiError} from "../../services/api";
import Button from "../ui/button";
import FormField from "../ui/form-field";
import Panel from "./panel";
type Review={name:string;rating:number;comment:string;mine:boolean};
// Member 2 N2
export default function ReviewsPanel({eventId,canReview}:{eventId:string;canReview:boolean}){
 const path="/features/events/"+eventId+"/reviews";
 const {data,loading,error,load}=useApiData<Review[]>(path);
 const [rating,setRating]=useState(5);
 const [comment,setComment]=useState("");
 const [busy,setBusy]=useState(false);
 const [failure,setFailure]=useState("");
 const [success,setSuccess]=useState("");
 useEffect(()=>{const mine=data?.find(r=>r.mine);setRating(mine?.rating??5);setComment(mine?.comment??"");},[data]);
 async function save(remove=false){
  if(!remove&&!comment.trim()){setFailure("Write a short review.");return;}
  setBusy(true);setFailure("");setSuccess("");
  try{const {data:result}=remove?await api.delete(path):await api.patch(path,{rating,comment});await load();setSuccess(result.message);}
  catch(err){setFailure(apiError(err));}finally{setBusy(false);}
 }
 const mine=data?.some(r=>r.mine);
 return <Panel title="Event reviews" loading={loading} error={failure||error} retry={load} success={success}>
  <Text>{data?.length?("Average: "+(data.reduce((sum,r)=>sum+r.rating,0)/data.length).toFixed(1)+"/5 ("+data.length+" reviews)"):"No reviews yet."}</Text>
  {data?.map((r,i)=><View key={i} style={{padding:8,backgroundColor:"#F4F0FF",borderRadius:8}}><Text style={{fontWeight:"700"}}>{r.name} · {r.rating}/5{r.mine?" (you)":""}</Text><Text>{r.comment}</Text></View>)}
  {canReview?<><Text>Rating: {rating}/5</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:5}}>{[1,2,3,4,5].map(n=><Button key={n} size="sm" title={String(n)} variant={rating===n?"primary":"secondary"} onPress={()=>setRating(n)} />)}</View>
  <FormField label="Your review" multiline value={comment} onChangeText={setComment}/>
  <Button title={mine?"Update review":"Post review"} onPress={()=>save()} loading={busy}/></>:<Text>Check in at the event to write a review.</Text>}
  {mine?<Button title="Delete my review" variant="danger" disabled={busy} onPress={()=>Alert.alert("Delete review?","This removes your review.",[{text:"Cancel"},{text:"Delete",onPress:()=>save(true)}])}/>:null}
 </Panel>;
}
