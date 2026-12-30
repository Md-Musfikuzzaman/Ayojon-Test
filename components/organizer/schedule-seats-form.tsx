import * as Location from "expo-location";
import { apiError } from "../../services/api";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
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
  const [locationMessage, setLocationMessage] = useState("");
  const [permission, requestPermission] = Location.useForegroundPermissions();
  const getLocation = async (searchAddress = false) => {
    setLocating(true);
    setLocationMessage("");
    try {
      const granted = permission?.granted ? permission : await requestPermission();
      if (!granted.granted) { setLocationMessage("Location permission denied. You can still enter a location manually."); return; }
      if (searchAddress) {
        const results = await Location.geocodeAsync(formData.location.trim());
        if (!results.length) { setLocationMessage("No coordinates found. Try a more specific address."); return; }
        const { latitude, longitude } = results[0];
        setFormData((prev) => ({ ...prev, latitude, longitude }));
      } else {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        const { latitude, longitude } = loc.coords;
        let address = "";
        try {
          const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
          if (place) address = [...new Set([place.street, place.district, place.city, place.country].filter(Boolean))].join(", ");
        } catch { /* Coordinates still usable if address lookup is unavailable. */ }
        setFormData((prev) => ({ ...prev, location: address.slice(0, 200) || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`, latitude, longitude }));
      }
    } catch {
      setLocationMessage("Could not get coordinates. Check GPS and internet, or enter the location manually.");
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
        disabled={isSaving || missingStep1 || locating}
        style={styles.flex}
      />
      <Button
        title="Publish"
        icon="rocket-outline"
        onPress={() => save("published")}
        loading={saveStatus === "published"}
        disabled={isSaving || missingStep1 || locating}
        style={styles.flex}
      />
    </View>
  ) : (
    <Button
      title="Save changes"
      icon="checkmark"
      onPress={() => save(existing.status)}
      loading={isSaving}
      disabled={missingStep1 || locating}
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
      <Text style={{ color: Colors.textMuted, marginBottom: 8 }}>Choose the event location, not a private address. Published coordinates are visible to attendees.</Text>
      <ChipRow
        options={LOCATIONS.map((l) => ({
          value: l,
          label: l,
          icon: l === "Online" ? ("globe-outline" as const) : ("location-outline" as const),
        }))}
        selected={formData.location}
        onSelect={(value) => { if (locating) return; setFormData((prev) => ({ ...prev, location: value, latitude: null, longitude: null })); setLocationMessage(""); }}
      />

      <FormField label="Location / address" icon="location-outline" value={formData.location}
        onChangeText={(value) => { setFormData((prev) => ({ ...prev, location: value, latitude: null, longitude: null })); setLocationMessage(""); }}
        onBlur={() => markTouched("location")} placeholder="Enter any location" editable={!locating} error={getFieldError("location")} />
      <View style={styles.row}>
        <Button title="Use GPS" icon="locate-outline" variant="secondary" size="sm" style={styles.flex}
          loading={locating} disabled={isSaving} onPress={() => void getLocation()} />
        <Button title="Find address" icon="search-outline" variant="secondary" size="sm" style={styles.flex}
          disabled={locating || isSaving || !formData.location.trim() || formData.location === "Online"} onPress={() => void getLocation(true)} />
      </View>
      {formData.latitude != null && formData.longitude != null ? <View style={{ marginVertical: 12 }}>
        <Text style={styles.label}>Latitude: {formData.latitude.toFixed(6)}</Text>
        <Text style={styles.label}>Longitude: {formData.longitude.toFixed(6)}</Text>
        <Button title="Clear coordinates" size="sm" variant="secondary" disabled={locating} onPress={() => setFormData(prev => ({ ...prev, latitude: null, longitude: null }))} />
      </View> : null}
      {locationMessage ? <Text style={{ color: Colors.danger, marginVertical: 8 }}>{locationMessage}</Text> : <View style={{ height: 12 }} />}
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
