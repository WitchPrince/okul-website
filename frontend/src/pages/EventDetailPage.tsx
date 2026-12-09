import { useParams } from "react-router-dom";
import EventDetail from "../components/events/EventDetail";
import { useEvent } from "../hooks/useEvent";

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { event, loading, error } = useEvent(id);
  if (loading) return <p role="status">Yükleniyor…</p>;
  if (error) return <p className="hata" role="alert">{error}</p>;
  return event ? <EventDetail event={event} /> : <p role="alert">Kayıt bulunamadı.</p>;
}
