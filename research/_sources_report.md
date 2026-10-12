# Cakupan sumber deskripsi (sampel acak)

- Total katalog: **1496** game
- Sampel diuji: **120** game (acak, seed 42)

## 1. Wikipedia (lewat sitelink Wikidata)

| Sumber | Punya artikel | Cakupan |
|---|---|---|
| enwiki | 119/120 | **99%** |
| idwiki | 51/120 | **42%** |

- Punya artikel **Inggris DAN Indonesia**: **50/120 (41%)**
- Hanya Inggris: 69
- Hanya Indonesia: 1
- Tidak punya artikel Wikipedia sama sekali: **0**

## 2. Uji ambil teks nyata (idwiki)

| Artikel | Panjang | Cuplikan |
|---|---|---|
| `The_Legend_of_Zelda_(permainan_video)` | 839 char | The Legend of Zelda adalah suatu permainan petualangan yang didesain oleh Shigeru Miyamoto dan dikembangkan dan dirilis oleh Nintendo. Permainan ini bertempat pada sebuah… |
| `Civilization_V` | 381 char | Sid Meier's Civilization V adalah permainan Turn-based strategy yang dibuat oleh Firaxis. Dalam permainan ini, pemain dapat memimpin sebuah peradaban dari zaman prasejara… |
| `Grand_Theft_Auto:_Vice_City` | 183 char | Grand Theft Auto: Vice City (GTA:VC) adalah permainan video keempat dari franchise Grand Theft Auto. Didesain di Britania Raya oleh Rockstar North dan diterbitkan oleh Ro… |
| `Pac-Man` | 338 char | Pac-Man adalah sebuah permainan arkade yang dikembangkan Namco dan diterbitkan Midway; dirilis di Jepang pada 22 Mei 1980. Awalnya dirilis di arkade saja, Pac-Man yang ma… |
| `League_of_Legends` | 543 char | League of Legends adalah sebuah permainan video arena pertarungan daring multipemain (MOBA) yang dikembangkan dan diterbitkan oleh Riot Games untuk Microsoft Windows dan … |

Berhasil: **5/5**

## 3. Steam Store appdetails (hanya untuk 760 game ber-steamAppId)

- Game dalam sampel yang punya steamAppId: 55/120

| appid | Ada short_description? | Panjang |
|---|---|---|
| 1671210 | ya | 257 char |
| 298110 | ya | 197 char |
| 42980 | ya | 240 char |
| 49540 | ya | 160 char |
| 1238880 | ya | 126 char |

## Catatan lisensi per sumber

| Sumber | Lisensi | Boleh dipakai? |
|---|---|---|
| Wikipedia (en/id) | CC BY-SA 4.0 | Ya, dengan atribusi + tautan sumber |
| Wikidata | CC0 | Ya, tanpa syarat |
| Steam appdetails `short_description` | Hak cipta penerbit | **Tidak bebas** — teks pemasaran penerbit |
