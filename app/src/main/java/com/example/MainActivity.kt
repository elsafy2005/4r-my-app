package com.example

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.credentials.CredentialManager
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.auth.attemptAutoSignIn
import com.example.auth.authStateFlow
import com.example.data.local.StoreLocalPrefs
import com.example.data.repository.StoreRepository
import com.example.notifications.StoreNotificationHelper
import com.example.ui.StoreAppScaffold
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.theme.TechZoneTheme
import com.example.ui.viewmodel.StoreViewModel
import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestore

class MainActivity : ComponentActivity() {
    private var openAnnouncementsTick by mutableIntStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (intent?.getBooleanExtra(StoreNotificationHelper.EXTRA_OPEN_ANNOUNCEMENTS, false) == true) {
            openAnnouncementsTick++
        }
        StoreNotificationHelper.ensureChannel(this)
        StoreNotificationHelper.scheduleBackgroundSync(this)

        setContent {
            TechZoneTheme {
                ProvideSafeTextToolbar {
                    AppContent(openAnnouncementsSignal = openAnnouncementsTick)
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent.getBooleanExtra(StoreNotificationHelper.EXTRA_OPEN_ANNOUNCEMENTS, false)) {
            openAnnouncementsTick++
        }
    }
}

@Composable
fun AppContent(openAnnouncementsSignal: Int = 0) {
    val auth = Firebase.auth
    val currentUser by auth.authStateFlow()
        .collectAsStateWithLifecycle(initialValue = auth.currentUser)

    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }

    LaunchedEffect(Unit) {
        attemptAutoSignIn(
            context = context,
            credentialManager = credentialManager,
            onAuthSuccess = {},
            onUnauthenticated = {},
            scope = scope
        )
    }

    val user = currentUser
    val uidKey = user?.uid ?: "guest"
    key(uidKey) {
        val viewModel: StoreViewModel = viewModel(
            key = uidKey,
            factory = viewModelFactory {
                initializer {
                    val app = checkNotNull(this[APPLICATION_KEY]) {
                        "APPLICATION_KEY missing from CreationExtras"
                    }
                    val databaseId = app.getString(R.string.firestore_database_id)
                    val db = FirebaseFirestore.getInstance(databaseId)
                    StoreViewModel(
                        repository = StoreRepository(db),
                        localPrefs = StoreLocalPrefs(app),
                        currentUserId = user?.uid.orEmpty(),
                        currentUserEmail = user?.email
                    )
                }
            }
        )
        StoreAppScaffold(
            viewModel = viewModel,
            userDisplayName = user?.displayName,
            userEmail = user?.email,
            openAnnouncementsSignal = openAnnouncementsSignal
        )
    }
}
