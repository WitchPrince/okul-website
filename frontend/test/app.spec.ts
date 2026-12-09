import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import axios from "axios";

const api = axios.create({ baseURL: "http://127.0.0.1:4318", validateStatus: () => true });

function credentials() {
  return { name: `Test ${randomUUID().slice(0, 8)}`, email: `${randomUUID()}@example.com`, password: randomUUID() };
}

async function register(page: Page, user = credentials()) {
  await page.goto("/register");
  await page.locator("#name").fill(user.name);
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(user.password);
  await page.locator("#password2").fill(user.password);
  await page.getByRole("button", { name: "Kaydol", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  return user;
}

async function login(page: Page, user: ReturnType<typeof credentials>) {
  await page.goto("/login");
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(user.password);
  await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("navigation").getByText(user.name, { exact: true })).toBeVisible();
}

async function fillEvent(page: Page, title: string) {
  await page.locator("#title").fill(title);
  await page.locator("#category").selectOption("Atölye");
  await page.locator("#date").fill("2099-12-20");
  await page.locator("#time").fill("14:30");
  await page.locator("#location").fill("Tarayıcı Test Salonu");
  await page.locator("#capacity").fill("25");
  await page.locator("#description").fill("Gerçek API ile otomatik tarayıcı denemesi.");
}

test("ana sayfa upcoming, liste ve doğrudan detay gerçek API'den gelir", async ({ page }) => {
  const upcoming = page.waitForResponse((r) => r.url().endsWith("/events/upcoming") && r.status() === 200);
  await page.goto("/");
  await upcoming;
  await expect(page.getByRole("heading", { name: "Yaklaşan 2 Etkinlik" })).toBeVisible();
  await page.goto("/events");
  await expect(page.locator(".kart").first()).toBeVisible();
  const link = page.locator(".detay-link").first();
  const href = await link.getAttribute("href");
  expect(href).toMatch(/\/events\/[a-f0-9]{24}$/);
  await page.goto(href!);
  await expect(page.getByRole("heading", { name: "Etkinlik Künyesi" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Bu etkinliği güncelle" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Etkinlik Künyesi" })).toBeVisible();
  await page.goto("/events/000000000000000000000000");
  await expect(page.getByRole("alert")).toContainText("bulunamadı");
});

test("arama ve kategori API parametreleridir; boş sonuç mesajı gösterilir", async ({ page }) => {
  await page.goto("/events");
  await expect(page.locator(".kart").first()).toBeVisible();
  const search = page.waitForResponse((r) => new URL(r.url()).searchParams.get("search") === "atölye");
  await page.locator("#event-search").fill("atölye");
  await search;
  await expect(page.locator(".kart")).toHaveCount(1);
  const category = page.waitForResponse((r) => {
    const url = new URL(r.url());
    return url.searchParams.get("search") === "atölye" && url.searchParams.get("category") === "Seminer";
  });
  await page.locator("#event-category").selectOption("Seminer");
  await category;
  await expect(page.getByText("Henüz etkinlik yok.", { exact: false })).toBeVisible();
  await expect(page.locator("#event-category option")).toHaveCount(5);
});

test("yükleniyor, boş liste ve sunucuya erişilemedi durumları görünür", async ({ page }) => {
  await page.route("**/events?*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.fulfill({ json: [] });
  });
  await page.goto("/events");
  await expect(page.getByRole("status").filter({ hasText: "Yükleniyor" }).first()).toBeVisible();
  await expect(page.getByText("Henüz etkinlik yok.", { exact: true })).toBeVisible();
  await page.unroute("**/events?*");
  await page.route("http://127.0.0.1:4318/**", (route) => route.abort("connectionrefused"));
  await page.reload();
  await expect(page.getByRole("alert")).toHaveText("Sunucuya ulaşılamadı.");
});

test("misafir yönetim, ekleme ve düzenleme sayfalarında girişe yönlendirilir", async ({ page }) => {
  for (const path of ["/admin", "/admin/new", "/admin/000000000000000000000000/edit"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
  await expect(page.getByRole("navigation").getByRole("link", { name: "Kayıt", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation").getByRole("link", { name: "Yönetim" })).toHaveCount(0);
});

test("kayıt çakışması ve yanlış giriş mesajı; oturum yenileme ve çıkış", async ({ page }) => {
  const user = await register(page);
  await page.goto("/register");
  await page.locator("#name").fill(user.name);
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(user.password);
  await page.locator("#password2").fill(user.password);
  await page.getByRole("button", { name: "Kaydol", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Bu e-posta zaten kayıtlı.");
  await page.goto("/login");
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill("yanlis-parola");
  await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("E-posta ya da şifre hatalı.");
  await expect(page.locator("#email")).toHaveValue(user.email);
  await login(page, user);
  await page.route("**/auth/me", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "Yükleniyor" }).first()).toBeVisible();
  await expect(page.getByRole("navigation").getByText(user.name, { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("button", { name: "Çıkış", exact: true }).click();
  await expect(page).toHaveURL("http://127.0.0.1:4317/");
  expect(await page.evaluate(() => localStorage.getItem("kampus-token"))).toBeNull();
  await expect(page.getByRole("navigation").getByText(user.name, { exact: true })).toHaveCount(0);
});

test("oluşturma çift gönderilmez; tarih ve owner doğru; güncelleme ve silme F5 istemez", async ({ page }) => {
  const user = await register(page);
  await login(page, user);
  const title = `Etkinlik ${randomUUID()}`;
  let posts = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/events")) posts++;
  });
  await page.goto("/admin/new");
  await fillEvent(page, title);
  await page.route("**/events", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue();
  });
  const creation = page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/events"));
  await page.locator("form").evaluate((form) => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await expect(page.getByRole("button", { name: "Gönderiliyor…" })).toBeDisabled();
  const response = await creation;
  const created = await response.json();
  expect(response.request().postDataJSON()).toMatchObject({ date: "20-12-2099", capacity: 25 });
  expect(response.request().postDataJSON()).not.toHaveProperty("owner");
  const token = await page.evaluate(() => localStorage.getItem("kampus-token"));
  const me = await api.get("/auth/me", { headers: { Authorization: `Bearer ${token}` } });
  expect(created.owner).toBe(me.data._id);
  expect(posts).toBe(1);
  await expect(page).toHaveURL(/\/admin$/);
  const row = page.getByRole("row").filter({ hasText: title });
  await expect(row).toBeVisible();
  await row.getByRole("link", { name: "Düzenle" }).click();
  await expect(page.locator("#date")).toHaveValue("2099-12-20");
  await page.locator("#title").fill(`${title} Güncel`);
  await page.getByRole("button", { name: "Güncelle", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("row").filter({ hasText: `${title} Güncel` })).toBeVisible();
  await page.route(`**/events/${created._id}`, async (route) => {
    if (route.request().method() === "DELETE") {
      await route.fulfill({ status: 500, json: { error: { message: "Silme denemesi başarısız" } } });
    } else await route.continue();
  });
  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Sil", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Silme denemesi başarısız");
  await expect(row).toBeVisible();
  await page.unroute(`**/events/${created._id}`);
  page.once("dialog", (dialog) => dialog.dismiss());
  await row.getByRole("button", { name: "Sil", exact: true }).click();
  await expect(row).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Sil", exact: true }).click();
  await expect(row).toHaveCount(0);
});

test("başka kullanıcı düğmeleri görmez, elle düzenleyemez; backend de 403 verir", async ({ page, browser }) => {
  const owner = await register(page);
  await login(page, owner);
  await page.goto("/admin/new");
  const title = `Sahipli ${randomUUID()}`;
  await fillEvent(page, title);
  const creation = page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/events"));
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  const event = await (await creation).json();
  await page.goto(`/events/${event._id}`);
  await expect(page.getByRole("link", { name: "Bu etkinliği güncelle" })).toBeVisible();

  const otherContext = await browser.newContext({ baseURL: "http://127.0.0.1:4317" });
  const other = await otherContext.newPage();
  await other.goto("http://127.0.0.1:4317/register");
  const second = await register(other);
  await login(other, second);
  const row = other.getByRole("row").filter({ hasText: title });
  await expect(row).toBeVisible();
  await expect(row.getByRole("link", { name: "Düzenle" })).toHaveCount(0);
  await expect(row.getByRole("button", { name: "Sil", exact: true })).toHaveCount(0);
  await other.goto(`/events/${event._id}`);
  await expect(other.getByRole("heading", { name: "Etkinlik Künyesi" })).toBeVisible();
  await expect(other.getByRole("link", { name: "Bu etkinliği güncelle" })).toHaveCount(0);
  await other.goto(`/admin/${event._id}/edit`);
  await expect(other.getByRole("alert")).toHaveText("Bu etkinlik size ait değil.");
  await expect(other.locator("form")).toHaveCount(0);
  const token = await other.evaluate(() => localStorage.getItem("kampus-token"));
  const headers = { Authorization: `Bearer ${token}` };
  expect((await api.patch(`/events/${event._id}`, { capacity: 99 }, { headers })).status).toBe(403);
  expect((await api.delete(`/events/${event._id}`, { headers })).status).toBe(403);
  await otherContext.close();
});

test("geçersiz token temizlenir; oturum kontrolünde ağ hatası token'ı silmez", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kampus-token", "invalid-token"));
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem("kampus-token"))).toBeNull();
  const user = await register(page);
  await login(page, user);
  await page.route("**/auth/me", (route) => route.abort("connectionrefused"));
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("Sunucuya ulaşılamadı.");
  expect(await page.evaluate(() => Boolean(localStorage.getItem("kampus-token")))).toBe(true);
  await page.unroute("**/auth/me");
  await page.getByRole("button", { name: "Tekrar dene" }).click();
  await expect(page.getByRole("navigation").getByText(user.name, { exact: true })).toBeVisible();
});

test("CORS sadece tanımlanan origin'e izin verir; health kimliği korunur", async () => {
  const allowed = await api.get("/health", { headers: { Origin: "http://127.0.0.1:4317" } });
  expect(allowed.headers["access-control-allow-origin"]).toBe("http://127.0.0.1:4317");
  expect(allowed.data.student).toBe("2416501044");
  const other = await api.get("/health", { headers: { Origin: "https://other.example" } });
  expect(other.headers["access-control-allow-origin"]).not.toBe("https://other.example");
  expect(other.headers["access-control-allow-origin"]).not.toBe("*");
  const preflight = await api.options("/events", {
    headers: {
      Origin: "http://127.0.0.1:4317",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  });
  expect(preflight.status).toBe(204);
});

test("400 ve 401 form verisini silmez; gönderme düğmesi yeniden açılır", async ({ page }) => {
  const user = await register(page);
  await login(page, user);
  await page.goto("/admin/new");
  const longTitle = "Uzun Başlık ".repeat(12);
  await fillEvent(page, longTitle);
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("title");
  await expect(page.locator("#title")).toHaveValue(longTitle);
  await expect(page.locator("#date")).toHaveValue("2099-12-20");
  await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toBeEnabled();
  await page.locator("#title").fill("Yetkisiz Deneme");
  await page.evaluate(() => localStorage.setItem("kampus-token", "expired-token"));
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Giriş yapmalısınız.");
  await expect(page.locator("#title")).toHaveValue("Yetkisiz Deneme");
  await expect(page).toHaveURL(/\/admin\/new$/);
});

test("yavaş eski arama yanıtı yeni arama sonucunu ezmez", async ({ page }) => {
  await page.goto("/events");
  await expect(page.locator(".kart").first()).toBeVisible();
  let finishOld: () => void;
  const oldHandled = new Promise<void>((resolve) => { finishOld = resolve; });
  await page.route("**/events?*", async (route) => {
    const search = new URL(route.request().url()).searchParams.get("search");
    if (search === "eski") {
      await new Promise((resolve) => setTimeout(resolve, 600));
      try {
        await route.fulfill({ json: [{
          _id: "000000000000000000000001", owner: "000000000000000000000002",
          title: "Eski Yanıt", category: "Seminer", date: "20-12-2099",
          time: "12:00", location: "Salon", capacity: 1, description: "Gecikmiş yanıt",
        }] });
      } finally {
        finishOld();
      }
    } else await route.continue();
  });
  const old = page.waitForRequest((r) => new URL(r.url()).searchParams.get("search") === "eski");
  await page.locator("#event-search").fill("eski");
  await old;
  await page.locator("#event-search").fill("eslesmeyen-kelime");
  await expect(page.getByText("Henüz etkinlik yok.", { exact: false })).toBeVisible();
  await oldHandled;
  await expect(page.getByText("Eski Yanıt", { exact: true })).toHaveCount(0);
  await expect(page.locator("#event-search")).toHaveValue("eslesmeyen-kelime");
});

test("mobil görünüm taşmaz ve kullanıcı menüsü çalışır", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const user = await register(page);
  await login(page, user);
  await expect(page.getByRole("table")).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
  await page.getByRole("button", { name: "Çıkış", exact: true }).click();
  await expect(page.getByRole("navigation").getByRole("link", { name: "Giriş", exact: true })).toBeVisible();
});
