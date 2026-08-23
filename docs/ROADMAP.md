# RollQuest — Next Update Roadmap

Dokumen ini menjelaskan arah fitur setelah katalog dinamis dan single-player gacha stabil.

## 1. Party Gacha

Membantu dua orang atau lebih menemukan Roblox experience yang cocok dimainkan bersama.

### User flow

1. Host membuat room dan mendapat room code/link.
2. Teman atau pasangan masuk tanpa perlu membuat akun RollQuest.
3. Setiap pemain memilih genre, mood, durasi, dan beberapa game yang tidak diminati.
4. Sistem menghitung irisan preferensi dan memastikan game mendukung jumlah pemain room.
5. Host melakukan gacha bersama.
6. Semua anggota dapat memilih `Setuju`, `Skip`, atau `Veto`.
7. Hasil yang disetujui dapat dibuka bersama di Roblox.

### Recommendation logic

- Genre intersection dan genre complement.
- Dukungan jumlah pemain dan ukuran server.
- Penalti jika hanya cocok untuk satu anggota.
- Veto untuk konten atau genre yang tidak diinginkan.
- Fairness rotation agar preferensi satu orang tidak selalu mendominasi.
- Anti-repetition per room.
- Mode pasangan: memberi bobot tambahan pada social, co-op, story, puzzle, dan roleplay sesuai preferensi kedua pihak—bukan berdasarkan asumsi gender.

### Technical direction

- Room temporer dengan ID acak yang tidak mudah ditebak.
- WebSocket/SSE untuk sinkronisasi vote dan animasi roll.
- Room expiry otomatis, misalnya setelah 6 jam tidak aktif.
- Rate limiting untuk pembuatan room dan voting.
- Tidak menyimpan percakapan atau identitas Roblox tanpa persetujuan.

## 2. Playstyle Persona

Menganalisis pola game yang disukai dan menampilkan persona empat dimensi bergaya MBTI.

### Important product constraint

Preferensi game tidak cukup untuk menentukan MBTI atau kondisi psikologis seseorang secara ilmiah. Karena itu fitur ini harus diposisikan sebagai **playstyle persona untuk hiburan**, bukan tes MBTI resmi, diagnosis, atau fakta tentang kepribadian user.

UI harus selalu menampilkan disclaimer tersebut dan menggunakan istilah seperti `Game Style: ENFP-like`, bukan `MBTI kamu pasti ENFP`.

### Input signals

- Genre yang sering dipilih.
- Game yang difavoritkan, dimainkan, atau dilewati.
- Pilihan solo, co-op, competitive, social, casual, atau hardcore.
- Preferensi game linear dibanding sandbox.
- Preferensi pengalaman populer dibanding hidden gems.
- Jawaban dari mini-quiz opsional untuk meningkatkan akurasi persona.

Tidak boleh menyimpulkan atribut sensitif seperti kesehatan mental, agama, orientasi seksual, atau pandangan politik.

### Example dimensions

| Dimension | Game behavior example |
| --- | --- |
| Explorer / Socializer | Eksplorasi solo dibanding interaksi dan roleplay bersama pemain lain |
| Concrete / Imaginative | Simulator realistis dibanding fantasy, lore, dan dunia eksperimental |
| Competitive / Cooperative | Ranking dan PvP dibanding co-op dan shared progression |
| Structured / Open-ended | Story atau objective jelas dibanding sandbox dan emergent gameplay |

Dimensi ini hanya dipetakan ke label MBTI-like pada presentation layer. Skor mentah playstyle tetap menjadi sumber data utama.

### Result design

- Persona name dan label empat huruf bergaya MBTI.
- Confidence range, bukan angka kepastian palsu.
- Penjelasan game dan tindakan apa yang memengaruhi hasil.
- Rekomendasi game yang relevan dengan persona.
- Tombol koreksi `Ini bukan gue` untuk memperbaiki profil.
- Tombol reset dan hapus data.

### Privacy

- Opt-in sebelum analisis dilakukan.
- Local-first untuk MVP; data preferensi tetap di perangkat.
- Jika profil disimpan di server, user harus bisa melihat, mengunduh, dan menghapusnya.
- Hindari fingerprinting atau penggabungan data Roblox tanpa scope resmi dan persetujuan eksplisit.

## Suggested delivery order

1. Party room dan preference intersection.
2. Voting, veto, dan synchronized reveal.
3. Playstyle scoring tanpa label MBTI.
4. Mini-quiz dan explanation layer.
5. MBTI-like persona presentation dengan disclaimer.
6. Evaluasi kualitas rekomendasi dan kontrol privasi sebelum rilis umum.
