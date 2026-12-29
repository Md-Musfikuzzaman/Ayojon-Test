import { ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Colors } from "../../constants/theme";
import Card from "../ui/card";
import Banner from "../ui/banner";
import Button from "../ui/button";
export default function Panel({title,children,loading=false,error="",retry,success=""}:{title:string;children?:ReactNode;loading?:boolean;error?:string;retry?:()=>void;success?:string}) {
 return <Card style={{marginVertical:10,gap:10}}>
    <Text style={{fontSize:18,fontWeight:"700",color:Colors.text}}>{title}</Text>
    {success?<Banner type="success" message={success}/>:null}
    {error?<View style={{gap:8}}><Banner type="error" message={error}/>{retry?<Button title="Retry" variant="secondary" onPress={retry}/>:null}</View>:null}
    {loading?<ActivityIndicator color={Colors.primary}/>:children}
  </Card>;
}
