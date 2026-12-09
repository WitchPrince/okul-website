import { useEffect, useState } from "react";
import { useEvents } from "../context/EventsContext";
import { getEvents } from "../api/event-service";
import { getErrorMessage } from "../api/client";
import EventFilter from "../components/events/EventFilter";
import EventList from "../components/events/EventList";
import type { CampusEvent, Category } from "../types/campus-event";

const categories: Category[] = ["Seminer", "Atölye", "Söyleşi", "Yarışma"];

export default function EventsPage() {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [searchText, setSearchText] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { revision } = useEvents();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getEvents({ search: searchText, category }, controller.signal).then((list) => {
      if (!controller.signal.aborted) setEvents(list);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(getErrorMessage(err));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [searchText, category, revision]);

  return <section>
    <h2>Tüm Etkinlikler</h2>
    <EventFilter searchText={searchText} category={category} categories={categories}
      onSearchChange={setSearchText} onCategoryChange={setCategory} />
    {loading ? <p role="status">Yükleniyor…</p> : error ? <p className="hata" role="alert">{error}</p> : <>
      <p aria-live="polite">{events.length} etkinlik bulundu.</p>
      <EventList events={events} emptyText={searchText || category
        ? "Henüz etkinlik yok. Aramanıza uygun etkinlik bulunamadı." : "Henüz etkinlik yok."} />
    </>}
  </section>;
}
