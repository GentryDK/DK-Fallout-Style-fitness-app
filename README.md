# Fitness App

A mobile fitness and daily productivity app built with Vue 3 and Capacitor. The app uses a Pip-Boy inspired visual style and combines daily status tracking, todo notes, running records, pedometer support, GPS distance tracking, focus timers, sleep timers, and bilingual UI support. It can be packaged and run as an Android app.

## Preview

### App Icon

<p align="center">
  <img src="src/assets/md/icon.jpg" alt="Fitness App icon" width="160" />
</p>

### Screenshots

<p align="center">
  <img src="src/assets/md/1.jpg" alt="App screenshot 1" width="260" />
  <img src="src/assets/md/3.jpg" alt="App screenshot 2" width="260" />
  <img src="src/assets/md/2.jpg" alt="App screenshot 3" width="260" />
</p>

## Features

### Daily Status

- Shows today's todos, step count, focus time, sleep countdown, and workout distance.
- Uses `@capgo/capacitor-pedometer` to access native Android step counting.
- Includes focus timer and sleep countdown tools for daily habit tracking.
- Uses a Pip-Boy style interface with HUD panels, dark background, and scan-line effects.

### Notes and Todos

- Manage daily todos and notes by date.
- Each todo item can have its own note. Selecting a todo displays its related note in the note panel.
- Edit mode supports adding, deleting, selecting, and completing todos.
- Supports recurring daily tasks, either every day or on selected weekdays.
- Todo and note data is managed with Pinia and persisted in `localStorage`.

### Workout Tracking

- Supports target running and free running modes.
- Outdoor running uses `@capacitor/geolocation` to access native Android GPS and calculate distance from continuous location updates.
- Treadmill mode uses `@capgo/capacitor-pedometer` to listen to native step counter data and estimate distance from step count.
- Displays live duration, distance, pace, and target progress.
- Supports pause, resume, and long-press-to-finish interactions.
- Completed workouts are saved as history records and displayed on the workout calendar.

### Settings

- Supports Chinese and English UI languages.
- Language preference is saved locally and restored on the next launch.

## Tech Stack

- Vue 3
- TypeScript
- Vite
- Pinia
- Vue Router
- Vue I18n
- Capacitor
- Native Android capabilities:
  - `@capacitor/geolocation`
  - `@capgo/capacitor-pedometer`

## Project Structure

```text
src/
├── components/          # Shared UI components, such as todo, note, calendar, and workout history panels
├── composables/         # Reusable composition functions
├── i18n/                # Chinese and English localization
├── router/              # Application routes
├── stores/              # Pinia state stores
└── views/               # Page views

android/                 # Capacitor Android project
```

## Getting Started

Install dependencies:

```bash
npm install
```

Start the web development server:

```bash
npm run dev
```

Build web assets:

```bash
npm run build
```

Sync assets and plugins to the Android project:

```bash
npx cap sync android
```

Run on an Android device:

```bash
npx cap run android
```

## Android Permissions

The Android app uses the following permissions:

- `ACCESS_FINE_LOCATION`: high-accuracy GPS distance tracking.
- `ACCESS_COARSE_LOCATION`: basic location access.
- `ACTIVITY_RECOGNITION`: step counting and treadmill mode step detection.
- `INTERNET`: basic network capability for the Capacitor WebView.

The system permission dialog appears the first time location or step counting features are used.

## Android Build

Build a debug APK:

```bash
cd android
./gradlew assembleDebug
```

Release builds require an Android keystore. Example:

```bash
npx cap build android \
  --keystorepath "android/app/fitness-release.jks" \
  --keystorepass "your-keystore-password" \
  --keystorealias "fitness-release" \
  --keystorealiaspass "your-key-password" \
  --androidreleasetype APK
```

For Google Play distribution, set `--androidreleasetype` to `AAB`.

## App Icon

The project uses `src/assets/icon.png` as the source image for the Android app icon. Android icon assets are generated with `@capacitor/assets`.

Regenerate Android icons:

```bash
npx @capacitor/assets generate --android --assetPath "src/assets" --iconBackgroundColor "#000302" --iconBackgroundColorDark "#000302"
```

## Data Storage

The app currently stores user data locally:

- Todos, notes, and recurring tasks are stored in `localStorage`.
- Workout history is stored in `localStorage`.
- Target distance and language preference are also persisted locally.

Uninstalling the app or clearing app data will remove locally stored records.

## Notes

This is a personal fitness and daily management app project focused on Vue 3 frontend development, Capacitor Android packaging, native GPS integration, native step counting, mobile UI layout, and local data persistence.
