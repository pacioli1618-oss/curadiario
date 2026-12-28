# Changelog

## 0.3.1 — 2026-12-28

* The owner can delete a diary from the locked screen, when no device holds its key and the
  recovery code is lost. Confirmed by typing a word, since the name can't be decrypted there.
  Deleting needs no key: cd_delete_diary already checks only the owner role.

## 0.3.0 — 2026-11-28

* Medicines: the usual moment can be a clock time or a part of the day (breakfast, morning, lunch,
  afternoon, dinner, night, bedtime), stored as `period` inside the encrypted meta. One or the other, never
  both.

## 0.2.0 — 2026-11-28

* Medicines: edit name, dose and time in place.
* Suspend instead of delete: a suspended medicine (`suspendedAt`, stored inside the encrypted
  meta) leaves new entries but keeps its name in the history. Deleting for good is still possible
  from the suspended list, with a warning. A new diary, with no history yet, keeps plain removal.
* The owner edits the medicine list from the Medication block of an entry, without leaving it.
* Entries being edited still show suspended medicines they already recorded.

## 0.1.1 — 2026-11-20

* Fix: the magic link returns to the address where it was asked for (it went to the production
  address even when signing in elsewhere), and a link that lands on the home page also signs in.

## 0.1.0 — 2026-11-20

First pilot version.

* Sign-in by magic link or 6-digit code (Supabase Auth).
* End-to-end encryption with Web Crypto: device keys, diary key versions, key shares, recovery code
  (docs/security.md).
* Diaries with optional blocks (aggression, intensities, sleep, medication, events, strategies),
  mood −3…+3 and aggression 0…4 with qualifiers.
* Questions for the consultation; period summary with chart, numbers, print-to-PDF and CSV.
* Invites (writer / reader), device approval with fingerprints, removal with key rotation.
* Account page: devices, revoke, sign out, delete account. Light/dark theme.
