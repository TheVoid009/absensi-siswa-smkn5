function requireAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Silakan login terlebih dahulu." });
  next();
}
function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: "Silakan login terlebih dahulu." });
    if (!roles.includes(req.session.user.role)) return res.status(403).json({ error: "Akses tidak diizinkan." });
    next();
  };
}
module.exports = { requireAuth, allowRoles };
