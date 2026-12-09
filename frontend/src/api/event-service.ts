import { client } from "./client";
import type { CampusEvent, Category, EventInput } from "../types/campus-event";

export interface EventQuery {
  search?: string;
  category?: Category | "";
}

export async function getEvents(params: EventQuery = {}, signal?: AbortSignal) {
  return (await client.get<CampusEvent[]>("/events", { params, signal })).data;
}

export async function getUpcomingEvents(signal?: AbortSignal) {
  return (await client.get<CampusEvent[]>("/events/upcoming", { signal })).data;
}

export async function getEventById(id: string, signal?: AbortSignal) {
  return (await client.get<CampusEvent>(`/events/${encodeURIComponent(id)}`, { signal })).data;
}

export async function createEvent(data: EventInput) {
  return (await client.post<CampusEvent>("/events", data)).data;
}

export async function updateEvent(id: string, data: EventInput) {
  return (await client.patch<CampusEvent>(`/events/${encodeURIComponent(id)}`, data)).data;
}

export async function deleteEvent(id: string) {
  await client.delete(`/events/${encodeURIComponent(id)}`);
}
