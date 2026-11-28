package com.example.notifications

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.example.data.repository.StoreRepository
import com.google.firebase.FirebaseApp

class AnnouncementSyncWorker(
    appContext: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        return try {
            if (FirebaseApp.getApps(applicationContext).isEmpty()) {
                FirebaseApp.initializeApp(applicationContext)
            }
            val repository = StoreRepository(applicationContext)
            val active = repository.fetchActiveAnnouncementsOnce()
            StoreNotificationHelper.notifyNewAnnouncements(applicationContext, active)
            Result.success()
        } catch (_: Exception) {
            Result.retry()
        }
    }
}
