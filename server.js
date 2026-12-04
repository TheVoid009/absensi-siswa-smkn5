const express = require("express");
const session = require("express-session");
const path = require("path");
const authRoutes = require("./src/routes/auth");
const appRoutes = require("./src/routes/app");
const { ensureData } = require("./src/services/jsonStore");

const app = express();
const PORT = process.env.PORT || 3000;

ensureData();
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "GANTI_SECRET_INI_SEBELUM_DEPLOY",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));
app.get(["/admin", "/operator"], (req, res) => res.redirect("/pengelola"));
app.get("/pengelola", (req, res) => res.sendFile(path.join(__dirname, "public", "pengelola.html")));
app.use("/api/auth", authRoutes);
app.use("/api", appRoutes);

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`Absensi SMKN 5 berjalan di http://localhost:${PORT}`));
