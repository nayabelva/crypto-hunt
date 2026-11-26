# CRYPTO HUNT — Paket Final & Panduan Setup

Paket ini mempertahankan game CRYPTO HUNT yang sudah ada, dengan tambahan:

- Nama pemain tampil lebih jelas di navbar permainan sebagai `PLAYER: NAMA`.
- Halaman hasil menampilkan nama pemain, skor akhir, waktu, percobaan, hint, penalti waktu, dan rincian setiap level.
- Leaderboard bersama yang mengumpulkan hasil dari semua teman/perangkat melalui Supabase.
- Setiap sesi bermain disimpan sebagai satu baris skor. Pemain yang bermain beberapa kali akan memiliki beberapa entri.

## Isi folder

Jangan pisahkan file-file ini. Semuanya harus tetap berada dalam satu folder:

- `index.html`, `game.html`, `result.html`
- `home.css`, `game.css`
- `cipher.js`, `questions.js`, `questions.json`, `game-ui.js`, `game-logic.js`, `audio.js`
- `supabase-config.js`, `leaderboard.js`
- folder `assets/`

## PENTING: aktifkan leaderboard bersama sebelum deploy

Leaderboard lintas perangkat tidak bisa bekerja hanya dengan localStorage. Ikuti panduan di `SUPABASE_SETUP.md` dan jalankan SQL pada file `supabase_setup.sql`.

Setelah membuat project Supabase, isi `supabase-config.js` dengan Project URL dan anon/publishable public key. Jangan pernah menaruh `service_role` key atau password database di file website.

Jika dua nilai konfigurasi masih berupa placeholder, game tetap bisa dimainkan dan hasil pribadi tetap muncul, tetapi leaderboard bersama belum tersambung.

## Deploy ke Netlify

Setelah Supabase siap:

1. Simpan semua perubahan `supabase-config.js`.
2. Buka folder proyek yang berisi `index.html` (bukan folder induk yang hanya berisi folder proyek lain).
3. Buka Netlify, masuk ke **Add new project** → **Deploy manually**.
4. Drag folder proyek tersebut ke area deploy Netlify. Jika Netlify meminta file, ekstrak ZIP terlebih dahulu lalu unggah folder hasil ekstrak.
5. Buka URL Netlify dan uji permainan sampai selesai.
6. Uji lagi menggunakan browser/perangkat lain dan nama pemain berbeda. Kedua hasil harus muncul di leaderboard yang sama.

## Cara kerja leaderboard

- Urutan peringkat: skor tertinggi, lalu waktu tercepat, lalu jumlah percobaan paling sedikit.
- Menampilkan hingga 1.000 hasil permainan terbaru yang terurut berdasarkan peringkat.
- Setiap kali seseorang menyelesaikan game, hasilnya dikirim ke database bersama.
- Hasil lama yang dibuat sebelum Supabase diaktifkan tidak otomatis masuk ke leaderboard.

## Catatan keamanan

Ini leaderboard publik untuk game/kelas. Karena pemain tidak perlu login dan browser mengirim skor langsung, orang yang memahami developer tools berpotensi memalsukan skor atau memakai nama orang lain. Aturan database membatasi format dan rentang angka, tetapi tidak dapat membuktikan bahwa skor benar-benar diperoleh dari permainan. Untuk kompetisi resmi berhadiah, perlu autentikasi dan validasi skor melalui server.
