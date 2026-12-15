# Releasing ShellSpace (v0.5+)

This guide covers packaging ShellSpace as an Android APK (via Capacitor or TWA) and
publishing a versioned GitHub Release (e.g. `v0.5`).

---

## Option A — Simplest Way: Publish via GitHub Web UI

1. **Build the web bundle**:
   ```bash
   npm install
   npm run build
   ```
2. **Wrap into an Android APK** (one-time setup using Capacitor):
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap init ShellSpace com.shellspace.desktop --web-dir dist
   npx cap add android
   npx cap sync android
   ```
   Then build the release APK in Android Studio (`Build → Generate Signed Bundle / APK → APK`)
   or via Gradle:
   ```bash
   cd android && ./gradlew assembleRelease
   ```
   Your APK will be at `android/app/build/outputs/apk/release/app-release.apk`.
3. **Upload to GitHub Releases**:
   - Open your GitHub repository → click **Releases** → **Draft a new release**.
   - Click **Choose a tag**, type `v0.5`, and click **Create new tag: v0.5 on publish**.
   - Set the Release title to `ShellSpace v0.5`.
   - Drag and drop your `ShellSpace-v0.5.apk` into the **Attach binaries** box.
   - Click **Publish release**.

---

## Option B — One-Line Publish with GitHub CLI (`gh`)

If you have the [GitHub CLI](https://cli.github.com/) installed and authenticated (`gh auth login`):

```bash
gh release create v0.5 ./ShellSpace-v0.5.apk \
  --title "ShellSpace v0.5" \
  --notes "ShellSpace v0.5 — Dark Navy & Material Native themes, Machines & VMs manager, verified Linux package catalog, and custom Panther branding."
```

---

## Signing Key (One-Time Setup)

Keep one consistent release keystore so future Android updates install cleanly in place.
Never commit your `.jks` file or passwords to Git.

```bash
mkdir -p ~/.shellspace
keytool -genkeypair -v -keystore ~/.shellspace/shellspace-release.jks \
  -alias shellspace -keyalg RSA -keysize 4096 -validity 10000
```
