const fs = require("fs");
const path = require("path");
const DATA = path.join(__dirname, "../../data");
const defaults = {
  users: [],
  attendance: [],
  approvals: [],
  notifications: [],
  classes: [],
  settings: { schoolName:"SMKN 5 TELKOM BANDA ACEH", logo:"", academicYear:"2026/2027", semester:"Ganjil", consecutiveAlphaWarning:2, attendanceSchedule:"masuk-pulang" },
  holidays: [],
  activityLogs: []
};
function read(name) {
  const p = path.join(DATA, `${name}.json`);
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, "utf8"));
}
function write(name, value) {
  const p = path.join(DATA, `${name}.json`);
  const tmp = `${p}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, p);
}
function ensureData() {
  fs.mkdirSync(DATA, { recursive: true });
  for (const [name, value] of Object.entries(defaults)) {
    const p = path.join(DATA, `${name}.json`);
    if (!fs.existsSync(p)) write(name, value);
  }
}
module.exports = { read, write, ensureData };
