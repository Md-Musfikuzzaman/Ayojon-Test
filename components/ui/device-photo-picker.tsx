import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useState } from "react";
import { Alert, Linking, Platform, StyleSheet, View } from "react-native";
import api, { apiError } from "../../services/api";
import Button from "./button";

interface Props {
  onChange: (url: string) => void;
  onBusyChange: (busy: boolean) => void;
  avatar?: boolean;
  disabled?: boolean;
}

// Upload a resized JPEG to the shared REST API, never save a phone-only URI.
export default function DevicePhotoPicker({ onChange, onBusyChange, avatar = false, disabled }: Props) {
  const [busy, setBusy] = useState<"camera" | "gallery" | null>(null);
  const select = async (source: "camera" | "gallery") => {
    if (busy || disabled) return;
    setBusy(source);
    onBusyChange(true);
    try {
      if (source === "camera") {
        if (Platform.OS !== "web") {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            Alert.alert("Camera permission", "Allow camera access to take a photo.", [
              { text: "Cancel" },
              ...(permission.canAskAgain ? [] : [{ text: "Settings", onPress: () => { void Linking.openSettings(); } }]),
            ]);
            return;
          }
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ["images"], allowsEditing: avatar, aspect: avatar ? [1, 1] : [2, 1], quality: 0.85,
      };
      const result = source === "camera"
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      const maxSide = avatar ? 480 : 1200;
      const context = ImageManipulator.manipulate(asset.uri);
      if (Math.max(asset.width, asset.height) > maxSide) {
        context.resize(asset.width >= asset.height ? { width: maxSide } : { height: maxSide });
      }
      const image = await context.renderAsync();
      const jpeg = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
      if (!jpeg.base64 || jpeg.base64.length > 1_400_000) throw new Error("Photo is too large. Choose a smaller image.");
      const { data } = await api.post<{ path: string }>("/media", { image: jpeg.base64 });
      const url = api.defaults.baseURL!.replace(/\/$/, "") + data.path;
      onChange(url);
    } catch (error) {
      Alert.alert("Photo not saved", apiError(error));
    } finally {
      setBusy(null);
      onBusyChange(false);
    }
  };
  return (
    <View style={styles.row}>
      <Button title="Camera" icon="camera-outline" size="sm" variant="secondary" style={styles.button}
        disabled={!!busy || disabled} loading={busy === "camera"} onPress={() => void select("camera")} />
      <Button title="Gallery" icon="images-outline" size="sm" variant="secondary" style={styles.button}
        disabled={!!busy || disabled} loading={busy === "gallery"} onPress={() => void select("gallery")} />
    </View>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: "row", gap: 8, marginVertical: 10 }, button: { flex: 1 } });
