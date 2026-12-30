# Product Requirements Document (PRD): SapaDesk

> **Catatan:** Nama produk **SapaDesk** dan bisnis demo **Kopi Senja Roastery** adalah *working placeholder* yang bisa diganti kapan saja.

---

## 1. Ringkasan Produk

**SapaDesk** adalah platform chatbot customer support berbasis *Knowledge Base* (RAG) yang memungkinkan pemilik bisnis (UMKM, cafe, toko online) memasang asisten chat otomatis di website mereka lewat satu cuplikan kode embed, sekaligus mengelola isi pengetahuan bot dan memantau percakapan melalui Admin Dashboard.

### Tujuan Ganda Proyek
1. **Portfolio Recruiter:** Menunjukkan kemampuan *full-stack AI product engineering* secara nyata (RAG pipeline, streaming response, kutipan sumber, rate limiting, embeddable widget, dan Admin Dashboard) melalui live demo publik yang bisa langsung diuji tanpa wajib mendaftar.
2. **Potensi Komersial:** Dirancang dengan struktur produk SaaS yang rapi sehingga bisa langsung dikembangkan lebih lanjut untuk dijual sebagai layanan atau template chatbot CS 24 jam bagi bisnis lokal.

### Skenario Demo Bawaan (Zero-Friction Demo)
Agar recruiter atau calon klien langsung paham nilai produk dalam 10 detik pertama, aplikasi dilengkapi data awal (*seed data*) dari bisnis dummy **Kopi Senja Roastery** (daftar menu & harga, jam buka, lokasi cabang, cara pemesanan, kebijakan komplain, dan FAQ). Pengunjung bisa:
1. Langsung menguji **Chat Widget** di halaman demo.
2. Masuk ke **Admin Dashboard (Mode Sandbox)** tanpa perlu buat akun.
3. Menambah atau mengubah satu entri FAQ, lalu langsung mengetes ulang di widget dan melihat jawaban bot berubah secara instan.

---

## 2. Target Pengguna & Persona

| Persona | Peran | Kebutuhan Utama |
| :--- | :--- | :--- |
| **Pelanggan Bisnis** | Pengunjung website toko/cafe | Mendapat jawaban cepat dan akurat (harga, menu, jam buka, kebijakan) kapan saja tanpa menunggu admin membalas manual. |
| **Pemilik Bisnis / Admin** | Pengelola UMKM atau toko online | Memperbarui informasi produk/FAQ dengan mudah, menyesuaikan tampilan widget dengan warna brand, dan melihat pertanyaan apa saja yang sering ditanyakan pelanggan. |
| **Recruiter / Calon Klien** | Penguji live demo portfolio | Langsung mencoba alur lengkap (Widget + Admin + RAG) tanpa hambatan registrasi, dan melihat kualitas arsitektur serta UX produk. |

---

## 3. Goals, Non-Goals, dan Anti-Goals

### Goals (Target Utama MVP v1)
- **Jawaban terikat data (grounded):** Chatbot hanya menjawab berdasarkan dokumen dan FAQ yang tersimpan di Knowledge Base, disertai referensi sumber yang dipakai.
- **Respons streaming real-time:** Jawaban muncul bertahap token demi token agar terasa responsif.
- **Widget siap pasang:** Bisa disematkan ke website lain melalui satu baris kode `<script>`.
- **100% gratis untuk hosting portfolio:** Seluruh arsitektur berjalan nyaman di free tier tanpa kendala *cold-start sleep* pada sisi web utama.

### Non-Goals (Sengaja Tidak Masuk MVP v1)
- Integrasi channel pihak ketiga (WhatsApp Business API, Instagram DM, Telegram).
- Sistem pembayaran/langganan otomatis (Stripe/Midtrans).
- Live chat handoff ke agen manusia secara real-time (WebSocket multi-agent inbox).
- Multi-bahasa otomatis atau voice chat.

### Anti-Goals (Hal yang Harus Dihindari)
- **Menjadi bungkus ChatGPT polos:** Bot tidak boleh menjawab topik bebas di luar bisnis (misalnya disuruh menulis puisi atau mengerjakan soal matematika) tanpa batas konteks.
- **Memaksa login untuk demo:** Recruiter cenderung langsung menutup tab jika harus daftar akun hanya untuk mencoba portfolio.
- **Kuota API jebol:** Endpoint publik tidak boleh dibiarkan terbuka tanpa pembatasan (*rate limit*) dan batas ukuran dokumen.
- **Data dan statistik palsu:** Dashboard hanya menampilkan metrik yang benar-benar dihitung dari database (tidak ada angka dummy seperti "10.000+ pengguna aktif").

---

## 4. Cakupan Fitur

### A. MVP v1 (Fokus Utama Portfolio)

#### 1. Halaman Landing & Interactive Demo (`/`)
- Penjelasan singkat cara kerja produk dan tombol langsung menuju Admin Sandbox.
- Simulasi halaman toko dummy (**Kopi Senja Roastery**) dengan **Chat Widget** aktif di pojok kanan bawah sehingga pengunjung bisa langsung mencoba percakapan.

#### 2. Embeddable Chat Widget (`/widget/[botId]` + `widget.js`)
- Tombol pemicu (*floating launcher*) yang bisa dibuka dan ditutup dengan mulus di desktop maupun mobile.
- Tampilan awal (*empty state*) menampilkan pesan sapaan dan maksimal 3 tombol pertanyaan cepat (*quick prompts*).
- Streaming jawaban real-time beserta indikator sedang mengetik (*loading state*).
- **Kutipan sumber (*source citation*):** Di bawah jawaban bot, tampil label kecil berisi nama dokumen/FAQ yang menjadi dasar jawaban.
- **Fallback jujur:** Jika tidak ditemukan potongan data yang cukup relevan di Knowledge Base, bot menyatakan secara jujur bahwa informasi belum tersedia dan menyarankan kontak admin.
- Tombol feedback sederhana pada tiap jawaban bot (Terbantu / Kurang tepat) dan tombol reset percakapan.
- Penanganan *error state* yang jelas (misalnya saat batas pesan per sesi tercapai atau koneksi terputus).

#### 3. Admin Dashboard (`/dashboard`)
- **Ringkasan (`/dashboard`):** Menampilkan jumlah dokumen aktif, total percakapan tercatat, rasio feedback positif/negatif dari data nyata, dan daftar 5 percakapan terakhir.
- **Knowledge Base (`/dashboard/knowledge`):**
  - Daftar seluruh sumber pengetahuan beserta status indeks (`indexing`, `ready`, `failed`) dan jumlah potongan teks (*chunks*).
  - Tambah pengetahuan lewat **form teks/FAQ** (judul + isi) atau **unggah file** (`.txt`, `.md`, `.pdf`, maksimal 2 MB di mode demo).
  - Edit dan hapus entri pengetahuan (otomatis memperbarui atau menghapus vector embedding terkait).
- **Riwayat Percakapan (`/dashboard/conversations`):**
  - Daftar sesi percakapan beserta waktu, jumlah pesan, dan status feedback.
  - Panel detail percakapan lengkap dengan sumber yang dirujuk bot pada tiap balasan.
  - Filter percakapan berdasarkan feedback (Semua / Terbantu / Kurang tepat) untuk membantu admin memperbaiki Knowledge Base.
- **Pengaturan Bot & Widget (`/dashboard/settings`):**
  - Ubah nama bot, pesan sapaan awal, daftar pertanyaan cepat, nada bicara (Ramah Santai / Profesional Formal), dan warna aksen widget.
  - Pratinjau langsung (*live preview*) widget di sisi kanan halaman agar perubahan langsung terlihat sebelum disimpan.
- **Kode Embed (`/dashboard/embed`):**
  - Menampilkan cuplikan `<script>` siap salin untuk memasang widget di website eksternal, disertai panduan pemasangan singkat.

#### 4. Perlindungan Demo Sandbox & Guardrails
- Pembatasan jumlah pesan chat per IP/sesi (misalnya 15 pesan per 10 menit).
- Pembatasan jumlah dokumen pada mode demo (misalnya maksimal 10 dokumen aktif) serta tombol/mekanisme reset ke data awal **Kopi Senja Roastery**.

---

### B. Fase Lanjutan v2 (Jika Dikomersialkan)
- Autentikasi multi-tenant (setiap klien punya akun, workspace, dan banyak bot sendiri).
- Integrasi webhook/email untuk eskalasi pertanyaan yang tidak terjawab ke admin manusia.
- Konektor channel tambahan (WhatsApp / Telegram).
- Paket berlangganan dan pencatatan penggunaan token per tenant.

---

## 5. Alur Pengguna Utama (User Flows)

### Flow 1: Pengujian oleh Recruiter (Alur Demo Utama)
1. Recruiter membuka URL live demo (`/`).
2. Recruiter membuka widget di pojok kanan bawah dan bertanya: *"Kopi apa yang tidak terlalu manis dan harganya di bawah 35 ribu?"*
3. Bot melakukan pencarian RAG, lalu menampilkan jawaban streaming lengkap dengan sumber *"Menu Minuman Kopi Senja"*.
4. Recruiter klik tombol **Buka Admin Dashboard (Mode Demo)**.
5. Di halaman Knowledge Base, recruiter menambahkan FAQ baru (misalnya *"Promo akhir pekan: diskon 20% untuk pembelian 2 gelas"*).
6. Status berubah menjadi `ready`. Recruiter kembali menguji di widget dan bertanya soal promo akhir pekan. Bot langsung menjawab sesuai FAQ baru tersebut.

### Flow 2: Ingestion Knowledge Base
1. Admin membuka `/dashboard/knowledge` dan mengunggah file atau mengetik FAQ.
2. Sistem memvalidasi format dan ukuran file, lalu menyimpan record dokumen dengan status `indexing`.
3. Server mengekstrak teks, memecah menjadi potongan kecil (*chunks*), menghasilkan vector embedding, dan menyimpannya ke database.
4. Status berubah menjadi `ready` (atau `failed` dengan pesan error yang bisa dicoba ulang).

### Flow 3: Pemasangan Widget di Website Klien
1. Admin membuka `/dashboard/embed` dan menyalin tag `<script>`.
2. Tag tersebut ditempel sebelum `</body>` pada website klien.
3. Script memuat tombol launcher dan membuka jendela chat dalam `<iframe>` terisolasi agar gaya CSS tidak bentrok dengan website klien.

---

## 6. Inventaris Halaman (Acuan untuk Design System)

| Rute | Permukaan | Perangkat Prioritas |
| :--- | :--- | :--- |
| `/` | Landing & Demo Showcase | Desktop & Mobile |
| `/widget/[botId]` | Jendela Chat Embeddable | Mobile-first (lebar 360px - 420px) |
| `/dashboard` | Ringkasan Admin | Desktop & Tablet (responsif ke Mobile) |
| `/dashboard/knowledge` | Manajemen Knowledge Base | Desktop & Tablet |
| `/dashboard/conversations` | Log & Detail Percakapan | Desktop & Tablet |
| `/dashboard/settings` | Pengaturan Bot + Live Preview | Desktop & Tablet |
| `/dashboard/embed` | Generator Kode Embed | Desktop & Tablet |

---

## 7. Kriteria Selesai (Definition of Done MVP v1)

- Seluruh alur demo utama (tanya di widget -> tambah FAQ di admin -> tanya lagi dan terjawab dari FAQ baru) berjalan tanpa error.
- Bot menolak secara sopan pertanyaan di luar konteks bisnis dan tidak mengarang informasi yang tidak ada di Knowledge Base.
- Setiap halaman dan komponen memiliki *empty state*, *loading state*, dan *error state*.
- Widget dapat disematkan pada halaman HTML polos eksternal dan berfungsi normal tanpa konflik CSS.
- Rate limiting aktif dan teruji saat batas terlampaui.
- Aplikasi ter-deploy publik dengan biaya operasional **Rp 0/bulan**.
