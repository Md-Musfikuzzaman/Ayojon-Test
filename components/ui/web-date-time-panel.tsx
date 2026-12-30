import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Colors, Radius } from "../../constants/theme";

const pad = (n: number) => String(n).padStart(2, "0");
const dayNumber = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
interface Props { mode: "date" | "time"; value: Date; onChange: (d: Date) => void; minimumDate?: Date }

// Browser fallback: actual calendar grid and separate scrollable hour/minute selectors.
export default function WebDateTimePanel({ mode, value, onChange, minimumDate }: Props) {
  const [month, setMonth] = useState(new Date(value.getFullYear(), value.getMonth(), 1));
  const shift = (diff: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + diff, 1));
  const year = month.getFullYear(), m = month.getMonth();
  const days = new Date(year, m + 1, 0).getDate(), blanks = month.getDay();
  const numbers = Array.from({ length: Math.ceil((blanks + days) / 7) * 7 }, (_, i) => i - blanks + 1);
  if (mode === "date") return (
    <View>
      <View style={styles.monthRow}>
        <Pressable accessibilityLabel="Previous month" accessibilityRole="button" onPress={() => shift(-1)} style={styles.nav}><Ionicons color={Colors.primary} name="chevron-back" size={22}/></Pressable>
        <Text style={styles.heading}>{month.toLocaleDateString("en-US", {month:"long",year:"numeric"})}</Text>
        <Pressable accessibilityLabel="Next month" accessibilityRole="button" onPress={() => shift(1)} style={styles.nav}><Ionicons color={Colors.primary} name="chevron-forward" size={22}/></Pressable>
      </View>
      <View style={styles.grid}>{["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => <View key={d} style={styles.cell}><Text style={styles.sub}>{d}</Text></View>)}</View>
      <View style={styles.grid}>{numbers.map((n,i) => {
        if (n < 1 || n > days) return <View key={i} style={styles.cell} />;
        const d = new Date(year,m,n), disabled = !!minimumDate && dayNumber(d)<dayNumber(minimumDate), selected=dayNumber(d)===dayNumber(value);
        return <Pressable key={i} accessibilityRole="button" accessibilityLabel={d.toDateString()} accessibilityState={{selected,disabled}} disabled={disabled} onPress={() => onChange(d)} style={[styles.cell, selected && styles.selected]}>
          <Text style={{fontWeight: selected?"700":"500",color:selected?Colors.white:disabled?Colors.textLight:Colors.text,opacity:disabled?0.45:1}}>{n}</Text>
        </Pressable>;
      })}</View>
    </View>
  );
  const change = (n:number, hour:boolean) => { const date = new Date(value); if(hour) date.setHours(n); else date.setMinutes(n); onChange(date); };
  return <View>
    <Text style={[styles.heading,{textAlign:"center",fontSize:28,marginVertical:10}]}>{pad(value.getHours())}:{pad(value.getMinutes())}</Text>
    <View style={styles.monthRow}>
      {[true,false].map(hour => <View key={String(hour)} style={{flex:1,marginHorizontal:6}}>
        <Text style={[styles.sub,{textAlign:"center",marginBottom:5}]}>{hour?"Hour":"Minute"}</Text>
        <ScrollView style={styles.wheel} nestedScrollEnabled persistentScrollbar>
          {Array.from({length:hour?24:60},(_,n)=> {
            const selected=n===(hour?value.getHours():value.getMinutes());
            return <Pressable accessibilityRole="button" accessibilityState={{selected}} accessibilityLabel={(hour?"Hour ":"Minute ")+pad(n)} key={n} onPress={()=>change(n,hour)} style={[styles.tick,selected&&styles.selected]}>
              <Text style={{fontSize:18,color:selected?Colors.white:Colors.text,fontWeight:selected?"700":"400"}}>{pad(n)}</Text>
            </Pressable>;
          })}
        </ScrollView>
      </View>)}
    </View>
  </View>;
}
const styles=StyleSheet.create({
  monthRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  heading:{color:Colors.text,fontWeight:"700",fontSize:16},
  nav:{padding:10}, grid:{flexDirection:"row",flexWrap:"wrap"},
  cell:{width:"14.285714%",height:42,alignItems:"center",justifyContent:"center",borderRadius:Radius.md},
  sub:{color:Colors.textMuted,fontSize:12,fontWeight:"600"},
  selected:{backgroundColor:Colors.primary},
  wheel:{height:180,borderWidth:1,borderColor:Colors.border,borderRadius:Radius.md},
  tick:{height:40,alignItems:"center",justifyContent:"center",margin:2,borderRadius:Radius.md}
});
