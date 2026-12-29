import QRCode from "react-native-qrcode-svg";
import { View } from "react-native";
export default function TicketQr({ value }: { value: string }) {
  return <View accessible accessibilityLabel={"QR ticket "+value} style={{padding:14,backgroundColor:"white",alignSelf:"center"}}>
    <QRCode value={value} size={160} color="#161625" backgroundColor="white" />
  </View>;
}
