import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useEvents } from "../context/EventsContext";
import { getUpcomingEvents } from "../api/event-service";
import { getErrorMessage } from "../api/client";
import EventList from "../components/events/EventList";
import type { CampusEvent } from "../types/campus-event";

export default function HomePage() {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { revision } = useEvents();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getUpcomingEvents(controller.signal).then((list) => {
      if (!controller.signal.aborted) setEvents(list);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(getErrorMessage(err));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [revision]);

  return <>
    <section className="intro">
      <h2>Etkinlikleri keşfet, kampüste yerini al.</h2>
      <p>Yaklaşan etkinlikleri inceleyin ve ayrıntıları görüntüleyin.</p>
      <Link className="button-link" to="/events">Tüm etkinlikler</Link>
    </section>
    <section><h2>Yaklaşan 2 Etkinlik</h2>
      {loading ? <p role="status">Yükleniyor…</p> : error
        ? <p className="hata" role="alert">{error}</p> : <EventList events={events.slice(0, 2)} />}
      <Link to="/events">Tüm etkinlikleri gör →</Link>
    </section>
  </>;
}
