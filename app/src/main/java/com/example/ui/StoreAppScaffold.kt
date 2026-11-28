package com.example.ui

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material.icons.outlined.SportsEsports
import androidx.compose.material.icons.outlined.Storefront
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.R
import com.example.auth.signOut
import com.example.data.local.StoreLocalPrefs
import com.example.data.model.ProductItem
import com.example.data.model.StoreOrder
import com.example.notifications.StoreNotificationHelper
import com.example.ui.components.GuestSignInPromptSheet
import com.example.ui.components.OfflineReconnectingBanner
import com.example.ui.components.rememberIsOnline
import com.example.ui.screens.CartCheckoutScreen
import com.example.ui.screens.CreateOrderTicketDialog
import com.example.ui.screens.CreateWarrantyReplacementDialog
import com.example.ui.screens.DeveloperStudioScreen
import com.example.ui.screens.GameTopUpScreen
import com.example.ui.screens.HomeStoreScreen
import com.example.ui.screens.OrdersProfileScreen
import com.example.ui.screens.StoreAnnouncementsSheet
import com.example.ui.screens.TicketChatBottomSheet
import com.example.ui.viewmodel.StoreViewModel
import com.example.ui.viewmodel.UiState
import com.example.util.ArabicBidi

const val ROUTE_STORE = "store"
const val ROUTE_TOPUP = "topup"
const val ROUTE_CART = "cart"
const val ROUTE_ORDERS = "orders"

private data class StoreNavDestination(
    val route: String,
    val labelRes: Int,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val testTag: String
)

private val STORE_DESTINATIONS = listOf(
    StoreNavDestination(
        route = ROUTE_STORE,
        labelRes = R.string.nav_store,
        selectedIcon = Icons.Filled.Storefront,
        unselectedIcon = Icons.Outlined.Storefront,
        testTag = "nav_tab_store"
    ),
    StoreNavDestination(
        route = ROUTE_TOPUP,
        labelRes = R.string.nav_topup,
        selectedIcon = Icons.Filled.SportsEsports,
        unselectedIcon = Icons.Outlined.SportsEsports,
        testTag = "nav_tab_topup"
    ),
    StoreNavDestination(
        route = ROUTE_CART,
        labelRes = R.string.nav_cart,
        selectedIcon = Icons.Filled.ShoppingCart,
        unselectedIcon = Icons.Outlined.ShoppingCart,
        testTag = "nav_tab_cart"
    ),
    StoreNavDestination(
        route = ROUTE_ORDERS,
        labelRes = R.string.nav_orders,
        selectedIcon = Icons.Filled.Person,
        unselectedIcon = Icons.Outlined.Person,
        testTag = "nav_tab_orders"
    )
)

@Composable
fun StoreAppScaffold(
    viewModel: StoreViewModel,
    userDisplayName: String?,
    userEmail: String?,
    openAnnouncementsSignal: Int = 0
) {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route ?: ROUTE_STORE

    val snackbarHostState = remember { SnackbarHostState() }
    val context = LocalContext.current
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }

    val searchQuery by viewModel.searchQuery.collectAsStateWithLifecycle()
    val selectedCategoryKey by viewModel.selectedCategoryKey.collectAsStateWithLifecycle()
    val selectedGameId by viewModel.selectedGameId.collectAsStateWithLifecycle()
    val storeSettings by viewModel.storeSettings.collectAsStateWithLifecycle()
    val remoteCatalogItems by viewModel.remoteCatalogItems.collectAsStateWithLifecycle()
    val allAccessories by viewModel.allAccessories.collectAsStateWithLifecycle()
    val warrantyEligibleProducts by viewModel.warrantyEligibleProducts.collectAsStateWithLifecycle()
    val allGames by viewModel.allGames.collectAsStateWithLifecycle()
    val accessories by viewModel.filteredAccessories.collectAsStateWithLifecycle()
    val games by viewModel.filteredGames.collectAsStateWithLifecycle()
    val cartState by viewModel.cartState.collectAsStateWithLifecycle()
    val ordersState by viewModel.ordersState.collectAsStateWithLifecycle()
    val adminOrdersState by viewModel.adminOrdersState.collectAsStateWithLifecycle()
    val userTicketsState by viewModel.userTicketsState.collectAsStateWithLifecycle()
    val adminTicketsState by viewModel.adminTicketsState.collectAsStateWithLifecycle()
    val userWarrantyRequestsState by viewModel.userWarrantyRequestsState.collectAsStateWithLifecycle()
    val adminWarrantyRequestsState by viewModel.adminWarrantyRequestsState.collectAsStateWithLifecycle()
    val activeTicket by viewModel.activeTicket.collectAsStateWithLifecycle()
    val activeTicketMessagesState by viewModel.activeTicketMessagesState.collectAsStateWithLifecycle()
    val developerAuthState by viewModel.developerAuthState.collectAsStateWithLifecycle()
    val developerUnlocked by viewModel.developerUnlocked.collectAsStateWithLifecycle()
    val savedAccountsState by viewModel.savedAccountsState.collectAsStateWithLifecycle()
    val favoriteIdsState by viewModel.favoriteIdsState.collectAsStateWithLifecycle()
    val promoCode by viewModel.promoCode.collectAsStateWithLifecycle()
    val availablePromoRules by viewModel.availablePromoRules.collectAsStateWithLifecycle()
    val livePromos by viewModel.livePromos.collectAsStateWithLifecycle()
    val allAnnouncements by viewModel.allAnnouncements.collectAsStateWithLifecycle()
    val activeAnnouncements by viewModel.activeAnnouncements.collectAsStateWithLifecycle()
    val unreadAnnouncementsCount by viewModel.unreadAnnouncementsCount.collectAsStateWithLifecycle()
    val storefrontUiSlots by viewModel.storefrontUiSlots.collectAsStateWithLifecycle()
    val flashOffers by viewModel.flashOffers.collectAsStateWithLifecycle()
    val isSubmittingOrder by viewModel.isSubmittingOrder.collectAsStateWithLifecycle()
    val isSubmittingTicket by viewModel.isSubmittingTicket.collectAsStateWithLifecycle()
    val isSubmittingWarranty by viewModel.isSubmittingWarranty.collectAsStateWithLifecycle()

    val (isOnlineState, retryOnlineCheck) = rememberIsOnline()
    val isOnline by isOnlineState

    val localPrefs = remember(context) { StoreLocalPrefs(context) }
    var hasNotifPermission by remember {
        mutableStateOf(StoreNotificationHelper.hasNotificationPermission(context))
    }
    val notifPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasNotifPermission = granted
        if (granted) {
            StoreNotificationHelper.ensureChannel(context)
            StoreNotificationHelper.scheduleBackgroundSync(context)
            StoreNotificationHelper.notifyNewAnnouncements(context, activeAnnouncements)
        }
    }

    var showDeveloperStudio by remember { mutableStateOf(false) }
    var showAnnouncementsSheet by remember { mutableStateOf(false) }
    var signInPromptMessage by remember { mutableStateOf<String?>(null) }
    var ticketOrderDraft by remember { mutableStateOf<StoreOrder?>(null) }
    var warrantyDialogTarget by remember { mutableStateOf<Pair<Boolean, ProductItem?>>(false to null) }

    val cartBadgeCount = remember(cartState) {
        (cartState as? UiState.Success)?.data?.sumOf { it.quantity }?.toInt() ?: 0
    }
    val ordersTabUnreadCount = remember(userTicketsState) {
        (userTicketsState as? UiState.Success)?.data?.count { it.unreadForCustomer } ?: 0
    }
    val favoriteIds = remember(favoriteIdsState) {
        (favoriteIdsState as? UiState.Success)?.data ?: emptySet()
    }
    val savedAccounts = remember(savedAccountsState) {
        (savedAccountsState as? UiState.Success)?.data ?: emptyList()
    }
    val defaultPhone = remember(ordersState) {
        (ordersState as? UiState.Success)?.data
            ?.firstOrNull { !it.phone.isNullOrBlank() || !it.payerPhone.isNullOrBlank() }
            ?.let { it.phone ?: it.payerPhone }
            .orEmpty()
    }
    val defaultAddress = remember(ordersState) {
        (ordersState as? UiState.Success)?.data
            ?.firstOrNull { !it.shippingAddress.isNullOrBlank() }
            ?.shippingAddress
            .orEmpty()
    }

    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !hasNotifPermission &&
            !localPrefs.hasPromptedNotificationPermission()
        ) {
            localPrefs.setPromptedNotificationPermission()
            notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    LaunchedEffect(activeAnnouncements, hasNotifPermission) {
        if (activeAnnouncements.isNotEmpty()) {
            StoreNotificationHelper.notifyNewAnnouncements(context, activeAnnouncements)
        }
    }

    LaunchedEffect(openAnnouncementsSignal) {
        if (openAnnouncementsSignal > 0) {
            showAnnouncementsSheet = true
        }
    }

    LaunchedEffect(viewModel) {
        viewModel.snackbarMessages.collect { message ->
            snackbarHostState.showSnackbar(ArabicBidi.formatMixed(message))
        }
    }

    LaunchedEffect(viewModel) {
        viewModel.signInPromptReasons.collect { reason ->
            signInPromptMessage = ArabicBidi.formatMixed(reason)
        }
    }

    LaunchedEffect(showAnnouncementsSheet) {
        if (showAnnouncementsSheet) {
            viewModel.markAllAnnouncementsSeen()
        }
    }

    fun navigateToTab(route: String) {
        runCatching { textToolbar.hide() }
        focusManager.clearFocus(force = true)
        navController.navigate(route) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        if (showDeveloperStudio) {
            DeveloperStudioScreen(
                isAdminUser = viewModel.isAdminUser,
                isOnline = isOnline,
                onRetryOnline = retryOnlineCheck,
                developerAuthState = developerAuthState,
                developerUnlocked = developerUnlocked,
                adminOrdersState = adminOrdersState,
                adminTicketsState = adminTicketsState,
                adminWarrantyRequestsState = adminWarrantyRequestsState,
                accessories = allAccessories,
                games = allGames,
                remoteCatalogItems = remoteCatalogItems,
                livePromos = livePromos,
                allAnnouncements = allAnnouncements,
                storefrontUiSlots = storefrontUiSlots,
                storeSettings = storeSettings,
                onSetupCredentials = viewModel::setupDeveloperCredentials,
                onUnlock = viewModel::unlockDeveloperStudio,
                onLock = viewModel::lockDeveloperStudio,
                onClose = { showDeveloperStudio = false },
                onOpenTicketChat = { ticket -> viewModel.selectTicketForChat(ticket, asAdmin = true) },
                onAdminConfirmPayment = viewModel::adminConfirmPayment,
                onAdminCompleteOrder = viewModel::adminCompleteOrder,
                onAdminCancelOrder = viewModel::adminCancelOrder,
                onAdminDeleteOrder = viewModel::adminDeleteOrder,
                onAdminDeleteAllOrders = viewModel::adminDeleteAllTestOrders,
                onAdminUpdateWarrantyStatus = viewModel::adminUpdateWarrantyStatus,
                onSaveCatalogItem = viewModel::saveCatalogItem,
                onDeleteCatalogItem = viewModel::deleteCatalogItem,
                onSavePromo = viewModel::savePromoCode,
                onDeletePromo = viewModel::deletePromoCode,
                onPublishAnnouncement = viewModel::publishAnnouncement,
                onDeleteAnnouncement = viewModel::deleteAnnouncement,
                onSaveSettings = viewModel::saveLiveStoreSettings
            )
        } else {
            BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
                val useNavigationRail = maxWidth >= 600.dp

                Scaffold(
                    snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
                    contentWindowInsets = WindowInsets.safeDrawing,
                    bottomBar = {
                        if (!useNavigationRail) {
                            NavigationBar(
                                windowInsets = WindowInsets.navigationBars,
                                containerColor = MaterialTheme.colorScheme.surface
                            ) {
                                STORE_DESTINATIONS.forEach { dest ->
                                    val selected = currentRoute == dest.route
                                    val label = stringResource(id = dest.labelRes)
                                    val badgeCount = when (dest.route) {
                                        ROUTE_CART -> cartBadgeCount
                                        ROUTE_ORDERS -> ordersTabUnreadCount
                                        else -> 0
                                    }
                                    NavigationBarItem(
                                        selected = selected,
                                        onClick = { navigateToTab(dest.route) },
                                        icon = {
                                            NavTabIcon(
                                                dest = dest,
                                                selected = selected,
                                                badgeCount = badgeCount
                                            )
                                        },
                                        label = {
                                            Text(
                                                text = label,
                                                style = MaterialTheme.typography.labelSmall,
                                                maxLines = 1
                                            )
                                        },
                                        modifier = Modifier.testTag(dest.testTag)
                                    )
                                }
                            }
                        }
                    }
                ) { innerPadding ->
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding)
                    ) {
                        OfflineReconnectingBanner(
                            isOnline = isOnline,
                            onRetryCheck = {
                                val onlineNow = retryOnlineCheck()
                                viewModel.notifyMessage(
                                    if (onlineNow) "عاد الاتصال بالإنترنت بنجاح ✓"
                                    else "لا يزال الاتصال غير متوفر — تحقق من الشبكة"
                                )
                            }
                        )

                        Row(modifier = Modifier.weight(1f)) {
                            if (useNavigationRail) {
                                NavigationRail(
                                    containerColor = MaterialTheme.colorScheme.surface
                                ) {
                                    STORE_DESTINATIONS.forEach { dest ->
                                        val selected = currentRoute == dest.route
                                        val label = stringResource(id = dest.labelRes)
                                        val badgeCount = when (dest.route) {
                                            ROUTE_CART -> cartBadgeCount
                                            ROUTE_ORDERS -> ordersTabUnreadCount
                                            else -> 0
                                        }
                                        NavigationRailItem(
                                            selected = selected,
                                            onClick = { navigateToTab(dest.route) },
                                            icon = {
                                                NavTabIcon(
                                                    dest = dest,
                                                    selected = selected,
                                                    badgeCount = badgeCount
                                                )
                                            },
                                            label = {
                                                Text(
                                                    text = label,
                                                    style = MaterialTheme.typography.labelSmall
                                                )
                                            },
                                            modifier = Modifier.testTag(dest.testTag)
                                        )
                                    }
                                }
                            }

                            Box(modifier = Modifier.weight(1f)) {
                                NavHost(
                                    navController = navController,
                                    startDestination = ROUTE_STORE,
                                    modifier = Modifier.fillMaxSize()
                                ) {
                                    composable(ROUTE_STORE) {
                                        HomeStoreScreen(
                                            userDisplayName = userDisplayName,
                                            isAdminUser = viewModel.isAdminUser,
                                            searchQuery = searchQuery,
                                            selectedCategoryKey = selectedCategoryKey,
                                            storeSettings = storeSettings,
                                            accessories = accessories,
                                            games = games,
                                            flashOffers = flashOffers,
                                            uiSlots = storefrontUiSlots,
                                            activeAnnouncements = activeAnnouncements,
                                            unreadAnnouncementsCount = unreadAnnouncementsCount,
                                            favoriteIds = favoriteIds,
                                            onSearchChange = viewModel::updateSearchQuery,
                                            onSelectCategoryKey = viewModel::selectCategoryKey,
                                            onToggleFavorite = viewModel::toggleFavorite,
                                            onAddAccessoryToCart = viewModel::addAccessoryToCart,
                                            onAddFlashOfferToCart = { deal -> viewModel.addFlashOfferToCart(deal) },
                                            onOpenAnnouncements = {
                                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !hasNotifPermission) {
                                                    notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                                }
                                                showAnnouncementsSheet = true
                                            },
                                            onOpenGameTopUp = { gameId ->
                                                viewModel.selectGame(gameId)
                                                navigateToTab(ROUTE_TOPUP)
                                            },
                                            onOpenWarrantyReplacement = { prod ->
                                                if (!viewModel.isSignedIn) {
                                                    viewModel.requestSignIn("سجّل دخولك بحساب Google لتقديم طلب استبدال بالضمان")
                                                } else {
                                                    warrantyDialogTarget = true to prod
                                                }
                                            },
                                            onSecretOpenDeveloperStudio = {
                                                if (viewModel.isAdminUser) showDeveloperStudio = true
                                            }
                                        )
                                    }

                                    composable(ROUTE_TOPUP) {
                                        GameTopUpScreen(
                                            games = allGames,
                                            selectedGameId = selectedGameId,
                                            savedAccounts = savedAccounts,
                                            onSelectGame = viewModel::selectGame,
                                            onAddTopUpToCart = viewModel::addTopUpToCart,
                                            onGoToCart = { navigateToTab(ROUTE_CART) }
                                        )
                                    }

                                    composable(ROUTE_CART) {
                                        CartCheckoutScreen(
                                            cartState = cartState,
                                            promoCode = promoCode,
                                            availablePromoRules = availablePromoRules,
                                            isSubmittingOrder = isSubmittingOrder,
                                            isSignedIn = viewModel.isSignedIn,
                                            isOnline = isOnline,
                                            onRetryOnline = retryOnlineCheck,
                                            storeSettings = storeSettings,
                                            userDisplayName = userDisplayName,
                                            defaultPhone = defaultPhone,
                                            defaultAddress = defaultAddress,
                                            evaluatePromo = viewModel::evaluatePromo,
                                            onApplyPromo = viewModel::applyPromoCode,
                                            onClearPromo = viewModel::clearPromoCode,
                                            onUpdateQuantity = viewModel::updateCartQuantity,
                                            onRemoveItem = viewModel::removeCartItem,
                                            onPlaceOrder = viewModel::placeOrder,
                                            onRequireSignIn = { reason -> signInPromptMessage = reason },
                                            onNotify = viewModel::notifyMessage,
                                            onBrowseStore = { navigateToTab(ROUTE_STORE) },
                                            onViewOrders = { navigateToTab(ROUTE_ORDERS) }
                                        )
                                    }

                                    composable(ROUTE_ORDERS) {
                                        OrdersProfileScreen(
                                            isSignedIn = viewModel.isSignedIn,
                                            isOnline = isOnline,
                                            onRetryOnline = retryOnlineCheck,
                                            userName = userDisplayName,
                                            userEmail = userEmail,
                                            isAdminUser = viewModel.isAdminUser,
                                            ordersState = ordersState,
                                            userTicketsState = userTicketsState,
                                            userWarrantyRequestsState = userWarrantyRequestsState,
                                            warrantyEligibleProducts = warrantyEligibleProducts,
                                            allAccessories = allAccessories,
                                            allGames = allGames,
                                            savedAccountsState = savedAccountsState,
                                            favoriteIdsState = favoriteIdsState,
                                            onRequestSignIn = {
                                                signInPromptMessage = "سجّل دخولك بحساب Google لإدارة طلباتك وتذاكرك"
                                            },
                                            onCancelOrder = viewModel::cancelOrder,
                                            onOpenCreateTicket = { order -> ticketOrderDraft = order },
                                            onOpenTicketChat = { ticket -> viewModel.selectTicketForChat(ticket, asAdmin = false) },
                                            onOpenWarrantyReplacement = {
                                                warrantyDialogTarget = true to null
                                            },
                                            onOpenDeveloperStudio = {
                                                if (viewModel.isAdminUser) showDeveloperStudio = true
                                            },
                                            onSaveAccount = viewModel::saveGameAccount,
                                            onDeleteAccount = viewModel::deleteGameAccount,
                                            onQuickAddFavorite = { product ->
                                                viewModel.addAccessoryToCart(product, 1)
                                            },
                                            onOpenGameTopUp = { gameId ->
                                                viewModel.selectGame(gameId)
                                                navigateToTab(ROUTE_TOPUP)
                                            },
                                            onSignOut = {
                                                signOut(credentialManager = credentialManager, scope = scope)
                                            }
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

    if (showAnnouncementsSheet) {
        StoreAnnouncementsSheet(
            announcements = activeAnnouncements,
            onDismiss = { showAnnouncementsSheet = false },
            onCopyPromoCode = { code ->
                viewModel.notifyMessage("تم نسخ كود الخصم $code — استخدمه في السلة")
            },
            onNavigateToGame = { gameId ->
                viewModel.selectGame(gameId)
                navigateToTab(ROUTE_TOPUP)
            },
            onNavigateToCategory = { catKey ->
                viewModel.selectCategoryKey(catKey)
                navigateToTab(ROUTE_STORE)
            }
        )
    }

    signInPromptMessage?.let { reason ->
        GuestSignInPromptSheet(
            reasonMessage = reason,
            isOnline = isOnline,
            onRetryOnline = retryOnlineCheck,
            onDismiss = { signInPromptMessage = null },
            onSignedIn = {
                signInPromptMessage = null
                viewModel.notifyMessage("تم تسجيل الدخول بنجاح ✓")
            }
        )
    }

    ticketOrderDraft?.let { order ->
        CreateOrderTicketDialog(
            order = order,
            isSubmitting = isSubmittingTicket,
            onDismiss = { ticketOrderDraft = null },
            onSubmit = { subject, message ->
                viewModel.openOrderTicket(
                    order = order,
                    subject = subject,
                    initialMessage = message,
                    customerName = userDisplayName
                ) {
                    ticketOrderDraft = null
                }
            }
        )
    }

    if (warrantyDialogTarget.first) {
        val customerOrders = (ordersState as? UiState.Success)?.data.orEmpty()
        CreateWarrantyReplacementDialog(
            warrantyProducts = warrantyEligibleProducts,
            initialProduct = warrantyDialogTarget.second,
            orders = customerOrders,
            defaultPhone = defaultPhone,
            isSubmitting = isSubmittingWarranty,
            onDismiss = { warrantyDialogTarget = false to null },
            onSubmit = { order, manualOrderNum, product, phone, issue, noCut, noBreak, hasBox, onErr ->
                viewModel.submitWarrantyReplacementRequest(
                    order = order,
                    manualOrderNumber = manualOrderNum,
                    product = product,
                    customerPhone = phone,
                    issueDescription = issue,
                    noCutConfirmed = noCut,
                    noBreakConfirmed = noBreak,
                    hasOriginalBoxConfirmed = hasBox,
                    onError = onErr,
                    onSuccess = { warrantyDialogTarget = false to null }
                )
            }
        )
    }

    activeTicket?.let { ticket ->
        val isDevChat = showDeveloperStudio && viewModel.isAdminUser && developerUnlocked
        val linkedOrder = if (isDevChat) {
            (adminOrdersState as? UiState.Success)?.data?.firstOrNull {
                it.id == ticket.orderId && it.userId == ticket.userId
            }
        } else {
            (ordersState as? UiState.Success)?.data?.firstOrNull { it.id == ticket.orderId }
        }
        TicketChatBottomSheet(
            ticket = ticket,
            linkedOrder = linkedOrder,
            messagesState = activeTicketMessagesState,
            isAdminView = isDevChat,
            onDismiss = viewModel::closeTicketChat,
            onSendReply = { body ->
                viewModel.sendTicketReply(
                    ticket = ticket,
                    body = body,
                    asAdmin = isDevChat,
                    senderName = userDisplayName
                )
            },
            onToggleTicketStatus = { nextStatus ->
                viewModel.setTicketStatus(ticket, nextStatus, asAdmin = isDevChat)
            },
            onConfirmOrderPayment = if (isDevChat) { order ->
                viewModel.adminConfirmPayment(order)
            } else null
        )
    }
}

@Composable
private fun NavTabIcon(
    dest: StoreNavDestination,
    selected: Boolean,
    badgeCount: Int
) {
    val iconVector = if (selected) dest.selectedIcon else dest.unselectedIcon
    val label = stringResource(id = dest.labelRes)
    if (badgeCount > 0) {
        BadgedBox(
            badge = {
                Badge {
                    Text(text = if (badgeCount > 99) "99+" else "$badgeCount")
                }
            }
        ) {
            Icon(imageVector = iconVector, contentDescription = label)
        }
    } else {
        Icon(imageVector = iconVector, contentDescription = label)
    }
}
