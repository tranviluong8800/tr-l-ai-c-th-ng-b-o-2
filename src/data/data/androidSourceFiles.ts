export interface AndroidSourceFileItem {
  path: string;
  description: string;
  code: string;
}

export const ANDROID_SOURCE_FILES: AndroidSourceFileItem[] = [
  {
    path: "android/app/src/main/AndroidManifest.xml",
    description:
      "Khai báo quyền RECORD_AUDIO, POST_NOTIFICATIONS, FOREGROUND_SERVICE, ACCESS_FINE_LOCATION và NotificationListenerService.",
    code: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET" />
  <uses-permission android:name="android.permission.RECORD_AUDIO" />
  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
  <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
  <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
</manifest>`,
  },
];
