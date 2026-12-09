import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useEvents } from "../context/EventsContext";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../api/client";
import { formatDate } from "../utils/format-date";
import type { CampusEvent } from "../types/campus-event";

export default function AdminPage() {
  const { events, loading, error, deleteEvent } = useEvents();
  const { user } = useAuth();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const busy = useRef(false);

  async function remove(event: CampusEvent) {
    if (busy.current || !window.confirm(`“${event.title}” silinsin mi?`)) return;
    busy.current = true;
    setDeleting(event._id);
    setDeleteError("");
    try {
      await deleteEvent(event._id);
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      busy.current = false;
      setDeleting(null);
    }
  }

  return <section className="admin-page">
    <h2>Etkinlik Yönetimi</h2>
    <p><Link className="button-link" to="/admin/new">+ Yeni Etkinlik</Link></p>
    {deleteError && <p className="hata" role="alert">{deleteError}</p>}
    {loading ? <p role="status">Yükleniyor…</p> : error ? <p className="hata" role="alert">{error}</p> :
      events.length === 0 ? <p>Henüz etkinlik yok.</p> :
      <div className="table-wrap"><table className="admin-table">
        <thead><tr><th>Etkinlik</th><th>Tarih</th><th>Kategori</th><th>İşlemler</th></tr></thead>
        <tbody>{events.map((event) => <tr key={event._id}>
          <td data-label="Etkinlik">{event.title}</td>
          <td data-label="Tarih">{formatDate(event.date)}</td>
          <td data-label="Kategori">{event.category}</td>
          <td data-label="İşlemler" className="actions">{event.owner === user?._id ? <>
            <Link className="button-link" to={`/admin/${event._id}/edit`}>Düzenle</Link>
            <button className="danger" type="button" disabled={deleting !== null} onClick={() => void remove(event)}>
              {deleting === event._id ? "Siliniyor…" : "Sil"}
            </button>
          </> : <span>Başkasına ait</span>}</td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}
