import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import { User } from "../src/models/user-model.js";
import { Event } from "../src/models/event-model.js";
import { todayStart, formatDate } from "../src/utils/date.js";

const exec = promisify(execFile);
const cwd = new URL("../", import.meta.url);
const password = randomBytes(18).toString("hex");
let mongo;
let server;
let baseUrl;
let userA;
let userB;
let tokenA;
let tokenB;
let eventId;

async function request(path, { method = "GET", body, token, authorization } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(authorization !== undefined ? { Authorization: authorization } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  const result = text ? JSON.parse(text) : null;
  if (result) {
    assert.ok(!text.includes("passwordHash"));
    assert.ok(!text.includes(password));
  }
  if (response.status >= 400) assert.equal(typeof result.error.message, "string");
  return { status: response.status, body: result, text };
}

before(async () => {
  process.env.JWT_SECRET = randomBytes(48).toString("hex");
  process.env.JWT_EXPIRES_IN = "1h";
  mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri("sprint10_test");
  for (let i = 0; i < 2; i++) {
    await exec(process.execPath, ["src/seed.js"], {
      cwd, env: { ...process.env, MONGODB_URI: uri },
    });
  }
  await mongoose.connect(uri);
  await User.init();
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
}, { timeout: 120000 });

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test("seed iki kez çalışır; altı Date kaydının sahibi hash parolalı kullanıcıdır", async () => {
  assert.equal(await User.countDocuments(), 1);
  assert.equal(await Event.countDocuments(), 6);
  const seedUser = await User.findOne().select("+passwordHash");
  assert.match(seedUser.passwordHash, /^\$2[aby]\$10\$/);
  assert.equal(seedUser.toJSON().passwordHash, undefined);
  assert.equal(seedUser.toJSON().__v, undefined);
  for (const event of await Event.collection.find().toArray()) {
    assert.ok(event.date instanceof Date);
    assert.equal(event.owner.toString(), seedUser.id ?? seedUser._id.toString());
  }
});

test("register eksik, yanlış tür ve kısa parolayı 400 ile reddeder", async () => {
  for (const body of [
    {}, [], { name: "A", email: "a@example.com" },
    { name: "A", email: "a@example.com", password: "12345" },
    { name: " ", email: "a@example.com", password },
    { name: "A", email: { $ne: null }, password },
    { name: "A", email: "a@example.com", password: 123456 },
    { name: "A", email: "a@example.com", password: "a".repeat(73) },
  ]) {
    assert.equal((await request("/auth/register", { method: "POST", body })).status, 400);
  }
});

test("A ve B kaydolur; email normalize edilir, hash saklanır ama yanıtlanmaz", async () => {
  for (const name of ["A", "B"]) {
    const result = await request("/auth/register", {
      method: "POST", body: { name, email: ` ${name}@Example.com `, password },
    });
    assert.equal(result.status, 201);
    assert.deepEqual(Object.keys(result.body).sort(), ["_id", "email", "name"]);
    assert.equal(result.body.email, `${name.toLowerCase()}@example.com`);
    if (name === "A") userA = result.body;
    else userB = result.body;
  }
  const stored = await User.findById(userA._id).select("+passwordHash");
  assert.ok(await bcrypt.compare(password, stored.passwordHash));
  assert.notEqual(stored.passwordHash, password);
  const duplicate = await request("/auth/register", {
    method: "POST", body: { name: "Tekrar", email: " A@EXAMPLE.COM ", password },
  });
  assert.equal(duplicate.status, 409);
});

test("eşzamanlı aynı email kayıtlarından yalnızca biri 201, diğeri 409 alır", async () => {
  const results = await Promise.all([1, 2].map(() => request("/auth/register", {
    method: "POST", body: { name: "Yarış", email: "race@example.com", password },
  })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test("login yanlış parola ve olmayan email için aynı 401 yanıtını verir", async () => {
  const wrong = await request("/auth/login", {
    method: "POST", body: { email: userA.email, password: "incorrect" },
  });
  const missing = await request("/auth/login", {
    method: "POST", body: { email: "missing@example.com", password },
  });
  assert.equal(wrong.status, 401);
  assert.equal(missing.status, 401);
  assert.deepEqual(wrong.body, missing.body);
  for (const body of [{}, [], { email: { $ne: null }, password }]) {
    assert.equal((await request("/auth/login", { method: "POST", body })).status, 401);
  }
});

test("login token ve user döndürür; sub doğru, süre bir saattir", async () => {
  for (const user of [userA, userB]) {
    const result = await request("/auth/login", {
      method: "POST", body: { email: ` ${user.email.toUpperCase()} `, password },
    });
    assert.equal(result.status, 200);
    assert.deepEqual(Object.keys(result.body).sort(), ["token", "user"]);
    assert.deepEqual(result.body.user, user);
    const payload = jwt.verify(result.body.token, process.env.JWT_SECRET);
    assert.equal(payload.sub, user._id);
    assert.equal(payload.exp - payload.iat, 3600);
    assert.deepEqual(Object.keys(payload).sort(), ["exp", "iat", "sub"]);
    if (user === userA) tokenA = result.body.token;
    else tokenB = result.body.token;
  }
});

test("/me geçerli token ile kullanıcıyı verir; geçersiz token türleri 401 alır", async () => {
  const result = await request("/auth/me", { token: tokenA });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, userA);
  for (const authorization of [
    undefined, tokenA, "Bearer", "Bearer ", "Bearer invalid",
    `Bearer ${jwt.sign({ sub: userA._id }, randomBytes(32).toString("hex"))}`,
    `Bearer ${jwt.sign({ sub: userA._id }, process.env.JWT_SECRET, { expiresIn: -1 })}`,
    `Bearer ${jwt.sign({ sub: "invalid-id" }, process.env.JWT_SECRET)}`,
    `Bearer ${jwt.sign({}, process.env.JWT_SECRET)}`,
    `Bearer ${jwt.sign({ sub: userA._id }, process.env.JWT_SECRET, { algorithm: "HS384" })}`,
  ]) {
    assert.equal((await request("/auth/me", { authorization })).status, 401);
  }
  const parts = tokenA.split(".");
  parts[1] = Buffer.from(JSON.stringify({ sub: userB._id })).toString("base64url");
  assert.equal((await request("/auth/me", { token: parts.join(".") })).status, 401);
});

test("token olmadan tüm etkinlik yazma rotaları 401 döndürür", async () => {
  const event = await Event.findOne();
  for (const [path, method] of [
    ["/events", "POST"], [`/events/${event._id}`, "PATCH"], [`/events/${event._id}`, "DELETE"],
  ]) {
    assert.equal((await request(path, { method, body: {} })).status, 401);
  }
});

test("POST sahte owner ve kimliği yok sayar, sahibini token'dan alır", async () => {
  const result = await request("/events", {
    method: "POST", token: tokenA,
    body: {
      title: "Sahiplik Atölyesi", category: "Atölye", date: "20-12-2026", capacity: 30,
      owner: userB._id, _id: new mongoose.Types.ObjectId().toString(), createdAt: "2000-01-01",
    },
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.owner, userA._id);
  assert.equal(result.body.date, "20-12-2026");
  eventId = result.body._id;
});

test("başkasının etkinliği PATCH ve DELETE için 403 alır ve değişmez", async () => {
  const before = await Event.findById(eventId);
  for (const method of ["PATCH", "DELETE"]) {
    const result = await request(`/events/${eventId}`, {
      method, token: tokenB, body: { title: "İzinsiz Değişiklik" },
    });
    assert.equal(result.status, 403);
  }
  assert.equal((await Event.findById(eventId)).title, before.title);
});

test("var olmayan etkinlik giriş yapmış kullanıcıya önce 404 verir", async () => {
  for (const id of ["yok", new mongoose.Types.ObjectId().toString()]) {
    for (const method of ["PATCH", "DELETE"]) {
      assert.equal((await request(`/events/${id}`, {
        method, token: tokenB, body: {},
      })).status, 404);
    }
  }
});

test("sahibi geçersiz alanları değiştiremez, geçerli kısmi PATCH 200 alır", async () => {
  for (const body of [
    {}, { owner: userB._id }, { _id: "abc" }, { createdAt: "x" }, { updatedAt: "x" },
    { __v: 2 }, { $set: { owner: userB._id } }, { "owner.x": "x" },
    { title: "x" }, { capacity: -1 }, { category: "Parti" },
    { date: "31-02-2026" }, { date: "2026-12-20" }, { date: null },
  ]) {
    assert.equal((await request(`/events/${eventId}`, {
      method: "PATCH", token: tokenA, body,
    })).status, 400);
  }
  const result = await request(`/events/${eventId}`, {
    method: "PATCH", token: tokenA, body: { title: "  Yeni Başlık  ", capacity: 55, date: "25-12-2026" },
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.title, "Yeni Başlık");
  assert.equal(result.body.capacity, 55);
  assert.equal(result.body.date, "25-12-2026");
  assert.equal(result.body.owner, userA._id);
  assert.equal(result.body.category, "Atölye");
});

test("Sprint 9 GET, arama ve tarih-saat sıralaması token olmadan çalışır", async () => {
  const health = await request("/health");
  assert.equal(health.body.student, "2416501044");
  const list = await request("/events");
  assert.equal(list.status, 200);
  const parse = (s) => { const [d, m, y] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  list.body.forEach((e, i) => {
    assert.match(e.date, /^\d{2}-\d{2}-\d{4}$/);
    if (i) assert.ok(parse(e.date) >= parse(list.body[i - 1].date));
  });
  assert.equal((await request(`/events/${eventId}`)).status, 200);
  const search = await request("/events?search=at%C3%B6lye&category=At%C3%B6lye");
  assert.ok(search.body.length > 0);
  search.body.forEach((e) => {
    assert.equal(e.category, "Atölye");
    assert.ok(e.title.toLocaleLowerCase("tr").includes("atölye"));
  });
  assert.equal((await request("/events?search=%28")).status, 200);
  assert.equal((await request("/events?search=.*")).body.length, 0);
  assert.equal((await request("/events?search=a&search=b")).status, 400);
  const today = todayStart();
  const ids = [];
  for (const [offset, time] of [[0, "15:00"], [-1, "10:00"], [0, "08:00"]]) {
    const event = await Event.create({
      title: "Tarih Sınırı", category: "Seminer", owner: userA._id,
      date: formatDate(new Date(today.getTime() + offset * 86400000)), time,
    });
    ids.push(event._id.toString());
  }
  const upcoming = await request("/events/upcoming");
  assert.equal(upcoming.status, 200);
  const resultIds = upcoming.body.map((e) => e._id);
  assert.ok(resultIds.includes(ids[0]));
  assert.ok(!resultIds.includes(ids[1]));
  assert.ok(resultIds.indexOf(ids[2]) < resultIds.indexOf(ids[0]));
  upcoming.body.forEach((e) => assert.ok(parse(e.date) >= today.getTime()));
});

test("sahibi DELETE 204 ve boş gövde alır; tekrar GET/DELETE 404 olur", async () => {
  const result = await request(`/events/${eventId}`, { method: "DELETE", token: tokenA });
  assert.equal(result.status, 204);
  assert.equal(result.text, "");
  assert.equal((await request(`/events/${eventId}`)).status, 404);
  assert.equal((await request(`/events/${eventId}`, { method: "DELETE", token: tokenA })).status, 404);
});

test("silinmiş kullanıcı /me üzerinde 401 alır", async () => {
  await User.findByIdAndDelete(userB._id);
  assert.equal((await request("/auth/me", { token: tokenB })).status, 401);
});

test("JWT_SECRET yokken sunucu MongoDB'ye bağlanmadan durur", async () => {
  await assert.rejects(
    exec(process.execPath, ["src/server.js"], {
      cwd, env: { ...process.env, JWT_SECRET: "", MONGODB_URI: "mongodb://127.0.0.1:1/test" },
      timeout: 5000,
    }),
    (err) => err.code === 1 && err.stderr.includes("JWT_SECRET") && !err.stdout.includes("MongoDB bağlandı"),
  );
});
