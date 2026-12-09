import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../api/auth-service";
import { getAuthErrorMessage } from "../api/client";

interface RegisterErrors { name?: string; email?: string; password?: string; password2?: string }

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    const found: RegisterErrors = {};
    if (name.trim().length < 3) found.name = "Ad Soyad en az 3 karakter olmalı.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = "Geçerli bir e-posta girin.";
    if (password.length < 6) found.password = "Şifre en az 6 karakter olmalı.";
    if (new TextEncoder().encode(password).length > 72) found.password = "Şifre en fazla 72 bayt olabilir.";
    if (password !== password2) found.password2 = "Şifreler aynı değil.";
    setErrors(found);
    setMessage("");
    if (Object.keys(found).length) return;
    busy.current = true;
    setSubmitting(true);
    try {
      await register({ name, email, password });
      navigate("/login");
    } catch (err) {
      setMessage(getAuthErrorMessage(err, "register"));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return <section className="auth-page"><h2>Kayıt Ol</h2>
    <form className="form" onSubmit={submit} noValidate>
      {message && <p className="hata" role="alert">{message}</p>}
      <div className="form-alani"><label htmlFor="name">Ad Soyad</label>
        <input id="name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} />
        {errors.name && <span className="hata">{errors.name}</span>}
      </div>
      <div className="form-alani"><label htmlFor="email">E-posta</label>
        <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} />
        {errors.email && <span className="hata">{errors.email}</span>}
      </div>
      <div className="form-alani"><label htmlFor="password">Şifre</label>
        <input id="password" name="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} />
        {errors.password && <span className="hata">{errors.password}</span>}
      </div>
      <div className="form-alani"><label htmlFor="password2">Şifre (tekrar)</label>
        <input id="password2" name="password2" type="password" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} aria-invalid={!!errors.password2} />
        {errors.password2 && <span className="hata">{errors.password2}</span>}
      </div>
      <button type="submit" disabled={submitting}>{submitting ? "Kayıt yapılıyor…" : "Kaydol"}</button>
      <p>Zaten hesabın var mı? <Link to="/login">Giriş yap</Link></p>
    </form>
  </section>;
}
