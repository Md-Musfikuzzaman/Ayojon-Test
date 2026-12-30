import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, FontSize, Radius } from "../../constants/theme";
import Button from "./button";
import FormField from "./form-field";

const pad = (n: number) => String(n).padStart(2, "0");
function format(date: Date, mode: "date" | "time") {
  return mode === "date" ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` :
    `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function initial(value: string, mode: "date" | "time") {
  const now = new Date();
  const parts = value.split(mode === "date" ? "-" : ":").map(Number);
  if (mode === "date" && parts.length === 3 && parts.every(Number.isFinite)) return new Date(parts[0], parts[1] - 1, parts[2]);
  if (mode === "time" && parts.length === 2 && parts.every(Number.isFinite)) now.setHours(parts[0], parts[1], 0, 0);
  return now;
}
interface Props {
  mode: "date" | "time";
  value: string;
  onChange: (value: string) => void;
  error?: string;
  minimumDate?: Date;
}
export default function DateTimeField({ mode, value, onChange, error, minimumDate }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(new Date());
  const label = mode === "date" ? "Date" : "Start time";
  const icon = mode === "date" ? "calendar-outline" : "time-outline";
  const show = () => {
    const parsed = initial(value, mode);
    const selected = minimumDate && mode === "date" && parsed < minimumDate ? minimumDate : parsed;
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: selected, mode, display: mode === "date" ? "calendar" : "spinner",
        is24Hour: true, minimumDate: mode === "date" ? minimumDate : undefined,
        onChange: (event, date) => { if (event.type === "set" && date) onChange(format(date, mode)); },
      });
    } else { setDraft(selected); setOpen(true); }
  };
  if (Platform.OS === "web") return <FormField label={label} icon={icon} value={value} onChangeText={onChange}
    placeholder={mode === "date" ? "YYYY-MM-DD" : "HH:MM"} error={error} />;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={show}
        style={[styles.box, error && { borderColor: Colors.danger }]}>
        <Ionicons name={icon} size={18} color={Colors.primary} />
        <Text style={{ color: value ? Colors.text : Colors.textLight, flex: 1 }}>{value || (mode === "date" ? "Select date" : "Select time")}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {Platform.OS === "ios" && open ? <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}><View style={styles.dialog}>
          <Text style={styles.label}>{label}</Text>
          <DateTimePicker value={draft} mode={mode} display={mode === "date" ? "inline" : "spinner"}
            minimumDate={mode === "date" ? minimumDate : undefined} themeVariant="light"
            onChange={(_, date) => { if (date) setDraft(date); }} />
          <View style={styles.row}>
            <Button title="Cancel" variant="secondary" style={{flex:1}} onPress={() => setOpen(false)} />
            <Button title="Done" style={{flex:1}} onPress={() => { onChange(format(draft, mode)); setOpen(false); }} />
          </View>
        </View></View>
      </Modal> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  field: { marginBottom: 16 }, label: { color: Colors.text, fontWeight: "600", fontSize: FontSize.small, marginBottom: 8 },
  box: { minHeight: 52, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg, backgroundColor: Colors.surface, paddingHorizontal: 12, gap: 8, flexDirection: "row", alignItems: "center" },
  error: { color: Colors.danger, fontSize: FontSize.caption, marginTop: 6 },
  overlay: { flex: 1, backgroundColor: "#0008", alignItems: "center", justifyContent: "center", padding: 16 },
  dialog: { backgroundColor: Colors.surface, padding: 16, borderRadius: Radius.xl, width: "100%", maxWidth: 400 },
  row: { flexDirection: "row", gap: 8, marginTop: 12 },
});
