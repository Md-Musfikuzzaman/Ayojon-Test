import { useLocalSearchParams } from "expo-router";
import Screen from "../../../../components/ui/screen";
import ScreenHeader from "../../../../components/ui/screen-header";
import CheckinPanel from "../../../../components/final/checkin-panel";
import AttendeeNotePanel from "../../../../components/final/attendee-note-panel";
import { useApp } from "../../../../context/app-context";
import { Text } from "react-native";
export default function ManageTicket(){
 const {ticketId}=useLocalSearchParams<{ticketId:string}>();
 const {state,currentUser}=useApp();
 const booking=state.bookings.find(b=>b.id===ticketId);
 const event=state.events.find(e=>e.id===booking?.eventId);
 if(!booking||event?.organizerId!==currentUser?.id)return <Screen><Text>Ticket unavailable.</Text></Screen>;
 return <Screen scroll><ScreenHeader title={booking.attendeeName} subtitle={ticketId}/><CheckinPanel ticketId={ticketId}/><AttendeeNotePanel ticketId={ticketId}/></Screen>;
}
