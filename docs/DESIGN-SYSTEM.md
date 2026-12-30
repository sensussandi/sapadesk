# Design System: SapaDesk

> **Status Arah Visual (R-37):** Dokumen ini menetapkan **usulan arah visual awal** untuk SapaDesk (Admin Dashboard, Landing Demo, dan Embeddable Chat Widget). Seluruh warna, tipografi, dan karakter visual di bawah dapat kamu sesuaikan sebelum implementasi dimulai.

---

## 1. Design Read & Identitas Visual

**Design Read:**
- **Admin Dashboard & Chat Widget:** Antarmuka operasional untuk pemilik UMKM dan pelanggan yang mencari jawaban cepat, bergaya *warm-editorial SaaS* yang tenang dan terbaca jelas, dengan dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.
- **Landing & Demo Showcase (`/`):** Halaman pameran portfolio interaktif untuk recruiter dan calon klien, bergaya *product-first demo*, dengan dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

### Alasan di Balik Setiap Keputusan Utama (R-31)

| Keputusan | Pilihan | Alasan Satu Baris |
| :--- | :--- | :--- |
| **Warna Utama** | Deep Forest Green (`#14532D`) + Warm Stone Canvas (`#F9F8F6`) | Memberi kesan tenang, dapat dipercaya, dan nyaman dibaca lama di dashboard tanpa jatuh ke gradien biru-ungu generik. |
| **Warna Aksen** | Warm Terracotta (`#C2410C`), maksimal 1 fokus per layar | Memberi penekanan hangat untuk titik perhatian utama (seperti tombol pemicu widget atau notifikasi status penting) tanpa membanjiri seluruh halaman. |
| **Tipografi Utama** | `Plus Jakarta Sans` | Geometri humanis yang tajam untuk karakter bahasa Indonesia, ramah di widget pelanggan, dan tetap rapi untuk tabel dashboard. |
| **Tipografi Kode** | `IBM Plex Mono` | Hanya dipakai untuk cuplikan `<script>` embed dan ID/jumlah chunks agar angka `0/O` dan `1/l` tidak tertukar, bukan untuk judul dekoratif. |
| **Elevasi & Bayangan** | Datar berbasis border untuk konten, bayangan hanya pada elemen melayang | Membuat hierarki jelas: panel halaman menempel di bidang dasar, sedangkan chat widget, modal, dan dropdown terasa terangkat di atasnya. |
| **Ikonografi** | `Phosphor Icons` (weight `regular`) | Memberi karakter goresan yang berbeda dari ikon standar generik, dan hanya dipakai untuk simbol fungsional (dokumen, kirim, salin, hapus), tanpa ikon bintang/kilat/robot. |
| **Mode Tema** | Light Mode sebagai bawaan + Dark Mode toggle penuh | Dashboard bacaan teks dan dokumen lebih nyaman di permukaan terang, sementara toggle tema memberi fleksibilitas bagi pengguna yang bekerja di ruangan redup. |
| **Aset & Logo** | Wordmark teks `SapaDesk` + tanda geometris `[LOGO]` & avatar inisial | Menghindari pembuatan logo atau foto profil fiktif sebelum ada arahan brand final. |

---

## 2. Arsitektur Token (3 Lapisan)

Sistem token dibagi menjadi tiga lapis agar perubahan tema (Light/Dark) dan kustomisasi warna widget oleh pemilik bisnis berjalan otomatis tanpa mengubah komponen satu per satu:

1. **Primitive Tokens:** Nilai mentah (hex, ukuran px, kurva transisi). Tidak dipakai langsung di komponen.
2. **Semantic Tokens:** Alias berbasis fungsi (`--bg-canvas`, `--text-primary`, `--brand-primary`). Berubah saat tema berpindah antara Light dan Dark.
3. **Component Tokens:** Token spesifik komponen (`--widget-bubble-user-bg`, `--btn-primary-bg`) yang merujuk ke Semantic Tokens.

### CSS Custom Properties (`src/styles/tokens.css`)

```css
/* =========================================================
   LAYER 1: PRIMITIVE TOKENS
   ========================================================= */
:root {
  /* Neutrals (Warm Stone) */
  --stone-50: #F9F8F6;
  --stone-100: #F2F0EC;
  --stone-200: #E4E0D8;
  --stone-300: #CFC9BE;
  --stone-500: #78716C;
  --stone-600: #57534E;
  --stone-800: #292724;
  --stone-900: #1C1B18;
  --stone-950: #141311;
  --white: #FFFFFF;

  /* Brand Core (Deep Forest Green) */
  --forest-50: #ECFDF3;
  --forest-200: #A7F3D0;
  --forest-500: #22C55E;
  --forest-700: #15803D;
  --forest-800: #14532D;
  --forest-900: #0F3F22;

  /* Single Accent (Warm Terracotta) */
  --terracotta-50: #FFF7ED;
  --terracotta-400: #FB923C;
  --terracotta-700: #C2410C;
  --terracotta-800: #9A3412;

  /* Functional Status */
  --amber-50: #FFFBEB;
  --amber-700: #B45309;
  --red-50: #FEF2F2;
  --red-700: #B91C1C;
  --red-400: #F87171;
  --blue-50: #EFF6FF;
  --blue-700: #1D4ED8;

  /* Typography */
  --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;

  /* Spacing Scale (4px base) */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;

  /* Border Radius Hierarchy */
  --radius-sm: 6px;     /* Input, button, badge */
  --radius-md: 10px;    /* Card, table container, code block */
  --radius-lg: 16px;    /* Chat widget shell, modal, chat bubble */
  --radius-full: 9999px;/* Avatar & floating launcher button saja */

  /* Shadows (Hanya untuk lapisan melayang) */
  --shadow-none: none;
  --shadow-float: 0 12px 32px -8px rgba(28, 27, 24, 0.14), 0 4px 12px -4px rgba(28, 27, 24, 0.08);
  --shadow-popover: 0 6px 16px -4px rgba(28, 27, 24, 0.12);

  /* Motion */
  --duration-fast: 150ms;
  --duration-normal: 220ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
}

/* =========================================================
   LAYER 2: SEMANTIC TOKENS (LIGHT MODE DEFAULT)
   ========================================================= */
:root {
  --bg-canvas: var(--stone-50);
  --bg-surface: var(--white);
  --bg-subtle: var(--stone-100);
  --border-default: var(--stone-200);
  --border-strong: var(--stone-300);

  --text-primary: var(--stone-900);    /* Kontras vs #F9F8F6: 16.4:1 */
  --text-secondary: var(--stone-600);  /* Kontras vs #FFFFFF: 7.3:1 */
  --text-muted: var(--stone-500);      /* Kontras vs #FFFFFF: 4.8:1 (Lulus WCAG AA) */
  --text-inverse: var(--white);

  --brand-primary: var(--forest-800);  /* Kontras teks putih: 9.5:1 */
  --brand-primary-hover: var(--forest-900);
  --brand-soft: var(--forest-50);

  --accent-primary: var(--terracotta-700); /* Kontras teks putih: 5.1:1 */
  --accent-hover: var(--terracotta-800);
  --accent-soft: var(--terracotta-50);

  --status-ready-bg: var(--forest-50);
  --status-ready-text: var(--forest-700);
  --status-indexing-bg: var(--amber-50);
  --status-indexing-text: var(--amber-700);
  --status-failed-bg: var(--red-50);
  --status-failed-text: var(--red-700);

  --focus-ring: var(--forest-800);
}

/* =========================================================
   LAYER 2: SEMANTIC TOKENS (DARK MODE)
   ========================================================= */
[data-theme="dark"] {
  --bg-canvas: var(--stone-950);
  --bg-surface: #1E1D1A;
  --bg-subtle: var(--stone-800);
  --border-default: #33302B;
  --border-strong: #4A453E;

  --text-primary: #F4F2EE;             /* Kontras vs #1E1D1A: 15.1:1 */
  --text-secondary: #C7C2BA;           /* Kontras vs #1E1D1A: 9.4:1 */
  --text-muted: #9C968D;               /* Kontras vs #1E1D1A: 5.6:1 */
  --text-inverse: var(--stone-950);

  --brand-primary: var(--forest-500);  /* Kontras teks gelap: 8.6:1 */
  --brand-primary-hover: #4ADE80;
  --brand-soft: rgba(34, 197, 94, 0.14);

  --accent-primary: var(--terracotta-400);
  --accent-hover: #FDBA74;
  --accent-soft: rgba(251, 146, 60, 0.14);

  --status-ready-bg: rgba(34, 197, 94, 0.14);
  --status-ready-text: #86EFAC;
  --status-indexing-bg: rgba(245, 158, 11, 0.14);
  --status-indexing-text: #FCD34D;
  --status-failed-bg: rgba(248, 113, 113, 0.14);
  --status-failed-text: #FCA5A5;

  --focus-ring: var(--forest-500);
}

/* =========================================================
   LAYER 3: COMPONENT TOKENS
   ========================================================= */
:root {
  /* Buttons */
  --btn-primary-bg: var(--brand-primary);
  --btn-primary-bg-hover: var(--brand-primary-hover);
  --btn-primary-text: var(--text-inverse);

  /* Widget (Dapat di-override secara dinamis oleh warna pilihan admin) */
  --widget-accent: var(--brand-primary);
  --widget-accent-text: var(--text-inverse);
  --widget-shell-bg: var(--bg-surface);
  --widget-bubble-bot-bg: var(--bg-subtle);
  --widget-bubble-bot-text: var(--text-primary);
  --widget-bubble-user-bg: var(--widget-accent);
  --widget-bubble-user-text: var(--widget-accent-text);
}
```

> **Aturan Kontras Kustomisasi Widget (R-25):** Ketika pemilik bisnis mengganti warna aksen widget di `/dashboard/settings`, aplikasi menghitung *relative luminance* warna tersebut secara otomatis untuk menentukan apakah teks di atasnya memakai `#FFFFFF` atau `#1C1B18` agar rasio kontras selalu minimal `4.5:1`.

---

## 3. Skala Tipografi

| Peran | Ukuran | Line Height | Weight | Pemakaian |
| :--- | :--- | :--- | :--- | :--- |
| `display` | `36px` (mobile `28px`) | `1.2` | `700` | Judul utama halaman Landing (`/`) |
| `h1` | `24px` | `1.3` | `600` | Judul halaman Admin Dashboard |
| `h2` | `18px` | `1.35` | `600` | Judul sub-bagian, header modal, nama bot di widget |
| `body` | `15px` | `1.6` | `400` | Isi pesan chat, deskripsi, paragraf form |
| `body-sm` | `14px` | `1.5` | `400` / `500` | Isi tabel, label input, tombol, navigasi sidebar |
| `caption` | `12px` | `1.4` | `500` | Timestamp chat, badge status dokumen, chip sumber kutipan |
| `code` | `13px` (`IBM Plex Mono`) | `1.55` | `400` | Cuplikan `<script>` embed dan metadata chunk |

- Gunakan `font-variant-numeric: tabular-nums` pada angka ringkasan dashboard, jumlah chunks, dan stempel waktu agar kolom angka sejajar rapi.
- Hindari teks kapital semua dengan *letter-spacing* lebar untuk judul bagian.

---

## 4. Aturan Layout & Responsivitas

### Breakpoints
- **Mobile:** `< 640px` (sidebar berubah menjadi drawer geser dengan tombol buka/tutup yang mudah dijangkau; widget chat mengisi `100%` lebar layar dengan tinggi `85dvh`).
- **Tablet:** `640px - 1024px` (layout 1 sampai 2 kolom; preview widget tampil di bawah form pengaturan).
- **Desktop:** `> 1024px` (sidebar tetap selebar `240px`, area konten maksimum `1120px` agar panjang baris teks tetap nyaman dibaca).

### Aturan Kebersihan Struktur
- **Maksimal 1 lapis kontainer:** Jangan menumpuk kartu ber-border di dalam kartu ber-border lain. Pisahkan bagian dengan spasi (`--space-6` hingga `--space-10`) dan garis pemisah tipis (`1px solid var(--border-default)`).
- **Target sentuh minimal `44px x 44px`** untuk seluruh tombol, tab, tombol feedback jempol, dan tombol tutup modal pada layar mobile.
- **Satu titik fokus per layar:** Di `/dashboard/knowledge`, tombol utama satu-satunya adalah **"Tambah Pengetahuan"**. Di `/dashboard/embed`, tombol utama satu-satunya adalah **"Salin Kode Embed"**.

---

## 5. Spesifikasi Komponen Inti

### A. Tombol (Button)
Semua aksi memakai elemen native `<button>` dengan `cursor: pointer` (atau `cursor: not-allowed` saat nonaktif).

| Varian | Default | Hover | Active | Focus-Visible | Disabled |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary** | `bg: var(--btn-primary-bg)`, `text: var(--btn-primary-text)` | `bg: var(--btn-primary-bg-hover)` | `transform: translateY(1px)` | `outline: 2px solid var(--focus-ring)`, `outline-offset: 2px` | `opacity: 0.45`, `cursor: not-allowed` |
| **Secondary** | `bg: var(--bg-surface)`, `border: 1px solid var(--border-strong)`, `text: var(--text-primary)` | `bg: var(--bg-subtle)` | `bg: var(--border-default)` | Sama seperti Primary | `opacity: 0.45` |
| **Danger** | `bg: var(--status-failed-bg)`, `text: var(--status-failed-text)` | `border: 1px solid var(--status-failed-text)` | `opacity: 0.9` | `outline: 2px solid var(--status-failed-text)` | `opacity: 0.45` |

### B. Chat Widget (`/widget/[botId]`)
- **Floating Launcher:** Tombol bulat `56px x 56px` di pojok kanan bawah (`bottom: 20px; right: 20px`) memakai `--widget-accent` dan `--shadow-float`, dilengkapi `aria-label="Buka asisten chat"`.
- **Jendela Chat:** Lebar `380px`, tinggi `560px` (desktop), sudut `--radius-lg`, bayangan `--shadow-float`, dapat ditutup dengan tombol `X` atau tombol keyboard `Escape`.
- **Header Widget:** Menampilkan inisial/ikon bot, nama bot, sub-teks status jujur (misalnya *"Siap membantu berdasarkan data toko"*), dan tombol **Reset Sesi** + **Tutup**.
- **Gelembung Pesan:**
  - *Pesan User:* Rata kanan, `bg: var(--widget-bubble-user-bg)`, sudut `16px 16px 4px 16px`.
  - *Pesan Bot:* Rata kiri, `bg: var(--widget-bubble-bot-bg)`, sudut `16px 16px 16px 4px`, mendukung format daftar/tebal dasar.
  - *Chip Kutipan Sumber:* Di bawah gelembung bot, tampil chip ringkas bertuliskan `Sumber: <Judul Dokumen>` dengan border halus agar pengguna tahu jawaban berasal dari data nyata.
  - *Feedback:* Dua tombol ikon kecil (Terbantu / Kurang tepat) dengan `aria-label` jelas; saat diklik langsung menyimpan state aktif ke database.
- **Tiga State Wajib Widget:**
  - *Empty state:* Pesan sapaan + maksimal 3 tombol pertanyaan cepat (*quick prompts*) yang langsung mengirim pertanyaan saat diklik.
  - *Loading state:* Indikator pengetikan halus sebelum token pertama tiba, lalu streaming teks langsung.
  - *Error state:* Banner ringkas di atas input (misalnya *"Batas pesan demo tercapai. Coba lagi dalam beberapa menit."* atau tombol *"Coba kirim ulang"*).

### C. Baris Dokumen Knowledge Base (`/dashboard/knowledge`)
- Menampilkan: Judul dokumen, tipe sumber (`FAQ`, `PDF`, `TXT`, `MD`), jumlah potongan (`chunks`), waktu diperbarui, **Status Badge fungsional**, serta aksi **Edit** dan **Hapus** (dengan dialog konfirmasi).
- **Status Badge:**
  - `ready` -> latar `--status-ready-bg`, teks `--status-ready-text`, label `"Siap dipakai"`.
  - `indexing` -> latar `--status-indexing-bg`, teks `--status-indexing-text`, label `"Memproses"`.
  - `failed` -> latar `--status-failed-bg`, teks `--status-failed-text`, label `"Gagal"` + tombol `"Coba ulang"`.
- **Tiga State Wajib Halaman:**
  - *Empty state:* Ilustrasi teks bersih + pesan *"Belum ada data pengetahuan. Tambahkan FAQ atau unggah dokumen agar bot bisa menjawab pertanyaan pelanggan."* + tombol **"Tambah Pengetahuan"**.
  - *Loading state:* Skeleton baris tabel dengan tinggi yang sama dengan baris asli agar layout tidak melompat.
  - *Error state:* Pesan gagal memuat daftar dokumen + tombol **"Muat ulang"**.

### D. Navigasi Admin Dashboard
Hanya menampilkan tautan ke halaman yang benar-benar ada (tanpa tautan mati):
1. `Ringkasan` (`/dashboard`)
2. `Knowledge Base` (`/dashboard/knowledge`)
3. `Percakapan` (`/dashboard/conversations`)
4. `Pengaturan Bot` (`/dashboard/settings`)
5. `Kode Embed` (`/dashboard/embed`)

Di bagian bawah sidebar terdapat:
- **Toggle Tema (Terang / Gelap)** yang berfungsi penuh.
- **Tautan "Lihat Demo Live"** kembali ke `/`.
- **Tombol "Reset Data Demo"** (dengan konfirmasi) khusus mode sandbox.

---

## 6. Panduan Copywriting & Aksesibilitas

### Standar Microcopy
- **CTA spesifik:** Gunakan kata kerja yang menjelaskan hasil nyata seperti *"Uji Widget Demo"*, *"Buka Admin Sandbox"*, *"Tambah FAQ"*, *"Simpan Perubahan"*, *"Salin Kode Embed"*. Hindari label umum seperti *"Get Started"*, *"Learn More"*, atau *"Explore"*.
- **Bahasa jujur tanpa buzzword:** Hindari kata seperti *"AI Powered"*, *"Revolusioner"*, *"Seamless"*, atau *"Generasi Berikutnya"*. Jelaskan langsung fungsinya: *"Jawab pertanyaan pelanggan berdasarkan dokumen tokomu."*
- **Tanpa tanda hubung panjang (em dash):** Gunakan koma, titik, titik dua, atau tanda kurung.
- **Tanpa statistik atau testimoni fiktif:** Jangan menambahkan angka klaim di halaman landing jika tidak berasal dari data nyata.

### Checklist Aksesibilitas Wajib
- Seluruh kontrol interaktif dapat dinavigasi dengan `Tab` / `Shift+Tab`, diaktifkan dengan `Enter` / `Space`, dan modal/widget tertutup dengan `Escape`.
- Tidak pernah menghapus `outline` fokus tanpa menggantinya dengan `--focus-ring` yang jelas.
- Semua tombol ikon memiliki `aria-label`, ikon di dalamnya diberi `aria-hidden="true"`, dan semua input form memiliki `<label>` terlihat.
- Transisi non-esensial berhenti otomatis ketika `prefers-reduced-motion: reduce` aktif.
