/* =====================================================================
   CRYPTO HUNT: The Secret Code Challenge
   cipher.js  -  CIPHER FUNCTION (Orang 4)

   Semua fungsi ada di objek global: window.Cipher

   Fungsi yang dipakai game.js (encode, untuk membuat soal):
     Cipher.caesarEncrypt(text, shift)  -> "MEET ME", 3  => "PHHW PH"
     Cipher.textToBinary(text)          -> "HACK"        => "01001000 01000001 01000011 01001011"
     Cipher.textToMorse(text)           -> "CRYPTO"      => "-.-. .-. -.-- .--. - ---"

   Fungsi kebalikannya (decode, untuk validasi / pengembangan lanjutan):
     Cipher.caesarDecrypt(text, shift)
     Cipher.binaryToText(binary)
     Cipher.morseToText(morse)
   ===================================================================== */

(function (root) {
  'use strict';

  /* -------------------------------------------------------------------
     1. CAESAR CIPHER
     Huruf digeser sejauh `shift` posisi di alfabet (A-Z).
     Karakter selain huruf (spasi, angka, tanda baca) tidak diubah.
     ------------------------------------------------------------------- */
  function shiftText(text, shift) {
    // Normalisasi shift supaya aman untuk angka negatif / lebih dari 26
    const s = ((shift % 26) + 26) % 26;

    return String(text).split('').map(function (ch) {
      const code = ch.charCodeAt(0);

      if (code >= 65 && code <= 90) {          // A-Z
        return String.fromCharCode(((code - 65 + s) % 26) + 65);
      }
      if (code >= 97 && code <= 122) {         // a-z
        return String.fromCharCode(((code - 97 + s) % 26) + 97);
      }
      return ch;                               // bukan huruf
    }).join('');
  }

  function caesarEncrypt(text, shift) {
    if (shift === undefined) shift = 3;        // default Caesar klasik
    return shiftText(text, shift);
  }

  function caesarDecrypt(text, shift) {
    if (shift === undefined) shift = 3;
    return shiftText(text, -shift);
  }

  /* -------------------------------------------------------------------
     2. BINARY CODE
     Tiap karakter -> kode ASCII -> 8 digit biner. Dipisah spasi.
     ------------------------------------------------------------------- */
  function textToBinary(text) {
    return String(text).split('').map(function (ch) {
      return ch.charCodeAt(0).toString(2).padStart(8, '0');
    }).join(' ');
  }

  function binaryToText(binary) {
    const groups = String(binary).trim().split(/\s+/);

    return groups.map(function (group) {
      return String.fromCharCode(parseInt(group, 2));
    }).join('');
  }

  /* -------------------------------------------------------------------
     3. MORSE CODE
     Huruf dipisah 1 spasi, kata dipisah " / ".
     ------------------------------------------------------------------- */
  const MORSE_TABLE = {
    A: '.-',    B: '-...',  C: '-.-.',  D: '-..',   E: '.',
    F: '..-.',  G: '--.',   H: '....',  I: '..',    J: '.---',
    K: '-.-',   L: '.-..',  M: '--',    N: '-.',    O: '---',
    P: '.--.',  Q: '--.-',  R: '.-.',   S: '...',   T: '-',
    U: '..-',   V: '...-',  W: '.--',   X: '-..-',  Y: '-.--',
    Z: '--..',
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
    '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.'
  };

  // Tabel kebalikan: kode morse -> huruf
  const MORSE_REVERSE = {};
  Object.keys(MORSE_TABLE).forEach(function (key) {
    MORSE_REVERSE[MORSE_TABLE[key]] = key;
  });

  function textToMorse(text) {
    return String(text).toUpperCase().split(' ').map(function (word) {
      return word.split('').map(function (ch) {
        return MORSE_TABLE[ch] || '';          // karakter tak dikenal dilewati
      }).filter(Boolean).join(' ');
    }).join(' / ');
  }

  function morseToText(morse) {
    return String(morse).trim().split(/\s*\/\s*/).map(function (word) {
      return word.split(/\s+/).map(function (code) {
        return MORSE_REVERSE[code] || '';
      }).join('');
    }).join(' ');
  }

  /* -------------------------------------------------------------------
     EXPORT
     ------------------------------------------------------------------- */
  root.Cipher = {
    caesarEncrypt: caesarEncrypt,
    caesarDecrypt: caesarDecrypt,
    textToBinary: textToBinary,
    binaryToText: binaryToText,
    textToMorse: textToMorse,
    morseToText: morseToText
  };
})(typeof window !== 'undefined' ? window : globalThis);
