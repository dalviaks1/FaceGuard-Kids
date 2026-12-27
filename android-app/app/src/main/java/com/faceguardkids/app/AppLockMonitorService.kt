package com.faceguardkids.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat

class AppLockMonitorService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private var lastPromptedPkg: String? = null
    private var lastPromptAtMs: Long = 0L

    private val pollRunnable = object : Runnable {
        override fun run() {
            if (FaceGuardPrefs.isProtectionEnabled(this@AppLockMonitorService)) {
                checkForegroundApp()
                handler.postDelayed(this, POLL_INTERVAL_MS)
            } else {
                stopSelf()
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        handler.removeCallbacks(pollRunnable)
        handler.post(pollRunnable)
        return START_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(pollRunnable)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun checkForegroundApp() {
        val locked = FaceGuardPrefs.getLockedPackages(this)
        if (locked.isEmpty()) return

        val pkg = queryTopPackage() ?: return
        if (pkg == packageName) return
        if (!locked.contains(pkg)) {
            if (lastPromptedPkg != null && System.currentTimeMillis() - lastPromptAtMs > 1500L) {
                lastPromptedPkg = null
            }
            return
        }
        if (FaceGuardPrefs.hasActiveGracePeriod(this, pkg)) return

        val now = System.currentTimeMillis()
        if (pkg == lastPromptedPkg && now - lastPromptAtMs < 2000L) return

        lastPromptedPkg = pkg
        lastPromptAtMs = now

        val gateIntent = Intent(this, FaceGateActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP
            )
            putExtra(FaceGateActivity.EXTRA_TARGET_PACKAGE, pkg)
            putExtra(FaceGateActivity.EXTRA_MODE, FaceGateActivity.MODE_VERIFY)
        }
        startActivity(gateIntent)
    }

    private fun queryTopPackage(): String? {
        return try {
            val usm = getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
            val now = System.currentTimeMillis()
            val stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, now - 10_000L, now)
            stats?.maxByOrNull { it.lastTimeUsed }?.packageName
        } catch (_: Exception) {
            null
        }
    }

    private fun createNotificationChannel() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel = NotificationChannel(
            CHANNEL_ID,
            "App Lock Protection",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Monitors locked apps locally on your device."
            setShowBadge(false)
        }
        manager.createNotificationChannel(channel)
    }

    private fun buildNotification(): Notification {
        val openIntent = Intent(this, MainActivity::class.java)
        val pending = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_shield)
            .setContentTitle(getString(R.string.app_name))
            .setContentText("Parent app lock protection is active on this device.")
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(pending)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "faceguard_monitor_channel"
        private const val NOTIFICATION_ID = 1001
        private const val POLL_INTERVAL_MS = 800L
    }
}
