---
title: "Membaca Angka Satu di Minesweeper"
story: minesweeper
description: "Satu angka di sudut papan bisa menunjukkan letak ranjau. Angka yang sama di sebelahnya bisa membuka jalan yang aman."
contentType: artikel
lang: id
date: 2027-01-01
status: draf
relatedGames:
  - minesweeper
sources:
  - kind: wikipedia
    url: https://en.wikipedia.org/wiki/Minesweeper_(video_game)
    title: "Minesweeper (video game) - Wikipedia"
  - kind: wikidata
    url: https://www.wikidata.org/wiki/Q126194
    title: "Minesweeper - Wikidata"
---

Bayangkan kamu membuka kotak di sudut kiri atas papan Minesweeper. Muncul angka 1. Kotak di sebelah kanan dan di bawahnya sudah terbuka. Hanya kotak serong di kanan bawah yang masih tertutup. Beranikah kamu membukanya?

Sebaiknya tandai kotak itu. Angka 1 berarti ada tepat satu ranjau di antara semua kotak yang bersentuhan dengan kotak bernomor, termasuk yang hanya bertemu di sudut. Dalam contoh ini, satu-satunya tempat yang tersisa untuk ranjau adalah kotak serong tadi.

## Saat Angka yang Sama Berarti Aman

Sekarang bayangkan kotak di sebelah kanan angka pertama juga bertuliskan 1. Ranjau yang baru kamu temukan bersentuhan dengan kedua angka itu. Artinya, semua tetangga lain dari angka kedua aman untuk dibuka.

Tujuan Minesweeper adalah membuka semua kotak yang aman. Bagi kami, salah satu kenikmatannya muncul tepat saat itu: satu petunjuk yang semula menyuruhmu berhenti ternyata memberi alasan untuk melanjutkan beberapa langkah sekaligus.
