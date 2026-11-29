export interface AndroidSourceFile {
  path: string;
  title: string;
  description: string;
  content: string;
}

export const ANDROID_SOURCE_FILES: AndroidSourceFile[] = [
  {
    path: "android/app/build.gradle.kts",
    title: "App Gradle Build & Dependencies",
    description:
      "Cấu hình Jetpack Compose, ViewBinding, Media3/AudioManager, WorkManager, FusedLocation và quyền hệ thống.",
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.aura.assistant"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.aura.assistant"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.14"
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.6")
    implementation("androidx.activity:activity-compose:1.9.2")
    implementation(platform("androidx.compose:compose-bom:2024.09.03"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    implementation("com.google.android.gms:play-services-location:21.3.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
}`,
  },
  {
    path: "android/app/src/main/AndroidManifest.xml",
    title: "AndroidManifest Permissions & Services",
    description:
      "Khai báo quyền RECORD_AUDIO, POST_NOTIFICATIONS, ACCESS_COARSE_LOCATION, FOREGROUND_SERVICE và NotificationListenerService.",
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

    <application
        android:allowBackup="true"
        android:label="Aura Assistant"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:showWhenLocked="true"
            android:turnScreenOn="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".service.AuraForegroundService"
            android:exported="false"
            android:foregroundServiceType="microphone|dataSync" />

        <service
            android:name=".service.AuraNotificationListenerService"
            android:exported="true"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>
</manifest>`,
  },
  {
    path: "android/app/src/main/java/com/aura/assistant/audio/AudioFocusVolumeController.kt",
    title: "AudioFocusVolumeController.kt (Tách âm lượng & Ducking)",
    description:
      "Quản lý AudioFocusRequest (AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK), hạ nhạc nền khi Aura nói và điều chỉnh âm lượng độc lập.",
    content: `package com.aura.assistant.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import kotlin.math.roundToInt

class AudioFocusVolumeController(private val context: Context) {
    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var focusRequest: AudioFocusRequest? = null

    fun requestSpeechDuckingFocus(onFocusChange: (Int) -> Unit = {}): Boolean {
        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ASSISTANT)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attrs)
                .setAcceptsDelayedFocusGain(true)
                .setOnAudioFocusChangeListener { focus -> onFocusChange(focus) }
                .build()
            focusRequest = req
            return audioManager.requestAudioFocus(req) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
        }

        @Suppress("DEPRECATION")
        return audioManager.requestAudioFocus(
            { focus -> onFocusChange(focus) },
            AudioManager.STREAM_MUSIC,
            AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
        ) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
    }

    fun releaseSpeechFocus() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
        } else {
            @Suppress("DEPRECATION")
            audioManager.abandonAudioFocus(null)
        }
    }

    fun setAssistantVolume(normalized: Float, separateStream: Boolean = true) {
        val clamped = normalized.coerceIn(0f, 1f)
        val stream = if (separateStream) AudioManager.STREAM_ACCESSIBILITY else AudioManager.STREAM_MUSIC
        val maxVol = audioManager.getStreamMaxVolume(stream)
        val target = (clamped * maxVol).roundToInt()
        audioManager.setStreamVolume(stream, target, 0)
    }

    fun setMediaVolume(normalized: Float) {
        val clamped = normalized.coerceIn(0f, 1f)
        val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        val target = (clamped * maxVol).roundToInt()
        audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0)
    }
}`,
  },
  {
    path: "android/app/src/main/java/com/aura/assistant/service/AuraNotificationListenerService.kt",
    title: "AuraNotificationListenerService.kt (Đọc thông báo nền & Màn hình khóa)",
    description:
      "Lắng nghe thông báo đến khi chạy nền hoặc khóa màn hình, lọc trùng và đẩy vào hàng đợi đọc tiếng Việt.",
    content: `package com.aura.assistant.service

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

data class CapturedNotification(
    val key: String,
    val packageName: String,
    val sender: String,
    val text: String,
    val postedAt: Long
)

class AuraNotificationListenerService : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        sbn ?: return
        if (sbn.isOngoing) return
        val extras = sbn.notification.extras
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
        val body = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
            ?: extras.getCharSequence(Notification.EXTRA_TEXT))?.toString()?.trim().orEmpty()

        if (title.isBlank() && body.isBlank()) return

        val item = CapturedNotification(
            key = sbn.key,
            packageName = sbn.packageName,
            sender = title.ifBlank { sbn.packageName },
            text = body,
            postedAt = System.currentTimeMillis()
        )
        NotificationQueueBus.emit(item)
    }
}

object NotificationQueueBus {
    private val _latestNotification = MutableStateFlow<CapturedNotification?>(null)
    val latestNotification: StateFlow<CapturedNotification?> = _latestNotification

    fun emit(item: CapturedNotification) {
        _latestNotification.value = item
    }
}`,
  },
  {
    path: "android/app/src/main/java/com/aura/assistant/worker/HourlyWeatherAlertWorker.kt",
    title: "HourlyWeatherAlertWorker.kt (Kiểm tra thời tiết 1 giờ tới)",
    description:
      "WorkManager chạy nền định kỳ để kiểm tra xác suất mưa/giông/nắng gắt/rét trong 1 giờ tới và phát cảnh báo giọng nói.",
    content: `package com.aura.assistant.worker

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters

class HourlyWeatherAlertWorker(
    appContext: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        // 1. Read saved lat/lon and alert mode from DataStore / SharedPreferences
        // 2. Query 1-hour ahead forecast slot
        // 3. If rain/storm/heat/cold threshold met -> trigger TTS alert via AuraForegroundService
        return Result.success()
    }
}`,
  },
];
