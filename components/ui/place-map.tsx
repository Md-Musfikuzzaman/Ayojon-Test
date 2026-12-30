import { WebView } from "react-native-webview";
import { StyleSheet, View } from "react-native";
import { MapProps, mapUrl } from "./place-map-url";
export default function PlaceMap(props:MapProps) {
  const uri=mapUrl(props);
  return <View style={styles.box}><WebView key={uri} source={{uri}} style={{flex:1}} originWhitelist={["https://*","http://*"]} javaScriptEnabled startInLoadingState /></View>;
}
const styles=StyleSheet.create({box:{height:260,borderRadius:12,overflow:"hidden",marginVertical:10}});
