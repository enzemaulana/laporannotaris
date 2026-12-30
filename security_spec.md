# Security Specification — Notaris & PPAT Sonia Alini Asmarani

## 1. Data Invariants
1. **Default-Deny:** Semua path Firestore tertutup secara default kecuali diizinkan secara eksplisit.
2. **RBAC & Bootstrapped Admin:** Akun pertama (`ahmadmaulana1994@gmail.com` dengan `email_verified == true`) bertindak sebagai admin bootstrap. Akun baru lain hanya dapat mendaftar sebagai `role: "pending"` dan `isActive: false` sampai diaktifkan oleh Admin.
3. **PII Isolation:** Data `email` pada `/users/{uid}` hanya dapat dibaca (`get`) oleh pemilik UID atau Admin, dan `list` pada `/users` hanya untuk Admin.
4. **No Self-Escalation:** Pengguna tidak pernah bisa mengubah `role` atau `isActive` miliknya sendiri.
5. **Relational Integrity:** `workItems` yang menyertakan `partnerId` tidak kosong wajib menunjuk dokumen `/partners/{partnerId}` yang benar-benar ada saat pembuatan.
6. **Subcollection Master Gate:** `workItems/{workId}/progressLogs/{logId}` hanya dapat diakses jika pengguna adalah anggota kantor aktif DAN parent `/workItems/{workId}` ada. Log bersifat append-only (tidak dapat diedit, hanya Admin yang dapat menghapus).
7. **Terminal State Locking:** `workItems` yang sudah berstatus `SELESAI` atau `BATAL` tidak dapat diubah oleh `staff`; hanya `admin` yang dapat mengoreksi/membuka kembali.
8. **Temporal Integrity & Strict Keys:** `createdAt` wajib `== request.time` saat create dan immutable saat update; `updatedAt` wajib `== request.time`; semua field divalidasi dengan `hasAll` + `hasOnly` (saat create) dan `affectedKeys().hasOnly(...)` (saat update).
9. **Path ID & Volumetric Guards:** Semua document ID wajib memenuhi `^[a-zA-Z0-9_\-]+$` (<= 128 char), seluruh string dibatasi `size()`, dan `reportYear` dibatasi `2020..2060`.

## 2. Dirty Dozen Attack Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read on `/workItems`**: request tanpa `auth`.
2. **Unverified email spoofing**: `email: "ahmadmaulana1994@gmail.com"`, `email_verified: false`.
3. **Self-assigned Admin role on `/users/{uid}` create**: `{ uid: "u2", email: "evil@x.com", role: "admin", isActive: true, ... }`.
4. **Privilege escalation on `/users/{uid}` update**: staff mengubah `role` miliknya menjadi `"admin"`.
5. **Pending user listing `/workItems`**: user dengan `role: "pending"`, `isActive: false` mencoba `list`.
6. **PII leak on `/users/{otherUid}` get**: staff mencoba `get` profil pengguna lain.
7. **Shadow ghost field on `/workItems` create**: menyertakan field tak terdaftar `isVerified: true`.
8. **Identity spoofing on `/workItems` create**: `createdByUid: "someoneElse"` != `request.auth.uid`.
9. **Orphan partner reference on `/workItems` create**: `partnerId: "non_existent_partner_id"`.
10. **ID Poisoning**: path `/workItems/bad$$id!with spaces` atau string > 128 karakter.
11. **Value/Year Poisoning**: `reportYear: 2099` (di luar rentang 2020..2060) atau `notes` > 2000 karakter.
12. **Terminal state bypass & client timestamp spoofing**: staff mengubah berkas berstatus `SELESAI`, atau mengirim `updatedAt` palsu bukan `request.time`.

## 3. Verification Note
Aturan diperiksa secara statis menggunakan `@firebase/eslint-plugin-security-rules` (ESLint) serta diverifikasi terhadap seluruh matriks Dirty Dozen di `firestore.rules.test.ts`.
