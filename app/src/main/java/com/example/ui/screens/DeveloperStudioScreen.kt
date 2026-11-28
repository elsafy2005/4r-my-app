package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AdminPanelSettings
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.SupportAgent
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.data.model.DeveloperAuthRecord
import com.example.data.model.GameTopUpTitle
import com.example.data.model.LiveStoreSettings
import com.example.data.model.OrderStatus
import com.example.data.model.PaymentMethod
import com.example.data.model.ProductItem
import com.example.data.model.RemoteCatalogItem
import com.example.data.model.ReplacementStatus
import com.example.data.model.StoreAnnouncement
import com.example.data.model.StoreOrder
import com.example.data.model.StorePromoCode
import com.example.data.model.SupportTicket
import com.example.data.model.TicketStatus
import com.example.data.model.WarrantyReplacementRequest
import com.example.ui.components.OfflineReconnectingBanner
import com.example.ui.components.OrderStatusChip
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.StoreShimmerSkeletonList
import com.example.ui.components.formatEgp
import com.example.ui.theme.AmberWarning
import com.example.ui.theme.CoralError
import com.example.ui.theme.EmeraldSuccess
import com.example.ui.viewmodel.UiState
import com.example.util.ArabicBidi

@Composable
fun DeveloperStudioScreen(
    isAdminUser: Boolean,
    isOnline: Boolean,
    onRetryOnline: () -> Boolean,
    developerAuthState: UiState<DeveloperAuthRecord?>,
    developerUnlocked: Boolean,
    adminOrdersState: UiState<List<StoreOrder>>,
    adminTicketsState: UiState<List<SupportTicket>>,
    adminWarrantyRequestsState: UiState<List<WarrantyReplacementRequest>>,
    accessories: List<ProductItem>,
    games: List<GameTopUpTitle>,
    remoteCatalogItems: List<RemoteCatalogItem>,
    livePromos: List<StorePromoCode>,
    allAnnouncements: List<StoreAnnouncement>,
    storefrontUiSlots: Map<String, RemoteCatalogItem>,
    storeSettings: LiveStoreSettings,
    onSetupCredentials: (username: String, password: String, onError: (String) -> Unit, onSuccess: () -> Unit) -> Unit,
    onUnlock: (username: String, password: String, onError: (String) -> Unit) -> Unit,
    onLock: () -> Unit,
    onClose: () -> Unit,
    onOpenTicketChat: (SupportTicket) -> Unit,
    onAdminConfirmPayment: (StoreOrder) -> Unit,
    onAdminCompleteOrder: (StoreOrder) -> Unit,
    onAdminCancelOrder: (StoreOrder) -> Unit,
    onAdminDeleteOrder: (StoreOrder) -> Unit,
    onAdminDeleteAllOrders: (List<StoreOrder>) -> Unit,
    onAdminUpdateWarrantyStatus: (WarrantyReplacementRequest, ReplacementStatus, String?) -> Unit,
    onSaveCatalogItem: (String, RemoteCatalogItem, () -> Unit) -> Unit,
    onDeleteCatalogItem: (String) -> Unit,
    onSavePromo: (String, StorePromoCode, () -> Unit) -> Unit,
    onDeletePromo: (String) -> Unit,
    onPublishAnnouncement: (String, StoreAnnouncement, Boolean, () -> Unit) -> Unit,
    onDeleteAnnouncement: (String) -> Unit,
    onSaveSettings: (LiveStoreSettings, () -> Unit) -> Unit
) {
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    BackHandler {
        runCatching { textToolbar.hide() }
        focusManager.clearFocus(force = true)
        onClose()
    }

    var selectedTab by remember { mutableIntStateOf(0) }
    var editingDraft by remember { mutableStateOf<CatalogEditDraft?>(null) }
    var editingGameDraft by remember { mutableStateOf<GameEditDraft?>(null) }
    var showChangeAuthDialog by remember { mutableStateOf(false) }

    Surface(
        color = MaterialTheme.colorScheme.background,
        modifier = Modifier
            .fillMaxSize()
            .safeDrawingPadding()
    ) {
        ProvideSafeTextToolbar {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header Top Bar
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 8.dp, vertical = 10.dp)
                    ) {
                        IconButton(
                            onClick = {
                                runCatching { textToolbar.hide() }
                                focusManager.clearFocus(force = true)
                                onClose()
                            },
                            modifier = Modifier.testTag("dev_studio_back_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "العودة للمتجر")
                        }
                        Icon(
                            imageVector = Icons.Filled.AdminPanelSettings,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(22.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = ArabicBidi.formatMixed("برنامج المطور 4R"),
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = if (developerUnlocked) "إدارة التذاكر والطلبات والكتالوج والشحن" else "بوابة مطور المتجر المحمية",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        if (developerUnlocked) {
                            IconButton(
                                onClick = {
                                    runCatching { textToolbar.hide() }
                                    focusManager.clearFocus(force = true)
                                    onLock()
                                },
                                modifier = Modifier.testTag("dev_studio_lock_button")
                            ) {
                                Icon(Icons.Filled.Lock, contentDescription = "قفل برنامج المطور", tint = CoralError)
                            }
                        }
                    }
                }

                OfflineReconnectingBanner(
                    isOnline = isOnline,
                    onRetryCheck = { onRetryOnline() }
                )

                if (!isAdminUser) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(24.dp)
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Icon(Icons.Filled.Lock, contentDescription = null, tint = CoralError, modifier = Modifier.size(48.dp))
                            Text(
                                text = "صلاحيات المطور مطلوبة",
                                style = MaterialTheme.typography.titleLarge
                            )
                            Text(
                                text = "هذا التطبيق المخصص للمطور مرتبط بحساب الإدارة الرسمي فقط لحماية بيانات الطلبات والتذاكر.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center
                            )
                            Button(onClick = onClose) { Text("العودة للمتجر") }
                        }
                    }
                } else if (!developerUnlocked) {
                    when (developerAuthState) {
                        UiState.Loading -> {
                            StoreShimmerSkeletonList(
                                cardCount = 2,
                                isOffline = !isOnline,
                                onRetry = { onRetryOnline() }
                            )
                        }
                        is UiState.Error -> {
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier.fillMaxSize().padding(24.dp)
                            ) {
                                Text(developerAuthState.message, color = CoralError, textAlign = TextAlign.Center)
                            }
                        }
                        is UiState.Success -> {
                            DeveloperLoginGate(
                                existingAuth = developerAuthState.data,
                                onSetupCredentials = { u, p, onErr ->
                                    onSetupCredentials(u, p, onErr) {}
                                },
                                onUnlock = onUnlock
                            )
                        }
                    }
                } else {
                    val tickets = (adminTicketsState as? UiState.Success)?.data.orEmpty()
                    val unreadTickets = tickets.count { it.unreadForAdmin }
                    val orders = (adminOrdersState as? UiState.Success)?.data.orEmpty()
                    val awaitingOrders = orders.count {
                        OrderStatus.fromKey(it.status) == OrderStatus.AWAITING_PAYMENT_REVIEW ||
                            OrderStatus.fromKey(it.status) == OrderStatus.PENDING
                    }

                    val warrantyRequests = (adminWarrantyRequestsState as? UiState.Success)?.data.orEmpty()
                    val pendingWarranties = warrantyRequests.count {
                        ReplacementStatus.fromKey(it.status) == ReplacementStatus.PENDING
                    }

                    val tabs = listOf(
                        if (unreadTickets > 0) "التذاكر ($unreadTickets)" else "التذاكر",
                        if (awaitingOrders > 0) "الطلبات ($awaitingOrders)" else "الطلبات",
                        if (pendingWarranties > 0) "الضمان ($pendingWarranties)" else "طلبات الضمان",
                        "المنتجات",
                        "العروض والرسائل",
                        "صور الواجهة",
                        "الشحن والأصناف"
                    )

                    ScrollableTabRow(
                        selectedTabIndex = selectedTab,
                        edgePadding = 12.dp,
                        containerColor = MaterialTheme.colorScheme.surface
                    ) {
                        tabs.forEachIndexed { index, title ->
                            Tab(
                                selected = selectedTab == index,
                                onClick = {
                                    runCatching { textToolbar.hide() }
                                    focusManager.clearFocus(force = true)
                                    selectedTab = index
                                },
                                text = { Text(title, fontWeight = if (selectedTab == index) FontWeight.Bold else FontWeight.Normal) },
                                modifier = Modifier.testTag("dev_tab_$index")
                            )
                        }
                    }

                    when (selectedTab) {
                        0 -> DeveloperTicketsTab(
                            ticketsState = adminTicketsState,
                            isOnline = isOnline,
                            onRetryOnline = onRetryOnline,
                            onOpenTicketChat = onOpenTicketChat
                        )
                        1 -> DeveloperOrdersTab(
                            ordersState = adminOrdersState,
                            isOnline = isOnline,
                            onRetryOnline = onRetryOnline,
                            onConfirmPayment = onAdminConfirmPayment,
                            onCompleteOrder = onAdminCompleteOrder,
                            onCancelOrder = onAdminCancelOrder,
                            onDeleteOrder = onAdminDeleteOrder,
                            onDeleteAllOrders = onAdminDeleteAllOrders
                        )
                        2 -> DeveloperWarrantyTab(
                            warrantyRequestsState = adminWarrantyRequestsState,
                            isOnline = isOnline,
                            onRetryOnline = onRetryOnline,
                            onUpdateStatus = onAdminUpdateWarrantyStatus
                        )
                        3 -> DeveloperCatalogTab(
                            accessories = accessories,
                            games = games,
                            remoteCatalogItems = remoteCatalogItems,
                            storeSettings = storeSettings,
                            onOpenEditor = { editingDraft = it },
                            onOpenGameEditor = { editingGameDraft = it },
                            onDeleteCustomItem = onDeleteCatalogItem
                        )
                        4 -> DeveloperMarketingTab(
                            adminOrdersState = adminOrdersState,
                            remoteCatalogItems = remoteCatalogItems,
                            livePromos = livePromos,
                            allAnnouncements = allAnnouncements,
                            games = games,
                            onSaveFlashOffer = onSaveCatalogItem,
                            onDeleteFlashOffer = onDeleteCatalogItem,
                            onSavePromo = onSavePromo,
                            onDeletePromo = onDeletePromo,
                            onPublishAnnouncement = onPublishAnnouncement,
                            onDeleteAnnouncement = onDeleteAnnouncement
                        )
                        5 -> DeveloperUiImagesTab(
                            uiSlots = storefrontUiSlots,
                            onSaveSlot = { slotId, item -> onSaveCatalogItem(slotId, item) {} },
                            onResetSlot = { slotId -> onDeleteCatalogItem(slotId) }
                        )
                        6 -> DeveloperSettingsTab(
                            storeSettings = storeSettings,
                            currentUsername = (developerAuthState as? UiState.Success)?.data?.username.orEmpty(),
                            onSaveSettings = { newSettings ->
                                onSaveSettings(newSettings) {}
                            },
                            onOpenChangeAuth = { showChangeAuthDialog = true },
                            onLock = onLock
                        )
                    }
                }
            }
        }
    }

    editingDraft?.let { draft ->
        CatalogItemEditorDialog(
            draft = draft,
            games = games,
            storeSettings = storeSettings,
            onDismiss = { editingDraft = null },
            onSave = { itemId, item ->
                onSaveCatalogItem(itemId, item) { editingDraft = null }
            }
        )
    }

    editingGameDraft?.let { gameDraft ->
        GameTitleEditorDialog(
            draft = gameDraft,
            onDismiss = { editingGameDraft = null },
            onSave = { gameId, item ->
                onSaveCatalogItem(gameId, item) { editingGameDraft = null }
            }
        )
    }

    if (showChangeAuthDialog) {
        val currentUsername = (developerAuthState as? UiState.Success)?.data?.username.orEmpty()
        ChangeDeveloperAuthDialog(
            currentUsername = currentUsername,
            onDismiss = { showChangeAuthDialog = false },
            onConfirm = { u, p, onErr ->
                onSetupCredentials(u, p, onErr) { showChangeAuthDialog = false }
            }
        )
    }
}

@Composable
private fun DeveloperLoginGate(
    existingAuth: DeveloperAuthRecord?,
    onSetupCredentials: (username: String, password: String, onError: (String) -> Unit) -> Unit,
    onUnlock: (username: String, password: String, onError: (String) -> Unit) -> Unit
) {
    val isFirstSetup = existingAuth == null || existingAuth.username.isBlank()
    var username by remember(isFirstSetup) { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    LazyColumn(
        contentPadding = PaddingValues(24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(22.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.padding(20.dp)
                ) {
                    Icon(
                        imageVector = Icons.Filled.Lock,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(36.dp)
                    )
                    Text(
                        text = if (isFirstSetup) "تعيين يوزر وباسورد برنامج المطور" else "تسجيل دخول برنامج المطور",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = if (isFirstSetup) {
                            "أول مرة تفتح برنامج المطور — أنشئ اسم مستخدم وكلمة مرور لحماية لوحة التحكم والرد على التذاكر."
                        } else {
                            "أدخل اسم المستخدم وكلمة المرور للوصول إلى التذاكر وتحديث الطلبات والكتالوج."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    OutlinedTextField(
                        value = username,
                        onValueChange = {
                            username = it
                            errorMsg = null
                        },
                        label = { Text("اسم المستخدم (Username)") },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("dev_username_input")
                    )

                    OutlinedTextField(
                        value = password,
                        onValueChange = {
                            password = it
                            errorMsg = null
                        },
                        label = { Text("كلمة المرور (Password)") },
                        singleLine = true,
                        visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                        trailingIcon = {
                            IconButton(onClick = { showPassword = !showPassword }) {
                                Icon(
                                    imageVector = if (showPassword) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                                    contentDescription = "إظهار أو إخفاء كلمة المرور"
                                )
                            }
                        },
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("dev_password_input")
                    )

                    if (isFirstSetup) {
                        OutlinedTextField(
                            value = confirmPassword,
                            onValueChange = {
                                confirmPassword = it
                                errorMsg = null
                            },
                            label = { Text("تأكيد كلمة المرور") },
                            singleLine = true,
                            visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("dev_confirm_password_input")
                        )
                    }

                    if (!errorMsg.isNullOrBlank()) {
                        Text(errorMsg.orEmpty(), color = CoralError, style = MaterialTheme.typography.bodySmall)
                    }

                    Button(
                        onClick = {
                            runCatching { textToolbar.hide() }
                            focusManager.clearFocus(force = true)
                            if (isFirstSetup) {
                                if (password != confirmPassword) {
                                    errorMsg = "كلمتا المرور غير متطابقتين"
                                } else {
                                    onSetupCredentials(username, password) { errorMsg = it }
                                }
                            } else {
                                onUnlock(username, password) { errorMsg = it }
                            }
                        },
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp)
                            .testTag("dev_unlock_button")
                    ) {
                        Text(if (isFirstSetup) "حفظ وفتح برنامج المطور" else "دخول برنامج المطور")
                    }
                }
            }
        }
    }
}

@Composable
private fun DeveloperTicketsTab(
    ticketsState: UiState<List<SupportTicket>>,
    isOnline: Boolean,
    onRetryOnline: () -> Boolean,
    onOpenTicketChat: (SupportTicket) -> Unit
) {
    var filter by remember { mutableStateOf("open") }

    when (ticketsState) {
        UiState.Loading -> StoreShimmerSkeletonList(
            cardCount = 3,
            isOffline = !isOnline,
            onRetry = { onRetryOnline() }
        )
        is UiState.Error -> Box(modifier = Modifier.fillMaxSize().padding(20.dp), contentAlignment = Alignment.Center) {
            Text(ticketsState.message, color = CoralError)
        }
        is UiState.Success -> {
            val allTickets = ticketsState.data
            val filtered = when (filter) {
                "open" -> allTickets.filter { TicketStatus.fromKey(it.status) != TicketStatus.CLOSED }
                else -> allTickets
            }
            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = filter == "open",
                            onClick = { filter = "open" },
                            label = { Text("نشطة (${allTickets.count { TicketStatus.fromKey(it.status) != TicketStatus.CLOSED }})") }
                        )
                        FilterChip(
                            selected = filter == "all",
                            onClick = { filter = "all" },
                            label = { Text("الكل (${allTickets.size})") }
                        )
                    }
                }

                if (filtered.isEmpty()) {
                    item {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainer,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = "لا توجد تذاكر حالياً.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(20.dp)
                            )
                        }
                    }
                } else {
                    items(filtered, key = { "${it.userId}_${it.id}" }) { ticket ->
                        val status = TicketStatus.fromKey(ticket.status)
                        val badgeColor = when (status) {
                            TicketStatus.OPEN -> AmberWarning
                            TicketStatus.ANSWERED -> EmeraldSuccess
                            TicketStatus.CLOSED -> CoralError
                        }
                        Card(
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                            border = if (ticket.unreadForAdmin) BorderStroke(1.5.dp, MaterialTheme.colorScheme.primary) else null,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .clickable { onOpenTicketChat(ticket) }
                                .testTag("dev_ticket_card_${ticket.id}")
                        ) {
                            Column(
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.padding(14.dp)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            imageVector = Icons.Filled.SupportAgent,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text(
                                            text = "طلب ${ticket.orderNumber} • ${formatEgp(ticket.orderTotal)}",
                                            style = MaterialTheme.typography.titleSmall,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                    Surface(color = badgeColor.copy(alpha = 0.14f), shape = RoundedCornerShape(8.dp)) {
                                        Text(
                                            text = if (ticket.unreadForAdmin) "جديدة • ${status.labelAr}" else status.labelAr,
                                            color = badgeColor,
                                            style = MaterialTheme.typography.labelSmall,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                        )
                                    }
                                }
                                Text(ticket.subject, style = MaterialTheme.typography.titleSmall)
                                if (!ticket.customerEmail.isNullOrBlank()) {
                                    Text(
                                        text = "${ticket.customerName ?: "عميل"} (${ticket.customerEmail})",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                                if (ticket.lastMessage.isNotBlank()) {
                                    Text(
                                        text = ticket.lastMessage,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 2
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DeveloperOrdersTab(
    ordersState: UiState<List<StoreOrder>>,
    isOnline: Boolean,
    onRetryOnline: () -> Boolean,
    onConfirmPayment: (StoreOrder) -> Unit,
    onCompleteOrder: (StoreOrder) -> Unit,
    onCancelOrder: (StoreOrder) -> Unit,
    onDeleteOrder: (StoreOrder) -> Unit,
    onDeleteAllOrders: (List<StoreOrder>) -> Unit
) {
    var filter by remember { mutableStateOf("awaiting") }
    var showConfirmDeleteAll by remember { mutableStateOf(false) }

    when (ordersState) {
        UiState.Loading -> StoreShimmerSkeletonList(
            cardCount = 3,
            isOffline = !isOnline,
            onRetry = { onRetryOnline() }
        )
        is UiState.Error -> Box(modifier = Modifier.fillMaxSize().padding(20.dp), contentAlignment = Alignment.Center) {
            Text(ordersState.message, color = CoralError)
        }
        is UiState.Success -> {
            val orders = ordersState.data
            val filtered = when (filter) {
                "awaiting" -> orders.filter {
                    val st = OrderStatus.fromKey(it.status)
                    st == OrderStatus.AWAITING_PAYMENT_REVIEW || st == OrderStatus.PENDING
                }
                "processing" -> orders.filter { OrderStatus.fromKey(it.status) == OrderStatus.PROCESSING }
                else -> orders
            }

            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = filter == "awaiting",
                            onClick = { filter = "awaiting" },
                            label = {
                                val count = orders.count {
                                    val st = OrderStatus.fromKey(it.status)
                                    st == OrderStatus.AWAITING_PAYMENT_REVIEW || st == OrderStatus.PENDING
                                }
                                Text("بانتظار الدفع ($count)")
                            }
                        )
                        FilterChip(
                            selected = filter == "processing",
                            onClick = { filter = "processing" },
                            label = { Text("جاري التنفيذ") }
                        )
                        FilterChip(
                            selected = filter == "all",
                            onClick = { filter = "all" },
                            label = { Text("الكل (${orders.size})") }
                        )
                    }
                }

                if (orders.isNotEmpty()) {
                    item {
                        OutlinedButton(
                            onClick = { showConfirmDeleteAll = true },
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, CoralError.copy(alpha = 0.6f)),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("dev_delete_all_orders_button")
                        ) {
                            Icon(
                                imageVector = Icons.Filled.DeleteOutline,
                                contentDescription = null,
                                tint = CoralError,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "مسح كل الطلبات التجريبية (${orders.size})",
                                color = CoralError,
                                style = MaterialTheme.typography.labelLarge
                            )
                        }
                    }
                }

                if (filtered.isEmpty()) {
                    item {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainer,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = "لا توجد طلبات في هذا التصنيف.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(20.dp)
                            )
                        }
                    }
                } else {
                    items(filtered, key = { "${it.userId}_${it.id}" }) { order ->
                        DeveloperOrderCard(
                            order = order,
                            onConfirmPayment = { onConfirmPayment(order) },
                            onCompleteOrder = { onCompleteOrder(order) },
                            onCancelOrder = { onCancelOrder(order) },
                            onDeleteOrder = { onDeleteOrder(order) }
                        )
                    }
                }
            }

            if (showConfirmDeleteAll) {
                AlertDialog(
                    onDismissRequest = { showConfirmDeleteAll = false },
                    title = { Text("مسح كل الطلبات التجريبية؟") },
                    text = {
                        Text("سيتم حذف جميع الطلبات الحالية (${orders.size} طلب) نهائياً. هل أنت متأكد؟")
                    },
                    confirmButton = {
                        Button(
                            onClick = {
                                showConfirmDeleteAll = false
                                onDeleteAllOrders(orders)
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = CoralError)
                        ) {
                            Text("حذف الكل")
                        }
                    },
                    dismissButton = {
                        TextButton(onClick = { showConfirmDeleteAll = false }) {
                            Text("إلغاء")
                        }
                    }
                )
            }
        }
    }
}

@Composable
private fun DeveloperOrderCard(
    order: StoreOrder,
    onConfirmPayment: () -> Unit,
    onCompleteOrder: () -> Unit,
    onCancelOrder: () -> Unit,
    onDeleteOrder: () -> Unit
) {
    val status = OrderStatus.fromKey(order.status)
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier
            .fillMaxWidth()
            .testTag("dev_order_card_${order.id}")
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.padding(14.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = "${order.orderNumber} • ${formatEgp(order.totalAmount)}",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.weight(1f)
                )
                OrderStatusChip(order.status)
                IconButton(
                    onClick = onDeleteOrder,
                    modifier = Modifier.testTag("dev_delete_order_${order.id}")
                ) {
                    Icon(
                        imageVector = Icons.Filled.DeleteOutline,
                        contentDescription = "حذف الطلب",
                        tint = CoralError
                    )
                }
            }

            if (!order.customerEmail.isNullOrBlank()) {
                Text("العميل: ${order.customerEmail}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
            }
            Text(order.itemsSummary, style = MaterialTheme.typography.bodyMedium)
            Text("وسيلة الدفع: ${PaymentMethod.displayLabelForKey(order.paymentMethod)}", style = MaterialTheme.typography.bodySmall)
            if (!order.payerPhone.isNullOrBlank()) {
                val amt = order.transferredAmount?.let { " • المبلغ: ${formatEgp(it)}" } ?: ""
                Text("رقم/حساب المحوّل: ${order.payerPhone}$amt", style = MaterialTheme.typography.bodySmall)
            }
            if (!order.topUpDetails.isNullOrBlank()) {
                Text("بيانات الشحن: ${order.topUpDetails}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.secondary)
            }
            if (!order.shippingAddress.isNullOrBlank()) {
                Text("التوصيل: ${order.recipientName.orEmpty()} (${order.phone.orEmpty()}) - ${order.shippingAddress}", style = MaterialTheme.typography.bodySmall)
            }

            if (status != OrderStatus.COMPLETED && status != OrderStatus.CANCELLED) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    if (status == OrderStatus.AWAITING_PAYMENT_REVIEW || status == OrderStatus.PENDING) {
                        Button(
                            onClick = onConfirmPayment,
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldSuccess),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("dev_confirm_pay_${order.id}")
                        ) {
                            Icon(Icons.Filled.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("تأكيد الدفع والتنفيذ", style = MaterialTheme.typography.labelMedium)
                        }
                    } else if (status == OrderStatus.PROCESSING) {
                        Button(
                            onClick = onCompleteOrder,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("dev_complete_order_${order.id}")
                        ) {
                            Icon(Icons.Filled.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("تحديث إلى مكتمل", style = MaterialTheme.typography.labelMedium)
                        }
                    }

                    OutlinedButton(
                        onClick = onCancelOrder,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.testTag("dev_cancel_order_${order.id}")
                    ) {
                        Text("إلغاء", color = CoralError)
                    }
                }
            }
        }
    }
}
