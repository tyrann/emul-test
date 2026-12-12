# 📱 Mobile emulator in the browser

Shows a web app inside an Android phone frame with real screen sizes (targeting the **Samsung Galaxy S26**, 360 × 780 dp), served by GitHub Pages. Nothing to install on a phone: open a link and that's it.

**➡️ Open the emulator: https://tyrann.github.io/emul-test/**

## What it does

- **Full screen on a phone**: open the link on your phone and the app fills the screen like a real app. Tap the small **🧪 Test** button to slide up the testing panel; it also shows the current task and timer while a test runs. **Hide browser bars** goes truly full screen, and *Add to Home screen* in your browser installs it as an app with its own icon.
- On a computer you get the phone frame instead. Add `?full=1` to force full screen, or `?frame=1` to force the frame.
- **Preview**: pick a device (Galaxy S26 by default, Pixel 8, Galaxy S24, Fold, tablet…), rotate between portrait and landscape, zoom, and show or hide the Android system bars.
- **User testing**: a list of tasks for the tester, a timer per task, tap counting (taps show up in blue on screen), observer notes, and a JSON export of the results.
- **Direct links**: `?device=Galaxy%20S24` opens a specific device, `?app=other-folder/` loads another app.

The demo app is **Statistics**, a small dashboard in Swiss poster style with soft colors: key figures, a tappable bar chart, a trend line, traffic sources and a settings screen. The data is fictional.

## Native version with Expo Go

The `expo-app/` folder holds the same Statistics app as a real React Native app in TypeScript (Expo SDK 58), with a local **SQLite** database (`expo-sqlite`): the Log tab saves visits on the phone and the charts read them back with SQL.

**Run it on your phone, no computer needed:**

1. Install **Expo Go** from the Play Store.
2. Open **https://tyrann.github.io/emul-test/expo.html** on your phone and tap **Open in Expo Go**.

Every push to `expo-app/` runs the **Publish Expo app** workflow: it publishes the new version to Expo with EAS Update (free plan) and refreshes that page. It needs one secret, `EXPO_TOKEN` (create it at expo.dev → Settings → Access tokens, then add it in the repo under Settings → Secrets and variables → Actions).

With a computer: `cd expo-app && npm install && npx expo start`, then scan the QR code with Expo Go.

## Going live (one time only)

1. In the repo: **Settings → Pages → Source: GitHub Actions**.
2. In the **Actions** tab, run **Deploy to GitHub Pages** again (or push any change).
3. After about a minute, the link appears in the Actions run and in Settings → Pages.

From then on, every push to `main` updates the site automatically. On a free GitHub plan, Pages only works if the repo is public.

## Structure

```
index.html            the emulator (phone frame + testing panel)
app/                  the app shown in the phone — replace it with yours
tests/scenario.json   the tasks used during user testing
.github/workflows/    automatic deployment to GitHub Pages
```

## Using your own app

Replace the contents of `app/` with your web app (plain HTML/JS, or the build output of Expo Web, Flutter Web, React, Vue…). If your app lives on another site, type its address in the "App URL" field: it will display, but tap counting only works for an app served from this same repo.

## Limits

This is an accurate rendering of Android **screen sizes**, not a real Android system: a native app (APK) won't run here, and native features (notifications, sensors, camera) depend on what the browser allows.
