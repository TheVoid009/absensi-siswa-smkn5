const router = require("express").Router();
const crypto = require("crypto");
const { read } = require("../services/jsonStore");

function verifyPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "hex");
  const expected = Buffer.from(parts[2], "hex");
  const actual = crypto.scryptSync(String(password), salt, expected.length, { N: 16384, r: 8, p: 1 });
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

router.post("/login", (req, res) => {
  const { username, password, portal } = req.body;
  if (!username || !password) return res.status(400).json({ error: "Username dan password wajib diisi." });
  const user = read("users").find(u => String(u.username).toLowerCase() === String(username).toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: "Akun atau password tidak sesuai." });
  }
  const adminSide = ["admin", "operator"].includes(user.role);
  if ((portal === "pengelola") !== adminSide) {
    return res.status(403).json({ error: "Gunakan halaman login yang sesuai dengan akun." });
  }
  req.session.user = {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    className: user.className || ""
  };
  res.json({ user: req.session.user });
});

router.get("/me", (req, res) => res.json({ user: req.session.user || null }));
router.post("/logout", (req, res) => req.session.destroy(() => res.json({ ok: true })));
module.exports = router;
