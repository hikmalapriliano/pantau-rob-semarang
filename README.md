# PantauRob • Semarang & Demak

Aplikasi web berbasis **Next.js** untuk memantau prakiraan pasang surut air laut, potensi banjir rob, dan radar aktivitas ikan di perairan pesisir **Semarang–Demak**.

Perhitungan dan penyajian data dikalibrasi mengikuti acuan **Stasiun Meteorologi Maritim Tanjung Emas (BMKG)** dengan garis tengah **Mean Sea Level (MSL) = 0.6**.

---

## Fitur Utama

* **Grafik Pasang Surut 24 Jam (Skala MSL BMKG):** Visualisasi batang per jam (`01:00` – `24:00 WIB`) dengan indikator batas **Mean Sea Level (0.6)**, penanda otomatis status **AMAN (`< 0.85`)**, **SIAGA (`0.85–0.99`)**, dan **WASPADA ROB (`≥ 1.0`)**, serta panel inspeksi interaktif per jam.
* **Model Konstanta Harmonik Tanjung Emas:** Menggunakan konstanta harmonik astronomi utama ($K_1, O_1, P_1, M_2, S_2$) yang dikalibrasi ke datum Pelabuhan Tanjung Emas untuk proyeksi otomatis hingga **30 hari ke depan** tanpa bergantung pada API berbayar.
* **Radar Aktivitas Ikan & Jam Potensial Mancing:** Menganalisis laju pergerakan arus pasang naik dan surut turun tiap jam untuk menentukan kategori **Sangat Aktif (Jam Gacor)**, **Aktif**, dan **Pasif (Air Mati / *Slack Tide*)**.
* **Navigasi Jadwal Mingguan:** Kartu ringkasan 7 hari dengan tombol geser antar-minggu (`-1 Minggu` / `+1 Minggu`) hingga 30 hari penuh.
* **Smart Import Tabel 30 Hari:** Mendukung impor data eksternal (format tanggal teks maupun CSV) dengan kalibrasi otomatis datum MSL dan penyimpanan lokal di browser (`localStorage`).
* **Mobile-First Responsive:** Tata letak penuh 24 jam yang tetap terbaca jelas di layar ponsel tanpa perlu geser horizontal.

---

## Teknologi yang Digunakan

* **Framework:** Next.js (App Router) & React
* **Bahasa:** TypeScript
* **Styling:** Tailwind CSS
* **Visualisasi Data:** Recharts
* **Ikon:** Lucide React

---

## Cara Menjalankan di Lokal

1. **Clone repository:**

```bash
git clone https://github.com/hikmalapriliano/pantau-rob-semarang.git
cd pantau-rob-semarang
```

2. **Install dependencies:**

```bash
npm install
```

3. **Jalankan server development:**

```bash
npm run dev
```

4. Buka `http://localhost:3000` di browser.

---

## Struktur Proyek

```text
src/
├── app/
│   ├── api/tides/route.ts       # Endpoint opsional parser data tabel
│   └── page.tsx                 # Halaman utama dashboard & manajemen state
├── components/
│   ├── HourlyChart.tsx          # Grafik batang 24 jam & radar aktivitas ikan
│   ├── ImportModal.tsx          # Modal import jadwal pasang surut manual
│   └── WeeklyStrip.tsx          # Navigasi jadwal mingguan 7 hari
├── lib/
│   ├── tideApi.ts               # Kalkulator konstanta harmonik Tanjung Emas
│   └── tideParser.ts            # Parser & interpolasi data tabel 30 hari
└── types/
    └── tide.ts                  # Definisi tipe data TypeScript
```

---

## Catatan Penggunaan

* Data prakiraan otomatis dalam aplikasi ini berfungsi sebagai **acuan perencanaan jangka menengah** (mingguan hingga bulanan) berdasarkan konstanta astronomi.
* Untuk kepastian kondisi lapangan menjelang hari-H (**H-1**), tetap disarankan mencocokkan dengan rilis harian resmi dari **BMKG Maritim Tanjung Emas Semarang** yang memperhitungkan faktor angin dan cuaca aktual.