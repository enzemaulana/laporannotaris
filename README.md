# Notaris & PPAT Sonia Alini Asmarani — Sistem Laporan Kerjaan

Aplikasi web internal untuk mencatat, memantau progres, memvisualisasikan grafik, dan mencetak laporan harian hingga tahunan (2020–2060) bagi kantor **Notaris & PPAT Sonia Alini Asmarani**.

## Struktur Layanan & Data
- **Divisi PPAT:**
  - **PPAT Perorangan** (Jumlah semua debitur, Nama Debitur, Jenis Pekerjaan, Keterangan, status selesai)
  - **BTN Conven** (6 PT developer default + total debitur, jumlah per PT, dan keterangan per PT)
  - **BSN Syariah** (5 PT developer default + total debitur, jumlah per PT, dan keterangan per PT)
- **Divisi Notaris:**
  - **Fidusia** (FIF Pandeglang & FIF Rangkas + jumlah debitur & keterangan per cabang)
  - **PT**, **CV**, **Yayasan**, **PT Perorangan**, **Lainnya** (Jumlah debitur, Nama Badan, Keterangan, status selesai)

## Fitur Utama
- Dashboard ringkasan 9 kategori (Total Debitur vs Sudah Selesai).
- Grafik interaktif perbandingan kategori, tren bulanan, dan distribusi per perusahaan/cabang.
- Filter **Bulan** (`Januari–Desember`) & **Tahun** (`2020–2060`).
- Rekap **Harian**, **Mingguan**, **Bulanan**, dan **Tahunan** lengkap dengan ekspor Excel (`.csv` UTF-8) & Cetak/PDF.
- Master Mitra & Perusahaan (`partners`) yang dapat ditambah/diedit/dinonaktifkan Admin.
- Manajemen Pengguna berbasis RBAC (`admin`, `staff`, `pending`) dengan Google Sign-In.
- Riwayat perubahan progres berkas (`progressLogs` subcollection, append-only).
- Backup data rutin format JSON oleh Admin.

## Firebase & Keamanan
- Layanan yang digunakan: **Firebase Authentication (Google Sign-In)**, **Cloud Firestore (Enterprise Edition)**, dan **Firestore Security Rules**.
- Konfigurasi aplikasi dimuat dari `firebase-applet-config.json`.
- Skema data terstruktur terdokumentasi di `firebase-blueprint.json`.
- Aturan keamanan Zero Trust berada di `firestore.rules` (default-deny, RBAC ketat, isolasi PII pada `users`, validasi tipe & panjang string, kunci status terminal `SELESAI`/`BATAL` untuk non-admin, dan verifikasi server timestamp).
- Harap tinjau kembali `firestore.rules` sebelum memperluas akses ke lebih banyak pengguna.

## Pengujian & Audit
- Static lint aturan keamanan: `npx eslint firestore.rules`
- Skenario uji *Dirty Dozen*: `firestore.rules.test.ts` (untuk dijalankan dengan Firebase Emulator Suite)
- Build produksi: `npm run build`
- Lint kode aplikasi: `npm run lint`

## Backup & Monitoring
- Sinkronisasi cloud **bukan** pengganti backup. Unduh arsip JSON secara berkala melalui menu **Pengguna & Pengaturan → Backup JSON** dan simpan di media aman milik kantor.
- Pantau kuota baca/tulis harian di Firebase Console (paket Spark free tier Cloud Firestore Enterprise mereset kuota harian setiap tengah malam waktu Pacific).
