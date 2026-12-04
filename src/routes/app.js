const router = require("express").Router();
const { requireAuth, allowRoles } = require("../middleware/auth");
const { read, write } = require("../services/jsonStore");
const safeUser = u => ({ id:u.id, username:u.username, name:u.name, role:u.role, nis:u.nis, nisn:u.nisn, gender:u.gender, className:u.className, photo:u.photo });
router.get("/dashboard", requireAuth, (req,res) => {
  const user = req.session.user;
  let students = read("users").filter(u => u.role === "siswa");
  let records = read("attendance");
  if (user.role === "siswa") records = records.filter(a => a.userId === user.id);
  if (user.role === "walikelas") records = records.filter(a => {
    const student = students.find(s => s.id === a.userId); return student && student.className === user.className;
  });
  const counts = { hadir:0, alpha:0, sakit:0, izin:0, terlambat:0 };
  records.forEach(a => { if (counts[a.status] !== undefined) counts[a.status]++; });
  res.json({ user, counts, attendance:records.slice(-30).reverse(), students: ["admin","operator","walikelas","guru"].includes(user.role) ? students.map(safeUser) : [], notifications:read("notifications").filter(n => n.targetRole === user.role || n.targetUserId === user.id).slice(-20).reverse(), approvals:user.role === "operator" ? read("approvals").filter(a => a.status === "menunggu") : [] });
});
router.get("/students", requireAuth, (req,res) => {
  const user = req.session.user;
  let list = read("users").filter(u => u.role === "siswa");
  if (user.role === "walikelas") list = list.filter(s => s.className === user.className);
  res.json(list.map(safeUser));
});
router.post("/attendance/manual", allowRoles("walikelas"), (req,res) => {
  const { userId, date, status, note } = req.body;
  const student = read("users").find(u => u.id === userId && u.role === "siswa");
  if (!student || student.className !== req.session.user.className) return res.status(403).json({ error:"Wali kelas hanya dapat mengubah absensi kelasnya sendiri." });
  if (!["hadir","alpha","sakit","izin","terlambat"].includes(status)) return res.status(400).json({ error:"Status absensi tidak valid." });
  const all = read("attendance");
  const idx = all.findIndex(a => a.userId === userId && a.date === date);
  const record = { id:`ABS-${Date.now()}`, userId, date, status, note:note || "", source:"manual-walikelas", updatedBy:req.session.user.id, updatedAt:new Date().toISOString() };
  if (idx >= 0) all[idx] = record; else all.push(record);
  write("attendance", all);
  write("activityLogs", [...read("activityLogs"), { action:"ubah_absensi_manual", actor:req.session.user.id, target:userId, at:new Date().toISOString() }]);
  res.json({ ok:true, record });
});
router.post("/reports", allowRoles("guru"), (req,res) => {
  const { studentId, message } = req.body;
  const student = read("users").find(u => u.id === studentId && u.role === "siswa");
  if (!student || !message) return res.status(400).json({ error:"Pilih siswa dan isi laporan." });
  const notifications = read("notifications");
  notifications.push({ id:`NTF-${Date.now()}`, targetRole:"walikelas", targetUserId:null, className:student.className, title:"Laporan ketidakhadiran dari guru", message:`${student.name} (${student.nis}) — ${message}`, createdAt:new Date().toISOString(), read:false });
  write("notifications", notifications);
  res.json({ ok:true });
});
router.post("/approvals", allowRoles("admin"), (req,res) => {
  const { action, targetId, before, after, reason } = req.body;
  if (!action || !targetId || !reason) return res.status(400).json({ error:"Lengkapi jenis perubahan, target, dan alasan." });
  const approvals = read("approvals");
  const item = { id:`ADMIN1-${Date.now()}`, code:`ADMIN1-${Date.now().toString().slice(-6)}`, action, targetId, before:before || null, after:after || null, reason, requestedBy:req.session.user.id, status:"menunggu", createdAt:new Date().toISOString() };
  approvals.push(item); write("approvals", approvals);
  write("notifications", [...read("notifications"), { id:`NTF-${Date.now()}`, targetRole:"operator", title:"Permintaan persetujuan admin", message:`${item.code}: ${action}`, createdAt:new Date().toISOString(), read:false }]);
  res.json({ ok:true, approval:item });
});
router.post("/approvals/:id/decision", allowRoles("operator"), (req,res) => {
  const { decision, note } = req.body;
  if (!["disetujui","ditolak"].includes(decision)) return res.status(400).json({ error:"Keputusan tidak valid." });
  const all = read("approvals"), item = all.find(a => a.id === req.params.id);
  if (!item) return res.status(404).json({ error:"Permintaan tidak ditemukan." });
  item.status = decision; item.decidedBy = req.session.user.id; item.decidedAt = new Date().toISOString(); item.operatorNote = note || "";
  write("approvals", all); res.json({ ok:true, item });
});
router.post("/profile/photo", requireAuth, (req,res) => {
  const { photo } = req.body;
  if (typeof photo !== "string" || photo.length > 500000) return res.status(400).json({ error:"Foto tidak valid atau terlalu besar." });
  const users = read("users"), user = users.find(u => u.id === req.session.user.id);
  user.photo = photo; write("users", users); res.json({ ok:true });
});
router.get("/settings", requireAuth, (req,res) => res.json(read("settings")));
router.post("/settings", allowRoles("operator"), (req,res) => {
  const current = read("settings"); const next = { ...current, ...req.body }; write("settings", next); res.json(next);
});
module.exports = router;
