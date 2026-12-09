import axios from "axios";

export const TOKEN_KEY = "kampus-token";
const baseURL = import.meta.env.VITE_API_BASE_URL;

export const client = axios.create({ baseURL, timeout: 15000 });

client.interceptors.request.use((config) => {
  if (!baseURL) throw new Error("VITE_API_BASE_URL tanımlı değil.");
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "Sunucuya ulaşılamadı.";
    if (error.response.status === 401) return "Giriş yapmalısınız.";
    if (error.response.status === 403) return "Bu etkinlik size ait değil.";
    if (error.response.status === 404) return "Kayıt bulunamadı.";
    const message = error.response.data?.error?.message;
    if (typeof message === "string") return message;
  }
  return error instanceof Error ? error.message : "İşlem tamamlanamadı.";
}

export function getAuthErrorMessage(error: unknown, action: "login" | "register"): string {
  if (axios.isAxiosError(error)) {
    if (action === "login" && error.response?.status === 401) return "E-posta ya da şifre hatalı.";
    if (action === "register" && error.response?.status === 409) return "Bu e-posta zaten kayıtlı.";
  }
  return getErrorMessage(error);
}
