import type { CampusEvent } from "../../types/campus-event";
import { formatDate } from "../../utils/format-date";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function EventDetail({ event }: { event: CampusEvent }) {
  const { user } = useAuth();
  return <article className="detay">
    <h2>{event.title}</h2>
    <section className="kunye">
      <h3>Etkinlik Künyesi</h3>
      <p><strong>Tarih:</strong> {formatDate(event.date)}</p>
      <p><strong>Saat:</strong> {event.time}</p>
      <p><strong>Yer:</strong> {event.location}</p>
      <p><strong>Kategori:</strong> {event.category}</p>
      <p><strong>Kontenjan:</strong> {event.capacity} kişi</p>
    </section>
    <section><h3>Açıklama</h3><p>{event.description}</p></section>
    <div className="detay-eylemler">
      <Link className="button-link" to="/events">← Listeye dön</Link>
      {user?._id === event.owner &&
        <Link className="button-link" to={`/admin/${event._id}/edit`}>Bu etkinliği güncelle</Link>}
    </div>
  </article>;
}
