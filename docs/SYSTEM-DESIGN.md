# Rencana Rancangan Sistem & Persiapan: SapaDesk

Dokumen ini merinci arsitektur teknis, alur data RAG, skema database, kontrak API, strategi hosting 100% gratis, dan seluruh kebutuhan persiapan untuk membangun **SapaDesk** (MVP v1).

---

## 1. Arsitektur Sistem (High-Level)

Aplikasi dibangun sebagai **Fullstack Next.js (App Router)** yang berjalan dalam satu repository dan di-deploy di **Vercel**. Pilihan ini menghindari masalah *cold-start sleep* yang biasa terjadi di backend terpisah versi gratis, sekaligus menjaga API key LLM tetap aman di sisi server.

```mermaid
flowchart LR
    subgraph Client["Sisi Pengguna (Browser)"]
        Landing["Landing & Demo (/)"]
        Admin["Admin Dashboard (/dashboard)"]
        External["Website Klien + widget.js"]
        Widget["Chat Widget (/widget/botId)"]
        External -->|"iframe terisolasi"| Widget
    end

    subgraph Server["Next.js Server (Vercel Free Tier)"]
        ChatAPI["POST /api/chat (Streaming)"]
        KBAPI["/api/knowledge (Ingest & CRUD)"]
        SettingsAPI["/api/bot/settings"]
        LogsAPI["/api/conversations"]
        Limiter["Rate Limiter"]
    end

    subgraph Data["Database & AI (Free Tier)"]
        Neon[("Neon PostgreSQL + pgvector")]
        Gemini["Google Gemini API (LLM + Embedding)"]
    end

    Widget --> Limiter --> ChatAPI
    Admin --> KBAPI
    Admin --> SettingsAPI
    Admin --> LogsAPI

    ChatAPI -->|"1. Embed pertanyaan"| Gemini
    ChatAPI -->|"2. Vector similarity search"| Neon
    ChatAPI -->|"3. Stream jawaban"| Gemini
    ChatAPI -->|"4. Simpan log"| Neon

    KBAPI -->|"Chunk + Embed"| Gemini
    KBAPI -->|"Simpan dokumen & chunks"| Neon
    SettingsAPI --> Neon
    LogsAPI --> Neon
```

---

## 2. Alur Teknis RAG (Retrieval-Augmented Generation)

### A. Ingestion Pipeline (Saat Admin Menambah Data)
1. **Input:** Teks FAQ dari form, atau file `.txt`, `.md`, `.pdf` (maksimal 2 MB).
2. **Ekstraksi & Pembersihan:** Parsing teks (untuk PDF gunakan library ringan seperti `unpdf` atau `pdf-parse`), bersihkan spasi berlebih.
3. **Chunking:** Pecah teks menjadi potongan sekitar **500 karakter** dengan **overlap 80 karakter** supaya konteks kalimat di perbatasan tidak terputus.
4. **Embedding:** Kirim potongan teks ke model embedding Gemini (`text-embedding-004`, dimensi `768`).
5. **Penyimpanan:** Simpan metadata dokumen di tabel `documents` dan seluruh potongan beserta vektornya di tabel `document_chunks`. Ubah status dokumen menjadi `ready`.

### B. Query & Streaming Pipeline (Saat Pelanggan Bertanya)
1. **Validasi & Rate Limit:** Cek IP/sesi pengunjung (batas contoh: 15 pesan per 10 menit). Tolak dengan HTTP `429` dan pesan ramah jika terlampaui.
2. **Embed Pertanyaan:** Ubah pesan terakhir user menjadi vektor `768` dimensi.
3. **Vector Search:** Jalankan query *cosine similarity* di Neon PostgreSQL menggunakan Drizzle ORM (`1 - (embedding <=> query_vector)`):
   - Ambil maksimal **5 potongan teratas** (`top_k = 5`).
   - Terapkan ambang batas kemiripan minimum (`similarity_threshold = 0.65`).
4. **Penyusunan Prompt Ketat:**
   - Jika potongan ditemukan: masukkan potongan teks ke *system prompt* dengan aturan tegas agar model **hanya menjawab berdasarkan konteks yang diberikan**, mengikuti nada bicara bot, dan menyertakan referensi judul dokumen.
   - Jika tidak ada potongan yang melewati ambang batas: kembalikan pesan fallback jujur tanpa membiarkan LLM mengarang jawaban.
5. **Streaming & Logging:** Gunakan **Vercel AI SDK** (`streamText`) untuk mengalirkan jawaban ke client secara real-time, lalu simpan pesan user, jawaban bot, dan daftar sumber ke tabel `messages`.

---

## 3. Rancangan Embeddable Widget

Agar widget bisa dipasang di website klien mana pun tanpa bentrok CSS/JS:
1. Sediakan file statis ringan `public/widget.js` (< 5 KB).
2. Klien cukup menempel satu baris:
   ```html
   <script src="https://domain-kamu.vercel.app/widget.js" data-bot-id="demo-kopi-senja" async></script>
   ```
3. Script akan membuat tombol launcher mengambang di pojok kanan bawah dan sebuah `<iframe>` yang memuat `https://domain-kamu.vercel.app/widget/demo-kopi-senja`.
4. Komunikasi buka/tutup ukuran frame antara `widget.js` dan halaman `/widget/[botId]` dilakukan lewat `window.postMessage` secara aman.

---

## 4. Skema Database Inti (Neon PostgreSQL + pgvector)

Aktifkan ekstensi `vector` di Neon (`CREATE EXTENSION IF NOT EXISTS vector;`), lalu definisikan 5 tabel inti berikut menggunakan **Drizzle ORM** (`src/db/schema.ts`):

| Tabel | Kolom Utama | Fungsi |
| :--- | :--- | :--- |
| `bots` | `id (uuid/text PK)`, `name`, `welcome_message`, `tone`, `accent_color`, `quick_prompts (jsonb)`, `is_demo (bool)`, `created_at` | Menyimpan konfigurasi bot dan tampilan widget. |
| `documents` | `id (uuid PK)`, `bot_id (FK)`, `title`, `source_type (text/pdf/md)`, `raw_content`, `status (indexing/ready/failed)`, `chunk_count`, `created_at` | Metadata tiap sumber pengetahuan di Knowledge Base. |
| `document_chunks` | `id (uuid PK)`, `document_id (FK cascade)`, `bot_id (FK)`, `content (text)`, `embedding (vector(768))`, `chunk_index` | Potongan teks dan vektor untuk pencarian RAG. |
| `conversations` | `id (uuid PK)`, `bot_id (FK)`, `visitor_session_id`, `created_at`, `updated_at` | Mengelompokkan satu sesi percakapan pengunjung. |
| `messages` | `id (uuid PK)`, `conversation_id (FK cascade)`, `role (user/assistant)`, `content (text)`, `sources (jsonb)`, `feedback (up/down/null)`, `created_at` | Riwayat pesan lengkap beserta kutipan sumber dan rating feedback. |

> **Catatan Indeks:** Tambahkan indeks `hnsw` pada kolom `document_chunks.embedding` (`vector_cosine_ops`) agar pencarian vektor tetap cepat seiring bertambahnya dokumen.

---

## 5. Kontrak API Utama

| Endpoint | Method | Fungsi |
| :--- | :--- | :--- |
| `/api/chat` | `POST` | Menerima `botId`, `conversationId`, `messages`. Menjalankan rate limit, RAG search, streaming jawaban, dan menyimpan log. |
| `/api/knowledge` | `GET` | Mengambil daftar dokumen untuk bot aktif. |
| `/api/knowledge` | `POST` | Menerima teks FAQ atau file upload, menjalankan ekstraksi + chunking + embedding. |
| `/api/knowledge/[id]` | `PATCH`, `DELETE` | Memperbarui teks dokumen (re-embed) atau menghapus dokumen beserta seluruh chunks-nya. |
| `/api/bot/settings` | `GET`, `PATCH` | Membaca dan menyimpan konfigurasi nama, sapaan, nada bicara, quick prompts, dan warna aksen widget. |
| `/api/conversations` | `GET` | Mengambil daftar sesi percakapan beserta filter feedback. |
| `/api/conversations/[id]` | `GET` | Mengambil detail seluruh pesan dalam satu sesi. |
| `/api/messages/[id]/feedback` | `PATCH` | Menyimpan feedback `up` atau `down` dari pengguna widget. |
| `/api/demo/reset` | `POST` | Mengembalikan data sandbox demo ke kondisi awal **Kopi Senja Roastery**. |

---

## 6. Strategi Hosting 100% Gratis & Keamanan

| Komponen | Layanan Rekomendasi | Batas Free Tier (Estimasi) | Biaya |
| :--- | :--- | :--- | :--- |
| **Web + API Hosting** | Vercel Hobby | Bandwidth & serverless functions cukup lega untuk portfolio, HTTPS otomatis, tanpa sleep | Rp 0 |
| **Database + Vector** | Neon Free Tier | Serverless PostgreSQL + `pgvector` bawaan, *scale-to-zero* dengan auto-wake < 1 detik (tidak kena *auto-pause* permanen 7 hari, aman untuk live demo portfolio) | Rp 0 |
| **LLM & Embedding** | Google Gemini API (Free Tier) | Kuota harian/menit cukup untuk demo & evaluasi recruiter | Rp 0 |
| **Rate Limiting** | Upstash Redis Free *(atau tabel Postgres sederhana)* | 10.000 request/hari gratis di Upstash | Rp 0 |

### Langkah Keamanan Wajib
- **API Key hanya di server:** Simpan `GEMINI_API_KEY` dan `DATABASE_URL` (connection string Neon) di environment variable server (`.env.local` secara lokal dan Environment Variables di Vercel). Jangan pernah diberi awalan `NEXT_PUBLIC_`.
- **Validasi input ketat:** Gunakan **Zod** pada setiap API route untuk memvalidasi panjang pesan (maksimal misal 500 karakter per pertanyaan), tipe file upload, dan ukuran file.
- **Proteksi Prompt Injection dasar:** Pisahkan instruksi sistem dan konteks dokumen dengan delimiter yang jelas di prompt, serta batasi jumlah token output (`maxTokens`).

---

## 7. Daftar Persiapan & Apa Saja yang Diperlukan

### A. Tools Lokal di Komputer
- **Node.js** versi 20 LTS atau lebih baru.
- **Package manager:** `npm` (bawaan Node) atau `pnpm` (lebih cepat & hemat ruang).
- **Git** untuk version control dan integrasi deploy otomatis ke Vercel.

### B. Tech Stack yang Disarankan
- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS (dipadukan dengan token dari Design System yang akan kita susun berikutnya)
- **AI Layer:** Vercel AI SDK (`ai`, `@ai-sdk/google`)
- **Database ORM & Driver:** `drizzle-orm`, `@neondatabase/serverless`, dan `drizzle-kit` (untuk migrasi skema)
- **Validasi:** `zod`
- **PDF Parser:** `unpdf` (ringan dan kompatibel dengan environment serverless)

### C. Akun & API Key Gratis yang Perlu Disiapkan
1. **GitHub:** Untuk menyimpan repository proyek.
2. **Vercel:** Hubungkan ke GitHub untuk deploy otomatis setiap kali push.
3. **Neon:** Buat 1 project PostgreSQL gratis, aktifkan ekstensi `pgvector`, lalu salin `DATABASE_URL` (pooled connection string).
4. **Google AI Studio:** Buat API key gratis untuk Gemini (`GEMINI_API_KEY`).
5. *(Opsional)* **Upstash Redis:** Jika ingin rate limiter super cepat tanpa membebani database utama.

### D. Rencana Struktur Folder Proyek
```text
system-pos/ (atau rename ke sapadesk/)
├── docs/
│   ├── PRD.md
│   ├── SYSTEM-DESIGN.md
│   └── DESIGN-SYSTEM.md        # (Tahap berikutnya)
├── public/
│   └── widget.js               # Script embed ringan untuk website eksternal
├── src/
│   ├── app/
│   │   ├── page.tsx            # Landing & Interactive Demo Showcase
│   │   ├── widget/[botId]/     # Halaman chat widget (dimuat via iframe)
│   │   ├── dashboard/          # Admin Dashboard (overview, knowledge, conversations, settings, embed)
│   │   └── api/                # API Routes (chat, knowledge, bot, conversations, demo)
│   ├── components/
│   │   ├── ui/                 # Komponen dasar sesuai Design System
│   │   ├── widget/             # Komponen khusus jendela chat
│   │   └── dashboard/          # Komponen khusus admin panel
│   ├── db/
│   │   ├── index.ts            # Koneksi Neon serverless + Drizzle instance
│   │   ├── schema.ts           # Definisi 5 tabel + kolom pgvector
│   │   └── seed.ts             # Script seed data dummy Kopi Senja Roastery
│   └── lib/
│       ├── rag.ts              # Logika chunking, embedding, & vector search
│       ├── ai.ts               # Konfigurasi provider Gemini & system prompt
│       └── rate-limit.ts       # Pembatasan request publik
└── drizzle.config.ts           # Konfigurasi migrasi Drizzle ke Neon
```

---

## 8. Roadmap Eksekusi Singkat (4 Tahap)

1. **Tahap 1: Fondasi & Database**
   Setup proyek Next.js + Tailwind, push skema Drizzle (`pgvector`) & jalankan `seed.ts` ke Neon, siapkan env variable.
2. **Tahap 2: Mesin RAG & API Inti**
   Bangun pipeline ingestion (teks & PDF -> chunk -> embed) dan endpoint `/api/chat` streaming lengkap dengan kutipan sumber dan rate limit.
3. **Tahap 3: Widget & Admin Dashboard (Sesuai Design System)**
   Bangun UI `/widget/[botId]`, `public/widget.js`, halaman Landing Demo, serta seluruh modul Admin Dashboard dengan empty/loading/error states.
4. **Tahap 4: Uji Coba & Deploy Publik**
   Tes skenario recruiter end-to-end, uji embed di halaman HTML terpisah, cek responsivitas mobile, dan deploy ke Vercel.
