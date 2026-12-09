import { NavLink, useNavigate } from "react-router-dom";
import { startTransition } from "react";
import { useAuth } from "../../context/AuthContext";

export default function Navigation() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  return <nav className="menu" aria-label="Ana menü">
    <NavLink to="/" end>Ana Sayfa</NavLink>
    <NavLink to="/events">Etkinlikler</NavLink>
    {loading ? <span role="status">Yükleniyor…</span> : user ? <>
      <NavLink to="/admin">Yönetim</NavLink>
      <span className="oturum-adi">{user.name}</span>
      <button type="button" onClick={() => startTransition(() => { logout(); navigate("/"); })}>Çıkış</button>
    </> : <>
      <NavLink to="/login">Giriş</NavLink>
      <NavLink to="/register">Kayıt</NavLink>
    </>}
  </nav>;
}
