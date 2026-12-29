import axios from "axios";
import { Platform } from "react-native";

// One shared axios instance, as in Lecture 08.
const host = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000");
const client = axios.create({ baseURL: host.replace(/\/$/, "") + "/api", timeout: 90000 });
export function setToken(token: string | null) {
  if (token) client.defaults.headers.common.Authorization = "Bearer " + token;
  else delete client.defaults.headers.common.Authorization;
}
export function apiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.error || "Cannot reach the server. Check your internet and API URL, then retry.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please retry.";
}
export default client;
