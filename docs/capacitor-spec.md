# Spec: Android app via Capacitor, with over-the-air updates

Status: draft, 2026-12-04. Depends on the offline layer (IndexedDB cache + outbox) being done first.

## Goals

- Install EazyReadApp on his Android tablet as an APK, without Google Play.
- Works offline using the existing offline layer; data is never evicted by the browser.
- Narration uses Android's text-to-speech engine, including offline voices (e.g. RHVoice for Russian).
- JS/CSS changes reach the device automatically from our own server, without a VPN once the server is reachable from Russia.
- A bad update never leaves him with a broken app: automatic rollback.

## Non-goals

- iOS build.
- Store distribution (Google Play, RuStore).
- Push notifications.
- Replacing the launcher (possible later; see `tablet_home.md` "own launcher" idea).

## Architecture

- Capacitor wraps the existing Vite build (`client/build`). No rewrite; the React app stays a web app and keeps working in the browser.
- Platform code lives in `client/android/` (committed).
- Native-only behaviour is behind a small platform check: `Capacitor.isNativePlatform()`. Browser behaviour stays unchanged.

### Origin and cookies

- `capacitor.config.ts`: `server.hostname = 'app.eazyreadapp.com'`, `server.androidScheme = 'https'`. The WebView origin becomes `https://app.eazyreadapp.com`, which is same-site with `api.eazyreadapp.com`, so the session cookie (`SameSite=None; Secure`) is not treated as third-party.
- Server: add `https://app.eazyreadapp.com` to the CORS `origins` in `app.py`.
- **Never change `hostname` or `androidScheme` after the first release.** IndexedDB and localStorage are keyed by origin; changing it loses all offline data and settings on the device.
- `BrowserRouter` stays. Verify that deep paths reload correctly (Capacitor serves `index.html` for unknown paths); fall back to `HashRouter` in the native build only if it doesn't.

## Native features

### Text-to-speech (required)

Android WebView does not implement `speechSynthesis`, so narration breaks without this.

- Plugin: `@capacitor-community/text-to-speech`.
- `src/utils/narrate.ts` becomes the single narration entry point with two backends: web (`speechSynthesis`) and native (plugin). Callers don't change.
- Replace direct `speechSynthesis.pause()`/`resume()` calls in `narratePause`/`narrateResume` (both in `FileviewStore.ts` and in `ChatView.tsx`) with narrate functions.
- Android TTS has no pause. Emulate it: pause = stop and remember the current sentence (the stores already track `pID`/`sID`); resume = speak again from that sentence.
- `speakAll` queues several utterances. The plugin flushes on each `speak`, so speak them sequentially (await each) and support cancel between them.
- Voice choice: prefer installed voices for the detected language; never choose a network voice. Map `globalNarrateRate`/`globalVolume` to the plugin's `rate`/`volume` and check that 100% sounds the same as in Chrome.
- `getNarrateSupported()` (`utils/misc.ts`) returns true on native.

### Microphone and camera

- Audio messages use `getUserMedia` + `MediaRecorder` (`openRecordingModal` in `ChatView.tsx`). Declare `RECORD_AUDIO` in `AndroidManifest.xml`; Capacitor's WebChromeClient forwards the permission request.
- File inputs (`handleFileChange` in `FilesMisc.tsx`, `handleImageChange` in `ChatView.tsx` and `UserSettings.tsx`) work through Capacitor's file chooser. Add `CAMERA` only if photo capture is wanted.
- Verify that recorded `webm` audio still plays on the web side.

### Android back button

- `@capacitor/app` `backButton` listener → router back; on the home screen, do nothing (don't exit the app).

### Optional, default off

Per project convention, these are user settings that default to current behaviour:

- Keep screen awake while the app is open (`@capacitor-community/keep-awake`).
- Lock orientation.

## Over-the-air updates

### Plugin

`@capgo/capacitor-updater` in manual mode, self-hosted, with no Capgo cloud account. `autoUpdate: false`, no stats URL.

### Server side (static files, nginx)

```
https://<update host>/app-updates/latest.json
https://<update host>/app-updates/bundle-<version>.zip
https://<update host>/app-updates/eazyread-<nativeVersion>.apk
```

`latest.json`:

```json
{
  "version": "1.4.2",
  "url": "https://<update host>/app-updates/bundle-1.4.2.zip",
  "checksum": "<sha256 of zip>",
  "minNativeVersion": "1.2.0",
  "apk": {
    "version": "1.2.0",
    "url": "https://<update host>/app-updates/eazyread-1.2.0.apk"
  }
}
```

- `version`: web bundle version (from `client/package.json`).
- `minNativeVersion`: oldest APK this bundle runs on. Raise it whenever the bundle uses a new or upgraded native plugin.
- The update host is the API server for now, and moves with it to the Russian host.

### Client flow

1. On start, call `CapacitorUpdater.notifyAppReady()` once the app has actually rendered (after the first successful render of `App`). If this isn't called within `appReadyTimeout` (10 s), the plugin rolls back to the previous bundle on the next start.
2. On start and on each return to the foreground, and at most once per hour, fetch `latest.json`. Ignore errors silently, since offline is normal.
3. Skip the update if `version` is not newer than the current bundle, or if `minNativeVersion` > the installed APK version (`App.getInfo().version`).
4. `CapacitorUpdater.download({ url, version, checksum })` runs in the background, then `CapacitorUpdater.next({ id })`.
5. The new bundle applies when the app next goes to the background or restarts, never while he's using it.
6. He may keep the app in the foreground for days. Add an "Install update" button in user settings, shown only when a bundle is waiting, for a caregiver to tap. It calls `CapacitorUpdater.set({ id })`. Don't apply it automatically.
7. Before applying, the outbox must be empty or persisted. It is persisted in IndexedDB, so nothing is lost, but check this in testing.
8. If `apk.version` > the installed APK version, show a "New app version available" notice in user settings with a download link. A caregiver installs it.

### Build and release script

`client/scripts/release-bundle.sh`:

1. `npm run build`
2. Zip `build/` contents (not the folder itself) → `bundle-<version>.zip`
3. Compute sha256, write `latest.json`
4. Upload zip and then `latest.json` (in that order) to the update host.

APK release (rare): bump `versionName`/`versionCode` in `android/app/build.gradle`, build a signed release APK, upload it, update `apk` and `minNativeVersion` in `latest.json`.

### Signing key

- Create a release keystore once. Store it and its passwords outside the repo, with at least two backups. **If it's lost, the APK can't be updated in place; reinstalling wipes his offline data.**
- Never commit the keystore or passwords.

## Server changes

- CORS: add `https://app.eazyreadapp.com`.
- nginx: serve `/app-updates/` as static files. `latest.json` gets `Cache-Control: no-cache`.
- (From the offline work) client-generated IDs on `entry_add`, so retries don't create duplicates.

## Testing checklist

- Fresh install, log in, go offline (airplane mode): app opens, files readable, narration works with an offline voice.
- Edit offline, reconnect: changes sync, no duplicates.
- Audio message record and playback; image upload.
- Back button never exits from the home screen.
- OTA: publish a new bundle → downloaded while in use, applied only after background/restart, or via the settings button.
- OTA rollback: publish a bundle that throws on start → app returns to the previous bundle on the next start.
- `minNativeVersion` higher than installed → bundle not applied, APK notice shown.
- Install a new signed APK over the old one: data and login kept.
- Browser version of the app unchanged.

## Phases

1. Capacitor shell, origin/cookies, CORS, back button, permissions: about 1 day.
2. Native TTS backend in `narrate.ts`, with pause emulation: about 1 day.
3. OTA updater, release script, settings UI for update/APK notice: about 1–1.5 days.
4. Device testing on his tablet: about 0.5 day.

## Open questions

- Which tablet/Android version is the target? Capacitor's minimum Android version must be supported.
- Is RHVoice (or another offline Russian voice) installed on the tablet, and is its quality acceptable?
- Should the app later replace the launcher (HOME intent filter)? Out of scope here.
