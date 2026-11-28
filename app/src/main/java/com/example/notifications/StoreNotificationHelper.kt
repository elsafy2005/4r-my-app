package com.example.notifications

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.example.MainActivity
import com.example.R
import com.example.data.local.StoreLocalPrefs
import com.example.data.model.AnnouncementKind
import com.example.data.model.StoreAnnouncement
import com.example.util.ArabicBidi
import java.util.concurrent.TimeUnit

object StoreNotificationHelper {
    const val CHANNEL_ID = "4r_store_announcements"
    const val EXTRA_OPEN_ANNOUNCEMENTS = "extra_open_announcements"
    private const val WORK_NAME = "4r_announcement_background_sync"

    fun hasNotificationPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ActivityCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(NotificationManager::class.java) ?: return
            val existing = manager.getNotificationChannel(CHANNEL_ID)
            if (existing == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    ArabicBidi.formatMixed("عروض ورسائل متجر 4R"),
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = ArabicBidi.formatMixed("إشعارات العروض الحصرية والمنتجات الجديدة ورسائل متجر 4R")
                    enableVibration(true)
                    setShowBadge(true)
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    fun scheduleBackgroundSync(context: Context) {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
        val request = PeriodicWorkRequestBuilder<AnnouncementSyncWorker>(15, TimeUnit.MINUTES)
            .setConstraints(constraints)
            .build()
        WorkManager.getInstance(context.applicationContext).enqueueUniquePeriodicWork(
            WORK_NAME,
            ExistingPeriodicWorkPolicy.KEEP,
            request
        )
    }

    fun notifyNewAnnouncements(
        context: Context,
        activeAnnouncements: List<StoreAnnouncement>,
        maxToShow: Int = 3
    ) {
        if (activeAnnouncements.isEmpty()) return
        val prefs = StoreLocalPrefs(context)
        val alreadyNotified = prefs.loadNotifiedAnnouncementIds()
        val fresh = activeAnnouncements.filter { it.active && it.id.isNotBlank() && it.id !in alreadyNotified }
        if (fresh.isEmpty()) return

        prefs.markAnnouncementsNotified(fresh.map { it.id })
        if (!hasNotificationPermission(context)) return

        ensureChannel(context)
        val notificationManager = NotificationManagerCompat.from(context)

        fresh.take(maxToShow).forEach { announcement ->
            val kindLabel = AnnouncementKind.fromKey(announcement.kind).labelAr
            val promoSuffix = announcement.promoCode
                ?.takeIf { it.isNotBlank() }
                ?.let { "\nكود الخصم: ${ArabicBidi.ltr(it)}" }
                .orEmpty()
            val fullBody = ArabicBidi.formatMixed("${announcement.bodyAr}$promoSuffix")
            val contentTitle = ArabicBidi.formatMixed("${announcement.titleAr} • $kindLabel")
            val shortBody = ArabicBidi.formatMixed(announcement.bodyAr)

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra(EXTRA_OPEN_ANNOUNCEMENTS, true)
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                announcement.id.hashCode(),
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(contentTitle)
                .setContentText(shortBody)
                .setStyle(NotificationCompat.BigTextStyle().bigText(fullBody))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent)
                .build()

            if (ActivityCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED || Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
            ) {
                notificationManager.notify(announcement.id.hashCode(), notification)
            }
        }
    }
}
