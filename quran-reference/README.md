# Quran reference text provenance

## Selected reference

- Project: Tanzil Quran Text
- Text: Uthmani, version 1.1
- Riwayah: Hafs (as described by Tanzil's documentation)
- Reference: https://tanzil.net/
- Official documentation: https://tanzil.net/docs/
- Download page: https://tanzil.net/download/
- Intended format: Uthmani text with ayah identifiers; retain the downloaded source verbatim.

Tanzil states that its Uthmani text matches the Medina Mushaf. Its project documentation describes rule-based and manual verification, including comparison against the Medina Mushaf. This is provenance information, not a claim that this application has independently certified the file.

## Mandatory handling rules

1. Obtain the reference file directly from Tanzil's official download page.
2. Preserve the downloaded bytes and the complete copyright notice unchanged.
3. Do not normalize, strip diacritics, rewrite, reflow, or otherwise alter the reference text.
4. Store any parsed/indexed representation separately; never treat it as the canonical source file.
5. Record the exact download date, selected download options, byte size, and SHA-256 of the original downloaded file.
6. Compare the application's candidate text against the reference by surah and ayah identity. Report differences; never auto-correct Quran text.
7. A matching checksum only establishes file identity relative to a recorded checksum. It does not independently prove religious authenticity.
8. Before distributing the reference text, retain the full notice below and link to https://tanzil.net/ so users can follow updates.

## Tanzil copyright and terms notice

PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK

Tanzil Quran Text (Uthmani, Version 1.1)
Copyright (C) 2007-2026 Tanzil Project
License: Creative Commons Attribution 3.0

This copy of the Quran text is carefully produced, highly verified and continuously monitored by a group of specialists at Tanzil Project.

TERMS OF USE:
- Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED.
- This Quran text can be used in any website or application, provided that its source (Tanzil Project) is clearly indicated, and a link is made to tanzil.net to enable users to keep track of changes.
- This copyright notice shall be included in all verbatim copies of the text, and shall be reproduced appropriately in all files derived from or containing substantial portion of this text.

Please check updates at: https://tanzil.net/updates/

## Current integration status

A bundled Tanzil Simple Version 1.1 file exists at `data/quran-simple.txt` and passed structural verification (6,236 ayahs, 114 surahs; see `uploaded-simple-structural-verification.md`). That file is the Simple edition, not the Uthmani edition described above, and no full-Quran comparison against an independently obtained Uthmani master copy has been run. Do not label the application Quran-text-verified until the official Uthmani file is obtained, its original checksum recorded, all 6,236 ayahs are mapped, and the comparison report is reviewed.
