const $ = id => document.getElementById(id);
let currentUser = null, dashboardData = null, activePage = "Ringkasan";
const portal = document.body.dataset.portal === "pengelola" ? "pengelola" : "utama";
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault(); $("loginError").textContent = "";
  try {
    const r = await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:$("username").value,password:$("password").value,portal})});
    const d = await r.json(); if(!r.ok) throw new Error(d.error);
    currentUser = d.user; await loadDashboard();
  } catch(err) {$("loginError").textContent=err.message;}
});
async function api(url, options={}) {
  const r=await fetch(url,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});
  const d=await r.json(); if(!r.ok) throw new Error(d.error||"Terjadi kesalahan"); return d;
}
async function loadDashboard(){
  dashboardData=await api("/api/dashboard"); currentUser=dashboardData.user;
  $("loginView").classList.add("hidden"); $("dashboardView").classList.remove("hidden");
  $("userName").textContent=currentUser.name; $("userRole").textContent=roleLabel(currentUser.role);
  $("avatar").textContent=(currentUser.name||"U").charAt(0).toUpperCase();
  renderNav(); renderPage("Ringkasan");
}
function roleLabel(r){return ({siswa:"Siswa",guru:"Guru",walikelas:"Wali Kelas",admin:"Administrator",operator:"Operator"})[r]||r;}
function pagesFor(r){
  if(r==="siswa") return ["Ringkasan","Riwayat Kehadiran","Profil"];
  if(r==="guru") return ["Ringkasan","Daftar Siswa","Kirim Laporan"];
  if(r==="walikelas") return ["Ringkasan","Data Siswa","Rekap Kelas","Input Absensi"];
  if(r==="admin") return ["Ringkasan","Permintaan Perubahan"];
  return ["Ringkasan","Persetujuan Admin","Data Sekolah","Pengaturan"];
}
function renderNav(){
  $("navigation").innerHTML=pagesFor(currentUser.role).map(p=>`<button class="${p===activePage?"active":""}" data-page="${p}">${p}</button>`).join("");
  $("navigation").querySelectorAll("button").forEach(b=>b.onclick=()=>renderPage(b.dataset.page));
}
function statCard(label,value,cls){return `<div class="stat ${cls}"><small>${label}</small><strong>${value||0}</strong></div>`}
function attendanceTable(rows){
  if(!rows?.length)return `<div class="empty">Belum ada data kehadiran.</div>`;
  return `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Nama / ID</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${a.date}</td><td>${a.userId}</td><td><span class="status ${a.status}">${a.status}</span></td><td>${a.note||"-"}</td></tr>`).join("")}</tbody></table></div>`;
}
function renderPage(page){
  activePage=page; renderNav(); $("pageTitle").textContent=page;
  const d=dashboardData, c=d.counts||{};
  let html=`<div class="welcome"><h2>${page}</h2></div>`;
  if(page==="Ringkasan"){
    html+=`<div class="stats">${statCard("Hadir",c.hadir,"green")}${statCard("Alpha",c.alpha,"red")}${statCard("Sakit",c.sakit,"blue")}${statCard("Izin",c.izin,"yellow")}</div>`;
    html+=`<section class="panel"><div class="panel-head"><h3>Riwayat kehadiran terbaru</h3></div>${attendanceTable(d.attendance)}</section>`;
    if(currentUser.role==="operator") html+=approvalList(d.approvals);
    if(currentUser.role==="walikelas"||currentUser.role==="admin"||currentUser.role==="operator") html+=studentTable(d.students);
    if(d.notifications?.length) html+=`<section class="panel"><div class="panel-head"><h3>Notifikasi</h3></div>${d.notifications.map(n=>`<div class="notice"><b>${n.title||"Notifikasi"}</b><br>${n.message}</div>`).join("")}</section>`;
  } else if(page==="Riwayat Kehadiran") html+=`<section class="panel"><h3>Riwayat kehadiran</h3>${attendanceTable(d.attendance)}</section>`;
  else if(page==="Profil") html+=`<section class="panel"><h3>Foto profil</h3><form id="photoForm" class="profile-form"><input class="field" type="file" id="photoFile" accept="image/*" required><button class="primary-btn">Simpan foto</button></form></section>`;
  else if(page==="Daftar Siswa"||page==="Data Siswa") html+=studentTable(d.students);
  else if(page==="Rekap Kelas") html+=`<section class="panel"><h3>Rekap kelas ${currentUser.className||""}</h3><div class="stats">${statCard("Hadir",c.hadir,"green")}${statCard("Alpha",c.alpha,"red")}${statCard("Sakit",c.sakit,"blue")}${statCard("Izin",c.izin,"yellow")}</div>${attendanceTable(d.attendance)}</section>`;
  else if(page==="Input Absensi") html+=`<section class="panel"><h3>Input absensi manual — kelas ${currentUser.className}</h3><form id="manualForm"><div class="form-row"><select class="field" id="studentId" required><option value="">Pilih siswa</option>${d.students.map(s=>`<option value="${s.id}">${s.name} — ${s.nis||s.id}</option>`).join("")}</select><input class="field" type="date" id="attendanceDate" required value="${new Date().toISOString().slice(0,10)}"><select class="field" id="attendanceStatus"><option value="hadir">Hadir</option><option value="alpha">Alpha</option><option value="sakit">Sakit</option><option value="izin">Izin</option><option value="terlambat">Terlambat</option></select></div><input class="field" id="attendanceNote" placeholder="Keterangan (opsional)"><div class="form-row"><button class="primary-btn">Simpan absensi</button></div></form></section>`;
  else if(page==="Kirim Laporan") html+=`<section class="panel"><h3>Kirim laporan kepada wali kelas</h3><form id="reportForm"><div class="form-row"><select class="field" id="reportStudent"><option value="">Pilih siswa</option>${d.students.map(s=>`<option value="${s.id}">${s.name} — ${s.nis||s.id}</option>`).join("")}</select></div><textarea class="field" id="reportMessage" placeholder="Contoh: siswa tidak hadir saat pembelajaran..." required></textarea><div class="form-row"><button class="primary-btn">Kirim laporan</button></div></form></section>`;
  else if(page==="Permintaan Perubahan") html+=`<section class="panel"><h3>Ajukan perubahan data</h3><form id="approvalForm"><div class="form-row"><select class="field" id="changeAction"><option>Perubahan data absensi</option><option>Perubahan nama siswa</option><option>Perubahan NIS / NISN</option><option>Perubahan kode fingerprint</option></select><input class="field" id="targetId" placeholder="ID siswa / target" required></div><textarea class="field" id="changeReason" placeholder="Alasan perubahan" required></textarea><div class="form-row"><button class="primary-btn">Kirim permintaan</button></div></form></section>`;
  else if(page==="Persetujuan Admin") html+=approvalList(d.approvals);
  else if(page==="Data Sekolah") html+=studentTable(d.students);
  else if(page==="Pengaturan") html+=`<section class="panel"><h3>Pengaturan sekolah</h3><form id="settingsForm"><div class="form-row"><input class="field" id="schoolName" placeholder="Nama sekolah" value="SMKN 5 TELKOM BANDA ACEH"><input class="field" id="academicYear" placeholder="Tahun ajaran" value="2026/2027"></div><div class="form-row"><select class="field" id="semester"><option>Ganjil</option><option>Genap</option></select><select class="field" id="warningCount"><option value="2">Peringatan setelah 2 hari alpha</option><option value="3">Peringatan setelah 3 hari alpha</option></select></div><button class="primary-btn">Simpan pengaturan</button></form></section>`;
  $("content").innerHTML=html; bindForms();
}
function studentTable(students){
  if(!students?.length)return `<section class="panel"><div class="empty">Belum ada data siswa. Data contoh dapat ditambahkan melalui file data/users.json.</div></section>`;
  return `<section class="panel"><div class="panel-head"><h3>Data siswa</h3><span class="muted">${students.length} siswa</span></div><div class="table-wrap"><table><thead><tr><th>Nama</th><th>NIS</th><th>NISN</th><th>Kelas</th></tr></thead><tbody>${students.map(s=>`<tr><td>${s.name}</td><td>${s.nis||"-"}</td><td>${s.nisn||"-"}</td><td>${s.className||"-"}</td></tr>`).join("")}</tbody></table></div></section>`;
}
function approvalList(items){
  if(!items?.length)return `<section class="panel"><h3>Persetujuan admin</h3><div class="empty">Tidak ada permintaan yang menunggu persetujuan.</div></section>`;
  return `<section class="panel"><h3>Permintaan persetujuan admin</h3>${items.map(a=>`<div class="notice"><b>${a.code}</b> · ${a.action}<br>Target: ${a.targetId}<br>Alasan: ${a.reason}<br><small>${a.createdAt}</small><div class="form-row"><button class="action-btn" onclick="decide('${a.id}','disetujui')">Setujui</button><button class="action-btn" onclick="decide('${a.id}','ditolak')">Tolak</button></div></div>`).join("")}</section>`;
}
async function decide(id,decision){try{await api(`/api/approvals/${id}/decision`,{method:"POST",body:JSON.stringify({decision})});await loadDashboard();}catch(e){alert(e.message)}}
function bindForms(){
  $("manualForm")?.addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/attendance/manual",{method:"POST",body:JSON.stringify({userId:$("studentId").value,date:$("attendanceDate").value,status:$("attendanceStatus").value,note:$("attendanceNote").value})});await loadDashboard();renderPage("Input Absensi");alert("Absensi berhasil disimpan.");}catch(x){alert(x.message)}});
  $("reportForm")?.addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/reports",{method:"POST",body:JSON.stringify({studentId:$("reportStudent").value,message:$("reportMessage").value})});alert("Laporan dikirim ke wali kelas.");e.target.reset();}catch(x){alert(x.message)}});
  $("approvalForm")?.addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/approvals",{method:"POST",body:JSON.stringify({action:$("changeAction").value,targetId:$("targetId").value,reason:$("changeReason").value})});alert("Permintaan dikirim ke operator.");await loadDashboard();renderPage("Permintaan Perubahan");}catch(x){alert(x.message)}});
  $("photoForm")?.addEventListener("submit",async e=>{e.preventDefault();const f=$("photoFile").files[0];if(!f)return;if(f.size>350000){alert("Ukuran foto maksimal 350 KB.");return}const reader=new FileReader();reader.onload=async()=>{try{await api("/api/profile/photo",{method:"POST",body:JSON.stringify({photo:reader.result})});alert("Foto profil diperbarui.");}catch(x){alert(x.message)}};reader.readAsDataURL(f)});
  $("settingsForm")?.addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/settings",{method:"POST",body:JSON.stringify({schoolName:$("schoolName").value,academicYear:$("academicYear").value,semester:$("semester").value,consecutiveAlphaWarning:Number($("warningCount").value)})});alert("Pengaturan disimpan.");}catch(x){alert(x.message)}});
}
$("logoutBtn").addEventListener("click",async()=>{await api("/api/auth/logout",{method:"POST"});location.href="/";});
(async()=>{try{const d=await api("/api/auth/me");if(d.user){currentUser=d.user;await loadDashboard()}}catch(e){}})();
