# Phase I — Android Chrome real-device validation checklist

Status: **not yet executed**. No claim of device validation is made until every
item below has been run on a physical Android device and recorded.

## Environment to record
- Device model, Android version, Chrome version
- Network: online first, then **airplane mode** for offline inference
- Approximate RAM / free storage before loading the model

## A. Model installation check
- [ ] Open the deployed site in Chrome Android (HTTPS required).
- [ ] Expand **Offline Quran Recognition** → tap **Check installation**.
- [ ] Expect status `Installation appears complete`.
- [ ] Expect `Model files: 12/12` and `Runtime assets: 8/8`.
- [ ] Problem list is empty; progress reaches 100%.

## B. Local model loading
- [ ] Tap **Load local model** → status `Local model ready`.
- [ ] Record load time (seconds) and whether the tab stays responsive.
- [ ] Tap **Load local model** twice quickly → no "load already in progress" error (shared in-flight load).
- [ ] Model + WASM are requested from the same origin only (no huggingface.co / cdn requests in DevTools Network).

## C. Microphone permission
- [ ] First run: tap **Start local recording** → Chrome asks for microphone permission.
- [ ] **Deny** once → clear message "Microphone permission was denied…", no crash.
- [ ] Grant permission via site settings → **Retry** / start again works.
- [ ] Tap **Start local recording** while already recording → button disabled, no double capture.

## D. Recording and transcription
- [ ] Record a short ayah (≤30 s) → **Stop & transcribe**.
- [ ] Transcript appears in Arabic; status `Offline transcription complete`.
- [ ] Transcript is labelled advisory only (not counted as a Hifz mistake).
- [ ] Recording auto-stops at 30 s without freezing.
- [ ] Recording UI returns to idle; microphone indicator turns off.

## E. Internet disabled during inference
- [ ] Put the device in **airplane mode** after the model is loaded.
- [ ] Record + transcribe again → still works fully offline.
- [ ] Confirm no network requests are attempted during inference.
- [ ] Reload page offline → app shell + model still load (service worker).

## F. Retry after failure
- [ ] Force a failure (e.g. deny mic, or load before assets present) → message shown.
- [ ] Tap **Retry** → the failed step runs again without a page reload.
- [ ] After a failed load, **Load local model** becomes clickable again.

## G. Low-memory device behavior
- [ ] Test on a low-RAM device (or with many apps open).
- [ ] Expect a clear low-memory message instead of a crash / silent failure.
- [ ] Confirm `navigator.deviceMemory` guard behaves as expected.

## H. Guest mode & existing Hifz judging regression
- [ ] Without signing in: choose surah/juz, press **Start reciting** → word highlighting works.
- [ ] Trigger a mistake → ayah audio plays from the start of the ayah.
- [ ] Ghalti report, weak ayahs, progress log still populate (localStorage).
- [ ] Guest can use everything without login; Sign in link only appears as an option.
- [ ] Offline ASR transcript does NOT change the production judging counters.

## Result log (fill after testing)
| Item | Pass/Fail | Notes |
|---|---|---|
| A | | |
| B | | |
| C | | |
| D | | |
| E | | |
| F | | |
| G | | |
| H | | |
