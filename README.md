# Sistem Absensi SMKN 5 Telkom Banda Aceh

## Menjalankan
1. Buka terminal di folder proyek.
2. Jalankan `npm install`.
3. Jalankan `npm start`.
4. Login utama: `http://localhost:3000`.
5. Login Admin/Operator: `http://localhost:3000/pengelola`.

## Akun
- Username siswa menggunakan NIPD.
- Username guru: tersedia pada file `AKUN_LOGIN_SEKOLAH.csv`.
- Username wali kelas: tersedia pada file `AKUN_LOGIN_SEKOLAH.csv`.
- Akun Admin dan Operator: tersedia pada file `AKUN_LOGIN_SEKOLAH.csv`.
- Password setiap akun dibuat otomatis dan berbeda.

Simpan file `AKUN_LOGIN_SEKOLAH.csv` secara aman. File tersebut berisi password akun dan hanya untuk distribusi akun lokal.

## Data
- 225 akun siswa dari 8 rombongan belajar kelas XI.
- 8 akun wali kelas, satu untuk setiap rombongan belajar.
- 1 akun guru, 1 akun admin, dan 1 akun operator.
- Data JSON berada di folder `data`.
- Kolom NIK, tanggal lahir, dan tempat lahir tidak diimpor.

## Catatan teknis
- Penyimpanan JSON ini untuk prototipe lokal.
- Integrasi mesin fingerprint belum aktif karena merek dan tipe perangkat belum diketahui.
- Ganti `SESSION_SECRET` sebelum penggunaan di jaringan sekolah.
- Jangan gunakan data dan password prototipe sebagai kredensial produksi.
- Jangan simpan gambar sidik jari atau template biometrik mentah di JSON.
