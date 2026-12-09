import { useNavigate, useParams } from "react-router-dom";
import EventForm from "../components/forms/EventForm";
import { useEvents } from "../context/EventsContext";
import { useAuth } from "../context/AuthContext";
import { useEvent } from "../hooks/useEvent";

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const { updateEvent } = useEvents();
  const { user } = useAuth();
  const { event, loading, error } = useEvent(id);
  const navigate = useNavigate();
  if (loading) return <p role="status">Yükleniyor…</p>;
  if (error) return <p className="hata" role="alert">{error}</p>;
  if (!event) return <p role="alert">Kayıt bulunamadı.</p>;
  if (event.owner !== user?._id) return <p className="hata" role="alert">Bu etkinlik size ait değil.</p>;
  return <EventForm key={event._id} initialData={event} submitLabel="Güncelle"
    onSubmit={async (data) => {
      await updateEvent(event._id, data);
      navigate("/admin");
    }} />;
}
