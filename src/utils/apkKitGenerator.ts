import JSZip from 'jszip';
import { FoodItem, ActivityItem } from '../types/app';

export interface ApkConfigOptions {
  appName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  webUrl: string;
}

export async function generateAndroidApkKitZip(
  config: ApkConfigOptions,
  foods: FoodItem[],
  activities: ActivityItem[]
): Promise<void> {
  const zip = new JSZip();

  const capacitorConfig = `import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: '${config.packageId}',
  appName: '${config.appName}',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#0F766E'
    }
  }
};

export default config;
`;

  const hostOnly = config.webUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

  const twaManifest = JSON.stringify(
    {
      packageId: config.packageId,
      host: hostOnly || 'tandisyar.app',
      name: config.appName,
      launcherName: 'تندیس‌یار',
      display: 'standalone',
      themeColor: '#0F766E',
      themeColorDark: '#0F766E',
      navigationColor: '#FFFFFF',
      navigationColorDark: '#0F172A',
      backgroundColor: '#F6F8F7',
      enableNotifications: true,
      startUrl: '/',
      iconUrl: `${config.webUrl.replace(/\/$/, '')}/pwa-512x512.png`,
      maskableIconUrl: `${config.webUrl.replace(/\/$/, '')}/pwa-maskable-512x512.png`,
      splashScreenFadeOutDuration: 300,
      appVersionName: config.versionName,
      appVersionCode: config.versionCode,
      shortcuts: [],
      fallbackType: 'customtabs',
      orientation: 'portrait',
    },
    null,
    2
  );

  const androidManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="${config.packageId}">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.VIBRATE" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="${config.appName}"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
            android:exported="true"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

  const githubWorkflow = `name: Build TandisYar Android APK

on:
  push:
    branches: [ main ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Setup Java 17 (Android Gradle)
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Install dependencies & build web bundle
        run: |
          npm ci
          npm run build

      - name: Add Capacitor Android & Sync
        run: |
          npm install @capacitor/core @capacitor/cli @capacitor/android
          npx cap add android || true
          npx cap sync android

      - name: Compile Android Debug APK
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Upload Ready-to-Install APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: TandisYar-v${config.versionName}-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
`;

  const readmeFa = `# راهنمای ساخت فایل نصبی APK اپلیکیشن ${config.appName}

شناسه بسته اندروید (Package ID): \`${config.packageId}\`
نسخه: \`${config.versionName}\` (کد نسخه: ${config.versionCode})

---

## روش ۱ (سریع‌ترین و بدون نیاز به Android Studio): ساخت خودکار APK با GitHub Actions
1. سورس پروژه وب تندیس‌یار را در یک مخزن گیت‌هاب آپلود کنید.
2. فایل‌های این بسته (\`capacitor.config.ts\` و \`.github/workflows/build-android-apk.yml\`) را در ریشه مخزن قرار دهید.
3. در تب **Actions** مخزن گیت‌هاب، ورک‌فلوی **Build TandisYar Android APK** را اجرا کنید.
4. پس از حدود ۳ دقیقه، فایل آماده نصب **\`app-debug.apk\`** در بخش Artifacts قابل دانلود و نصب روی هر گوشی اندرویدی است.

## روش ۲: تبدیل مستقیم با PWABuilder / Bubblewrap (Trusted Web Activity)
1. نشانی وب منتشرشده اپ (\`${config.webUrl}\`) را در سایت \`https://www.pwabuilder.com\` وارد کنید.
2. فایل \`twa-manifest.json\` موجود در این بسته شامل تمام تنظیمات آیکون Maskable، رنگ نوار وضعیت (\`#0F766E\`) و جهت RTL فارسی است.
3. روی **Package for Stores -> Android** کلیک کنید تا فایل \`.apk\` و \`.aab\` امضاشده (برای انتشار در کافه‌بازار، مایکت یا گوگل‌پلی) دانلود شود.

## روش ۳: کامپایل محلی در Android Studio با Capacitor
\`\`\`bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
\`\`\`
سپس در Android Studio از منوی **Build > Build Bundle(s) / APK(s) > Build APK(s)** فایل نهایی را دریافت کنید.
`;

  const buildScript = `#!/usr/bin/env bash
set -euo pipefail

echo "Building TandisYar Web Bundle..."
npm install
npm run build

echo "Configuring Capacitor Android Project..."
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android || true
npx cap sync android

echo "Compiling Android APK via Gradle..."
cd android
chmod +x gradlew
./gradlew assembleDebug

echo "Done! APK generated at: android/app/build/outputs/apk/debug/app-debug.apk"
`;

  zip.file('capacitor.config.ts', capacitorConfig);
  zip.file('twa-manifest.json', twaManifest);
  zip.file('android/app/src/main/AndroidManifest.xml', androidManifest);
  zip.file('.github/workflows/build-android-apk.yml', githubWorkflow);
  zip.file('build-apk.sh', buildScript);
  zip.file('README-APK-FA.md', readmeFa);
  zip.file('datasets/foods-iranian-usda.json', JSON.stringify(foods, null, 2));
  zip.file('datasets/activities-compendium-met.json', JSON.stringify(activities, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tandisyar-android-apk-kit-v${config.versionName}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
