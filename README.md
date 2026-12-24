# My Diary 360

React + Vite web app, wrapped for Android with Capacitor (`com.mydiary360.app`).

## Planners & diaries

The card at the top of the diary list opens the designed planners, diaries and single
pages from the public `mestarious/Assets-` repo. All of it is in `src/planner/`, which has
its own README; the same folder is used in Planning 360.

PDFs and full screen use the Capacitor plugins `@capacitor/filesystem` and `@capacitor/share`, so run
`npx cap sync android` after adding the `android/` folder.

## App icon

One picture everywhere, the same one as the Play Store listing:

- `public/` – favicon, apple-touch-icon, web manifest icons (192, 512)
- `assets/icon-only.png` – 1024×1024 source for the Android launcher

The `android/` folder is not in this repo yet. When it is added (`npx cap add android`),
the launcher icon should be a plain full-square PNG, no adaptive icon:

1. Resize `assets/icon-only.png` to 48, 72, 96, 144 and 192 px and save each as both
   `ic_launcher.png` and `ic_launcher_round.png` in
   `android/app/src/main/res/mipmap-mdpi`, `-hdpi`, `-xhdpi`, `-xxhdpi`, `-xxxhdpi`.
2. Delete `android/app/src/main/res/mipmap-anydpi-v26/` (the adaptive icon XML), so Android
   uses the full-square PNGs.

The launcher only shows the new icon after the Android app is rebuilt.
