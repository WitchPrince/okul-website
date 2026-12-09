import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getAuthErrorMessage } from "../api/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    const found: string[] = [];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.push("Geçerli bir e-posta girin.");
    if (password.length < 6) found.push("Şifre en az 6 karakter olmalı.");
    setError(found.join(" "));
    if (found.length) return;
    busy.current = true;
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate("/admin");
    } catch (err) {
      setError(getAuthErrorMessage(err, "login"));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return <section className="auth-page"><h2>Giriş Yap</h2>
    <form className="form" onSubmit={submit} noValidate>
      {error && <p className="hata" role="alert">{error}</p>}
      <div className="form-alani"><label htmlFor="email">E-posta</label>
        <input id="email" name="email" type="email" autoComplete="email" value={email}
          onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} />
      </div>
      <div className="form-alani"><label htmlFor="password">Şifre</label>
        <input id="password" name="password" type="password" autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <button type="submit" disabled={submitting}>{submitting ? "Giriş yapılıyor…" : "Giriş yap"}</button>
      <p><Link to="/forgot-password">Şifremi unuttum</Link></p>
      <p>Hesabın yok mu? <Link to="/register">Kayıt ol</Link></p>
    </form>
  </section>;
}
