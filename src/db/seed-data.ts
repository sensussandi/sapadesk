export type DemoDocument = {
  title: string;
  sourceType: "faq";
  content: string;
};

export const DEMO_BOT_ID = "demo-kopi-senja";

export const DEMO_BOT_CONFIG = {
  id: DEMO_BOT_ID,
  name: "Senja",
  welcomeMessage:
    "Halo! Saya Senja, asisten Kopi Senja Roastery. Silakan tanya soal menu, harga, jam buka, cara pesan, atau promo. Saya akan menjawab berdasarkan data toko dan menyebutkan sumbernya.",
  tone: "casual" as const,
  accentColor: "#C2410C",
  quickPrompts: [
    "Kopi apa yang tidak terlalu manis dan harganya di bawah 35 ribu?",
    "Jam buka dan lokasi cabang di mana saja?",
    "Bagaimana cara memesan dan apakah bisa dikirim?",
  ],
  isDemo: true,
};

export const DEMO_DOCUMENTS: DemoDocument[] = [
  {
    title: "Menu Minuman & Harga",
    sourceType: "faq",
    content:
      "Menu Minuman Kopi Senja Roastery:\n" +
      "- Kopi Tubruk Senja (tanpa gula): Rp20.000\n" +
      "- Americano (tanpa gula, pahit segar): Rp24.000\n" +
      "- Long Black (tanpa gula, lebih ringan): Rp26.000\n" +
      "- Kopi Senja Susu (es, manis sedang): Rp28.000\n" +
      "- Es Kopi Aren (manis sedang, gurih): Rp30.000\n" +
      "- Cold Brew Senja (tanpa gula, diseduh 12 jam): Rp30.000\n" +
      "- Cappuccino (manis ringan, susu steamed): Rp32.000\n" +
      "- Caffe Latte (manis ringan): Rp33.000\n" +
      "- Mocha Cokelat (manis): Rp35.000\n" +
      "- Matcha Latte (manis sedang): Rp34.000\n" +
      "- Chocolate Senja (manis sedang): Rp32.000\n" +
      "- Teh Tarik Senja (manis sedang): Rp24.000\n" +
      "Semua kopi bisa dibuat kurang manis atau tanpa gula dengan meminta gula terpisah saat memesan. Harga sudah termasuk pajak dan berlaku untuk ukuran reguler 350 ml. Tambahan susu oat atau susu almond dikenakan biaya Rp6.000.",
  },
  {
    title: "Menu Makanan & Pastry",
    sourceType: "faq",
    content:
      "Menu Makanan & Pastry Kopi Senja Roastery:\n" +
      "- Butter Croissant: Rp25.000\n" +
      "- Almond Croissant: Rp30.000\n" +
      "- Pain au Chocolat: Rp28.000\n" +
      "- Cinnamon Roll: Rp27.000\n" +
      "- Banana Bread: Rp22.000\n" +
      "- Roti Bakar Senja (cokelat atau keju): Rp20.000\n" +
      "- Chicken Mayo Toast: Rp32.000\n" +
      "- Spaghetti Aglio Olio: Rp38.000\n" +
      "- French Fries: Rp24.000\n" +
      "- Senja Breakfast Plate (telur, roti, sosis, salad): Rp45.000\n" +
      "Pastry dipanggang setiap pagi dan tersedia sampai habis. Untuk makanan berat seperti spaghetti dan breakfast plate, pemesanan tersedia mulai pukul 09.00 sampai 20.00. Kami juga menyediakan pilihan vegetarian berupa Almond Croissant, Banana Bread, dan Spaghetti Aglio Olio tanpa topping daging.",
  },
  {
    title: "Jam Buka & Lokasi Cabang",
    sourceType: "faq",
    content:
      "Jam operasional Kopi Senja Roastery:\n" +
      "- Senin sampai Kamis: 08.00 sampai 21.00 WIB\n" +
      "- Jumat dan Sabtu: 08.00 sampai 22.00 WIB\n" +
      "- Minggu: 09.00 sampai 20.00 WIB\n" +
      "Dapur makanan tutup 45 menit sebelum outlet tutup. Lokasi cabang kami ada di tiga kota:\n" +
      "1. Cabang Braga: Jl. Braga No. 12, Bandung\n" +
      "2. Cabang Kemang: Jl. Kemang Raya No. 8, Jakarta Selatan\n" +
      "3. Cabang Kaliurang: Jl. Kaliurang No. 45, Yogyakarta\n" +
      "Semua cabang menyediakan wifi gratis, colokan listrik, area indoor ber-AC, area outdoor, dan parkir motor serta mobil. Cabang Braga dan Kemang memiliki ruang meeting kecil yang bisa dipakai gratis minimal belanja Rp100.000.",
  },
  {
    title: "Cara Pemesanan & Pengiriman",
    sourceType: "faq",
    content:
      "Cara memesan di Kopi Senja Roastery:\n" +
      "1. Datang langsung ke outlet untuk dine-in atau take away. Pesanan take away biasanya siap dalam 10 sampai 15 menit.\n" +
      "2. Pesan lewat WhatsApp resmi di 0812-3456-7890 dengan format nama, menu, jumlah, dan cabang tujuan.\n" +
      "3. Pesan lewat aplikasi GoFood, GrabFood, atau ShopeeFood dengan mencari nama Kopi Senja Roastery sesuai cabang.\n" +
      "Pengiriman langsung oleh kurir toko tersedia untuk radius maksimal 5 km dari cabang dengan tarif mulai Rp10.000. Pesanan dalam jumlah banyak atau nasi kotak untuk acara bisa dipesan pre-order minimal H-1 sebanyak 10 porsi ke WhatsApp resmi. Pembayaran menerima tunai, kartu debit atau kredit, QRIS, GoPay, OVO, dan Dana.",
  },
  {
    title: "Promo & Member",
    sourceType: "faq",
    content:
      "Promo dan program member Kopi Senja Roastery:\n" +
      "- Paket Senja Berdua: 2 minuman reguler pilihan (kopi susu, matcha latte, atau teh tarik) ditambah 1 pastry seharga Rp75.000, berlaku Senin sampai Jumat pukul 14.00 sampai 17.00.\n" +
      "- Stempel digital member: kumpulkan 10 stempel pembelian minuman untuk mendapatkan 1 minuman reguler gratis.\n" +
      "- Bawa tumbler sendiri: potongan harga Rp5.000 untuk setiap minuman.\n" +
      "- Promo ulang tahun: diskon 15 persen untuk pembelian minuman dan pastry pada hari ulang tahun member dengan menunjukkan kartu identitas.\n" +
      "Pendaftaran member gratis di kasir atau lewat WhatsApp resmi dengan mengirim nama dan nomor telepon. Promo tidak dapat digabungkan dengan program diskon lain dalam satu transaksi.",
  },
  {
    title: "Kebijakan Komplain & Refund",
    sourceType: "faq",
    content:
      "Kebijakan komplain dan refund Kopi Senja Roastery:\n" +
      "Komplain atas pesanan dapat diajukan maksimal 2 x 24 jam setelah transaksi dengan menyertakan nomor struk atau nomor pesanan, foto, dan penjelasan singkat. Untuk pesanan yang salah racik atau kurang bahan, kami akan membuatkan ulang pesanan tanpa biaya tambahan. Bila pesanan tidak dapat dibuat ulang, kami memberikan refund penuh sesuai metode pembayaran awal. Refund transfer bank diproses maksimal 3 sampai 7 hari kerja setelah data rekening diterima. Untuk pesanan yang sudah dikonsumsi lebih dari setengah porsi, refund hanya berlaku sesuai kesepakatan manajer cabang. Komplain bisa disampaikan langsung di kasir cabang atau melalui WhatsApp resmi di 0812-3456-7890.",
  },
];
