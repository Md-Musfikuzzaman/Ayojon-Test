import { View } from "react-native";
import { MapProps, mapUrl } from "./place-map-url";
export default function PlaceMap(props:MapProps) {
  const uri=mapUrl(props);
  return <View style={{height:260,borderRadius:12,overflow:"hidden",marginVertical:10}}>
    <iframe key={uri} title="Event location map" src={uri} style={{border:0,width:"100%",height:"100%"}} />
  </View>;
}
