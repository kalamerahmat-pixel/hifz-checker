# Uploaded Quran text structural verification

## File inspected

- Uploaded filename: `quran-simple.txt`
- Declared source in the embedded copyright block: Tanzil Quran Text (Simple, Version 1.1)
- Encoding: UTF-8
- File size: 1,353,105 bytes
- SHA-256 (original uploaded bytes): `c8c2ea9e004cf3f4b7afc5ba00de859556f4ed09bd9cf5d1bc79e877406ef678`

## Structural checks performed

- Parsed records using the source's `surah|ayah|text` layout.
- Found 6,236 ayah records.
- Found all 114 surah identifiers.
- Checked each surah's ayah sequence against the canonical surah ayah-count table.
- Checked for duplicate (surah, ayah) identifiers.
- Checked for missing or out-of-order ayah numbers.
- Checked that every record contains non-empty Arabic text.
- Confirmed the embedded Tanzil copyright and terms block is present.

## Result

All structural checks listed above passed for the uploaded file. This verifies record coverage and ordering, not the correctness of every Arabic character against a separately obtained official master copy, and not recitation/tajwid. No Quran text was edited or normalized during inspection.

## Important source distinction

This file is Tanzil **Simple Version 1.1**, not Uthmani Version 1.1. Keep the original bytes unchanged. Do not label it as Uthmani, and do not use a comparison against an Uthmani edition as an exact-text test.

The SHA-256 above identifies this exact uploaded file. It does not, by itself, prove the file was downloaded directly from Tanzil's official server.
