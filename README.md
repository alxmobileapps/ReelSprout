# ReelSprout

Turn your app's screenshots into a 9:16 promo video (YouTube Shorts, Reels, TikTok).
Everything renders on the device — no server, no per-video cost.

## What's in v0.2

- Manual upload only: app name, tagline, icon, up to 8 screenshots or gameplay clips (trim start/length)
- Per scene: caption, layout (text top / image top / image left / image right / text over image with top-center-bottom), transition, voiceover, text overrides (font, animation, size, color)
- Background: theme (Pop, Clean, Night), solid or gradient colors, uploaded image or looping video (blur, darken, slow pan), floating shapes
- Text: 12 bundled fonts, 13 animations, size S-XL, alignment, letter and line spacing, UPPERCASE, gradient fill, shadow, glow, outline (color and thickness), highlight box (color and opacity)
- Transitions: fade, slide, zoom, wipe, whip blur, flash, spin, cut
- Music: built-in beat, own track, or none; voiceovers duck the music automatically
- Render to MP4, 1080x1920, 30 fps, on the device

`tools/capture.py` is the experimental auto-capture engine (records a web game's menus and gameplay in headless Chrome). It is not wired into the app yet.

## Folder layout

```
src/index.html        the app (edit this one)
muxer.min.js          mp4-muxer library (MIT), inlined at build time
build.py              makes www/index.html = src + library in one file
www/index.html        the built app (what Capacitor and web hosting use)
capacitor.config.json Android app id: com.alxmobileapps.reelsprout
```

After editing `src/index.html`, run `python3 build.py`.

## Try it in a browser

Open `www/index.html` in Chrome (desktop or Android), or serve it with `npx serve www`.

## Android app (GitHub Actions)

Every push to `main` runs **Actions → Android build**, which:

1. runs `python3 build.py` (src → www) and `npx cap sync android`
2. builds a test **APK** and a Play Store **AAB** (download both from the run's *Artifacts*)
3. uploads the AAB to Google Play closed testing, once the secrets below exist

Repository secrets (Settings → Secrets and variables → Actions), same as the other ALX apps:

| Secret | What |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | upload keystore, base64 |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | key alias |
| `ANDROID_KEY_PASSWORD` | key password |
| `PLAY_SERVICE_ACCOUNT_JSON` | Play Console service account JSON |

Without secrets the APK is debug-signed and nothing is uploaded. The Play listing icon is `assets/icon-512-playstore.png`.

## Known limits

- Rendering needs a Chromium-based browser/WebView (Chrome, Edge, Android). Safari/iOS falls back
  to slower real-time recording.
- Next ideas: AI-written script, voiceover, 16:9 and 1:1 formats, more templates, payments.

## Ads (AdMob rewarded, before each export)

| | App ID | Rewarded ad unit |
|---|---|---|
| Android | ca-app-pub-2452250229562082~2670298199 | ca-app-pub-2452250229562082/9287677438 |
| iOS | ca-app-pub-2452250229562082~2861482841 | ca-app-pub-2452250229562082/9259757271 |

Reward earned -> export runs. Ad closed early -> no export. No ad available -> export runs anyway.
