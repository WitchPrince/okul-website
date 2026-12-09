import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import * as service from "../api/event-service";
import { getErrorMessage } from "../api/client";
import { apiDateToInput, inputDateToApi } from "../utils/format-date";
import type { CampusEvent, EventFormData, EventInput } from "../types/campus-event";

interface EventsContextValue {
  events: CampusEvent[];
  loading: boolean;
  error: string;
  revision: number;
  addEvent: (data: EventFormData) => Promise<void>;
  updateEvent: (id: string, data: EventFormData) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
}

const EventsContext = createContext<EventsContextValue | null>(null);
const sortEvents = (events: CampusEvent[]) => [...events].sort((a, b) =>
  apiDateToInput(a.date).localeCompare(apiDateToInput(b.date)) || a.time.localeCompare(b.time));
const toInput = (data: EventFormData): EventInput => ({
  title: data.title, category: data.category, date: inputDateToApi(data.date),
  time: data.time, location: data.location, capacity: Number(data.capacity), description: data.description,
});

export function EventsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const mutations = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const current = mutations.current;
    service.getEvents({}, controller.signal).then((list) => {
      if (!controller.signal.aborted && current === mutations.current) setEvents(list);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(getErrorMessage(err));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [revision]);

  const changed = useCallback(() => {
    mutations.current += 1;
    setError("");
    setRevision((value) => value + 1);
  }, []);

  const addEvent = useCallback(async (data: EventFormData) => {
    const event = await service.createEvent(toInput(data));
    changed();
    setEvents((current) => sortEvents([...current, event]));
  }, [changed]);

  const updateEvent = useCallback(async (id: string, data: EventFormData) => {
    const event = await service.updateEvent(id, toInput(data));
    changed();
    setEvents((current) => sortEvents(
      current.some((item) => item._id === id)
        ? current.map((item) => item._id === id ? event : item)
        : [...current, event],
    ));
  }, [changed]);

  const deleteEvent = useCallback(async (id: string) => {
    await service.deleteEvent(id);
    changed();
    setEvents((current) => current.filter((event) => event._id !== id));
  }, [changed]);

  return <EventsContext.Provider value={{ events, loading, error, revision, addEvent, updateEvent, deleteEvent }}>
    {children}
  </EventsContext.Provider>;
}

export function useEvents() {
  const context = useContext(EventsContext);
  if (!context) throw new Error("useEvents, EventsProvider içinde kullanılmalıdır.");
  return context;
}
