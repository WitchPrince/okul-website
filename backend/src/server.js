import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { User } from "./models/user-model.js";

const PORT = process.env.PORT || 3000;

if (!process.env.JWT_SECRET?.trim()) {
  console.error("JWT_SECRET tanımlı değil. .env dosyasına uzun ve rastgele bir değer ekleyin.");
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    await User.init();
    app.listen(PORT, () => {
      console.log(`API: http://localhost:${PORT}`);
    });
  } catch (err) {
    const message = process.env.MONGODB_URI
      ? `Veritabanı hazırlanamadı (${err.name}). MONGODB_URI ve ağ erişimini kontrol edin.`
      : "MONGODB_URI tanımlı değil";
    console.error(message);
    process.exitCode = 1;
  }
}
