import * as Location from "expo-location";
import api, { apiError } from "../../services/api";
import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors, FontSize, Radius, Shadow } from "../../constants/theme";
import { useApp } from "../../context/app-context";
import { LOCATIONS } from "../../data/event-options";
import { AppEvent, EventLocation, EventStatus } from "../../types/models";
import { CATEGORY_ICONS, countActiveBookings, isPastDate } from "../../utils/event-helpers";
import { validateDate, validateTime } from "../../utils/validation";
import Banner from "../ui/banner";
import BannerImage from "../ui/banner-image";
import Button from "../ui/button";
import ChipRow from "../ui/chip-row";
import FormField from "../ui/form-field";
import DateTimeField from "../ui/date-time-field";
import PlaceMap from "../ui/place-map";
import { Place } from "../ui/place-map-url";
import Screen from "../ui/screen";
import ScreenHeader from "../ui/screen-header";
import { EventInfo } from "./event-info-form";
import StepProgress from "./step-progress";

interface ScheduleForm {
  date: string;
  time: string;
  venue: string;
  location: EventLocation;
  latitude: number | null;
  longitude: number | null;
  seatLimit: string; // kept as text while typing
}

interface ScheduleErrors {
  date?: string;
  time?: string;
  venue?: string;
  location?: string;
  seatLimit?: string;
}

function validateSchedule(
  data: ScheduleForm,
  minSeats: number,
  originalDate?: string
): ScheduleErrors {
  const errors: ScheduleErrors = {};
  let dateError = validateDate(data.date);
  // New events can't be in the past. An existing event may keep the date it
  // already has, so an old event can still be edited.
  const date = data.date.trim();
  if (!dateError && date !== originalDate && isPastDate(date)) {
    dateError = "The date can't be in the past.";
  }
  const timeError = validateTime(data.time);
  if (dateError) errors.date = dateError;
  if (timeError) errors.time = timeError;
  if (data.venue.trim().length === 0) errors.venue = "Venue is required.";

  if (!data.location.trim()) errors.location = "Location is required.";
  else if (data.location.trim().length > 200) errors.location = "Use a shorter location name.";
  const seats = data.seatLimit.trim();
  if (seats.length === 0) {
    errors.seatLimit = "Seat limit is required.";
  } else if (!/^\d+$/.test(seats) || Number(seats) <= 0) {
    errors.seatLimit = "Seat limit must be a whole number greater than 0.";
  } else if (Number(seats) < minSeats) {
    errors.seatLimit = `${minSeats} people already booked — the limit can't be lower.`;
  }
  return errors;
}

interface ScheduleSeatsFormProps {
  info: EventInfo; // values from step 1
  eventId?: string; // set when editing an existing event
  onSaved: (event: AppEvent) => void;
}

// Create Event — step 2 of 2 (schedule, venue and seat limit).
export default function ScheduleSeatsForm({
  info,
  eventId,
  onSaved,
}: ScheduleSeatsFormProps) {
  const { state, currentUser, saveEvent } = useApp();
  const existing = eventId ? state.events.find((e) => e.id === eventId) : undefined;
  const minSeats = existing ? countActiveBookings(state.bookings, existing.id) : 0;

  const [formData, setFormData] = useState<ScheduleForm>({
    date: existing?.date ?? "",
    time: existing?.time ?? "",
    venue: existing?.venue ?? "",
    location: existing?.location ?? "AIUB Campus",
    latitude: existing?.latitude ?? null,
    longitude: existing?.longitude ?? null,
    seatLimit: existing ? String(existing.seatLimit) : "",
  });
  const [errors, setErrors] = useState<ScheduleErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [serverError,setServerError]=useState("");
  const [saveStatus, setSaveStatus] = useState<EventStatus | null>(null);

  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState<Place[]>([]);
  const [locationMessage, setLocationMessage] = useState("");
  const [permission, requestPermission] = Location.useForegroundPermissions();
  const selectedPlace: Place | undefined = formData.latitude != null && formData.longitude != null
    ? { id: "selected", name: formData.location, latitude: formData.latitude, longitude: formData.longitude } : undefined;
  const selectPlace = (place: Place) => {
    setFormData(prev => ({...prev, location: place.name.slice(0,200), latitude:place.latitude, longitude:place.longitude}));
    setLocationMessage("");
  };
  const searchPlaces = async () => {
    const query = formData.location.trim();
    if(query.length<2||searching||locating)return;
    setSearching(true);setLocationMessage("");setMatches([]);
    try {
      const {data}=await api.get<Place[]>("/places/search",{params:{q:query}});
      setMatches(data);
      if(!data.length)setLocationMessage("No matching places. Try a more specific name.");
    } catch (error) {setLocationMessage(apiError(error));}
    finally{setSearching(false);}
  };
  const getLocation = async () => {
    setLocating(true);setLocationMessage("");setMatches([]);
    try {
      const granted = permission?.granted ? permission : await requestPermission();
      if (!granted.granted) { setLocationMessage("Location permission denied. You can still enter a location manually."); return; }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const {latitude,longitude}=loc.coords;
      let address="";
      if (Platform.OS !== "web") {
        try {
          const [place]=await Location.reverseGeocodeAsync({latitude,longitude});
          if(place)address=[...new Set([place.name,place.street,place.district,place.city,place.region,place.country].filter(Boolean))].join(", ");
        } catch { /* Fall back to the shared geocoding service. */ }
      }
      if(!address) {
        const {data}=await api.get<Place>("/places/reverse",{params:{lat:latitude,lon:longitude}});
        address=data.name;
      }
      if(!address)throw new Error("Your address could not be found. Enter the event location manually.");
      selectPlace({id:"current",name:address,latitude,longitude});
    } catch (error) {
      setLocationMessage(apiError(error));
    } finally { setLocating(false); }
  };
  const originalDate = existing?.date;

  useEffect(() => {
    setErrors(validateSchedule(formData, minSeats, originalDate));
  }, [formData, minSeats, originalDate]);

  const updateField = (field: keyof ScheduleForm, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const markTouched = (field: keyof ScheduleForm) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const getFieldError = (field: keyof ScheduleErrors) =>
    touched[field] || submitAttempted ? errors[field] : undefined;

  const save = async (status: EventStatus) => {
    setSubmitAttempted(true);
    if (!currentUser || info.category==="" || Object.keys(validateSchedule(formData,minSeats,originalDate)).length) return;
    setSaveStatus(status);setServerError("");
    const event: AppEvent = {
      id:existing?.id ?? "",title:info.title,category:info.category,banner:info.banner,
      description:info.description,organizerId:currentUser.id,organizerName:info.organizerName,
      date:formData.date.trim(),time:formData.time.trim(),venue:formData.venue.trim(),
      location:formData.location.trim(),latitude:formData.latitude,longitude:formData.longitude,seatLimit:Number(formData.seatLimit),status
    };
    try {const saved=await saveEvent(event,!!existing);onSaved(saved);}
    catch(err){setServerError(apiError(err));}
    finally{setSaveStatus(null);}
  };

  const isSaving = saveStatus !== null;
  const isDraftOrNew = !existing || existing.status === "draft";
  const hasErrors = submitAttempted && Object.keys(errors).length > 0;
  const missingStep1 =
    info.title.length === 0 || info.category === "" || info.banner.length === 0;

  const footer = isDraftOrNew ? (
    <View style={styles.footerRow}>
      <Button
        title="Save draft"
        variant="secondary"
        icon="document-outline"
        onPress={() => save("draft")}
        loading={saveStatus === "draft"}
        disabled={isSaving || missingStep1 || locating || searching}
        style={styles.flex}
      />
      <Button
        title="Publish"
        icon="rocket-outline"
        onPress={() => save("published")}
        loading={saveStatus === "published"}
        disabled={isSaving || missingStep1 || locating || searching}
        style={styles.flex}
      />
    </View>
  ) : (
    <Button
      title="Save changes"
      icon="checkmark"
      onPress={() => save(existing.status)}
      loading={isSaving}
      disabled={missingStep1 || locating || searching}
    />
  );

  return (
    <Screen scroll footer={footer}>
      {serverError?<Banner type="error" message={serverError}/>:null}
      <ScreenHeader title="Schedule & seats" backLabel="Back to event information" />
      <StepProgress step={2} total={2} label="When, where and how many" />

      {/* What was filled in on step 1 */}
      {!missingStep1 ? (
        <View style={styles.summary}>
          <BannerImage banner={info.banner} style={styles.summaryImage} />
          <View style={styles.summaryText}>
            <View style={styles.summaryCategory}>
              <Ionicons
                name={CATEGORY_ICONS[info.category as AppEvent["category"]]}
                size={13}
                color={Colors.primary}
              />
              <Text style={styles.summaryCategoryText}>{info.category}</Text>
            </View>
            <Text style={styles.summaryTitle} numberOfLines={2}>
              {info.title}
            </Text>
            <Text style={styles.summaryOrganizer} numberOfLines={1}>
              by {info.organizerName}
            </Text>
          </View>
        </View>
      ) : (
        <Banner type="error" message="Event details from step 1 are missing. Go back and fill them in." />
      )}
      {hasErrors ? (
        <Banner type="error" message="Please fix the highlighted fields before saving." />
      ) : null}

      <View style={styles.row}>
        <View style={styles.flex}>
          <DateTimeField mode="date" value={formData.date}
            minimumDate={existing ? undefined : new Date(new Date().setHours(0,0,0,0))}
            onChange={(value) => { updateField("date", value); markTouched("date"); }} error={getFieldError("date")} />
        </View>
        <View style={styles.flex}>
          <DateTimeField mode="time" value={formData.time}
            onChange={(value) => { updateField("time", value); markTouched("time"); }} error={getFieldError("time")} />
        </View>
      </View>

      <FormField
        label="Venue"
        icon="business-outline"
        value={formData.venue}
        onChangeText={(text) => updateField("venue", text)}
        onBlur={() => markTouched("venue")}
        placeholder="e.g. AIUB · Room 4201"
        error={getFieldError("venue")}
      />

      <Text style={styles.label}>Location</Text>
      <ChipRow options={LOCATIONS.map(l=>({value:l,label:l,icon:l==="Online"?("globe-outline" as const):("location-outline" as const)}))}
        selected={formData.location} onSelect={value=>{if(locating||searching)return;setFormData(prev=>({...prev,location:value,latitude:null,longitude:null}));setMatches([]);setLocationMessage("");}} />
      <FormField label="Search location" icon="location-outline" value={formData.location}
        onChangeText={value=>{setFormData(prev=>({...prev,location:value,latitude:null,longitude:null}));setMatches([]);setLocationMessage("");}}
        onSubmitEditing={()=>void searchPlaces()} returnKeyType="search" onBlur={()=>markTouched("location")}
        placeholder="e.g. Mirpur, Dhaka" editable={!locating&&!searching} error={getFieldError("location")} />
      <View style={styles.row}>
        <Button title="Search" icon="search-outline" variant="secondary" size="sm" style={styles.flex}
          loading={searching} disabled={locating||isSaving||formData.location.trim().length<2||formData.location==="Online"} onPress={()=>void searchPlaces()}/>
        <Button title="Current location" icon="locate-outline" variant="secondary" size="sm" style={styles.flex}
          loading={locating} disabled={searching||isSaving} onPress={()=>void getLocation()}/>
      </View>
      {locationMessage?<Text style={{color:Colors.danger,marginVertical:8}}>{locationMessage}</Text>:null}
      {formData.location!=="Online"?<PlaceMap points={matches} selected={selectedPlace}/>:null}
      {matches.length>0?<View style={{marginTop:12}}>
        <Text style={styles.label}>Matching locations</Text>
        {matches.map(place=><Pressable key={place.id} accessibilityRole="button" accessibilityLabel={place.name}
          onPress={()=>selectPlace(place)} style={{flexDirection:"row",alignItems:"center",gap:8,padding:12,borderWidth:1,borderColor:selectedPlace?.latitude===place.latitude&&selectedPlace?.longitude===place.longitude?Colors.primary:Colors.border,borderRadius:Radius.md,marginBottom:6,backgroundColor:Colors.surface}}>
          <Ionicons name="location-outline" size={20} color={Colors.primary}/><Text style={{flex:1,color:Colors.text}}>{place.name}</Text>
        </Pressable>)}
      </View>:null}
      {selectedPlace?<Text style={{color:Colors.text,marginBottom:12}}>Selected location: {selectedPlace.name}</Text>:null}
      <Text style={{color:Colors.textMuted,marginBottom:12}}>Map and place data © OpenStreetMap contributors. Choose the event location, not a private address.</Text>
      <FormField
        label="Seat limit"
        icon="people-outline"
        value={formData.seatLimit}
        onChangeText={(text) => updateField("seatLimit", text)}
        onBlur={() => markTouched("seatLimit")}
        placeholder="e.g. 60"
        keyboardType="number-pad"
        hint={
          existing
            ? `${minSeats} seats are already booked.`
            : "Registration closes automatically when every seat is booked."
        }
        error={getFieldError("seatLimit")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  flex: { flex: 1 },
  footerRow: { flexDirection: "row", gap: 10 },
  label: { fontSize: FontSize.small, color: Colors.text, marginBottom: 8, fontWeight: "600" },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    marginBottom: 18,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
    ...Shadow.card,
  },
  summaryImage: { width: 92, height: 72, borderRadius: Radius.md },
  summaryText: { flex: 1 },
  summaryCategory: { flexDirection: "row", alignItems: "center", gap: 4 },
  summaryCategoryText: { fontSize: FontSize.caption, fontWeight: "800", color: Colors.primary },
  summaryTitle: { fontSize: FontSize.body, fontWeight: "800", color: Colors.text, marginTop: 3 },
  summaryOrganizer: { fontSize: FontSize.caption, color: Colors.textMuted, marginTop: 2 },
});
