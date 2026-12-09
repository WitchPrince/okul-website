import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomBytes } from "node:crypto";
import { MongoMemoryServer } from "../../backend/node_modules/mongodb-memory-server/index.js";

const exec = promisify(execFile);
const mongo = await MongoMemoryServer.create();
const children = [];
const env = {
  ...process.env,
  MONGODB_URI: mongo.getUri("sprint11_e2e"),
  JWT_SECRET: randomBytes(48).toString("hex"),
  JWT_EXPIRES_IN: "1h",
  PORT: "4318",
  CORS_ORIGIN: "http://127.0.0.1:4317",
  VITE_API_BASE_URL: "http://127.0.0.1:4318",
};
let stopping = false;

async function stop() {
  if (stopping) return;
  stopping = true;
  await Promise.all(children.map((child) => new Promise((resolve) => {
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once("exit", resolve);
    child.kill("SIGTERM");
  })));
  await mongo.stop();
}

process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());

function start(command, args, cwd, ready) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    children.push(child);
    child.stdout.on("data", (data) => {
      if (String(data).includes(ready)) resolve();
    });
    child.stderr.on("data", (data) => process.stderr.write(data));
    child.once("error", reject);
    child.once("exit", (code) => {
      if (!stopping) {
        reject(new Error(`Test sunucusu kapandı: ${code}`));
        void stop().then(() => { process.exitCode = 1; });
      }
    });
  });
}

try {
  await exec(process.execPath, ["src/seed.js"], { cwd: new URL("../../backend/", import.meta.url), env });
  await start(process.execPath, ["src/server.js"], new URL("../../backend/", import.meta.url), "API:");
  await start(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "4317", "--strictPort"],
    new URL("../", import.meta.url), "Local:");
} catch (error) {
  console.error(error);
  await stop();
  process.exitCode = 1;
}
