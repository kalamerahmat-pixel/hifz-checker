# Quran ASR evaluation dataset protocol

## Purpose
Build a small, permissioned and human-reviewed dataset to compare candidate ASR models. Do not use this dataset protocol as a claim that any model is accurate enough to judge memorization.

## Collection rules
- Obtain explicit, informed permission before recording or using any recitation.
- Store raw audio privately; never commit recordings to this public repository.
- Use non-identifying sample IDs. Do not record reciter names, phone numbers, email addresses or other personal identifiers in manifests.
- Have a qualified reviewer verify every reference transcript against the intended Quran text and recitation.
- Keep the reviewer identity separately, access-controlled, if operationally required; the public manifest stores only a role label.
- Include different recitation speeds, microphones, quiet/moderate/noisy conditions and ayah boundaries.
- Keep a held-out test set that is not used to tune model settings.

## Manifest shape
Each entry contains a non-identifying `id`, `referenceText`, `hypothesisText`, condition metadata (`noise`, `pace`, `microphone`) and review metadata (`referenceVerified`, `reviewerRole`, `consentRecorded`). Optional audio paths must point under a private `private-dataset/` location and must not be committed here.

## Metrics
Run `evaluateAsrTranscript` on each reference/hypothesis pair. Report aggregate WER and separate substitution, deletion and insertion rates. Also manually review false alerts and missed omissions. Never treat WER alone as sufficient for Hifz Checker approval.

## Dataset status
No real recordings are included in this repository. The manifest file is a blank template. Populate it only with permissioned and human-reviewed samples in a private storage location.
