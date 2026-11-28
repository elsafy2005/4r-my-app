package com.example.ui.viewmodel

import android.util.Log
import androidx.compose.ui.graphics.Color
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.config.StoreConfig
import com.example.data.catalog.StoreCatalog
import com.example.data.local.StoreLocalPrefs
import com.example.data.model.CartItem
import com.example.data.model.CartItemType
import com.example.data.model.DeveloperAuthRecord
import com.example.data.model.FlashOfferDeal
import com.example.data.model.GameTopUpTitle
import com.example.data.model.LiveStoreSettings
import com.example.data.model.OrderStatus
import com.example.data.model.PaymentMethod
import com.example.data.model.ProductItem
import com.example.data.model.RemoteCatalogItem
import com.example.data.model.ReplacementStatus
import com.example.data.model.SavedGameAccount
import com.example.data.model.StoreAnnouncement
import com.example.data.model.StoreCategory
import com.example.data.model.StoreOrder
import com.example.data.model.StorePromoCode
import com.example.data.model.SupportTicket
import com.example.data.model.TicketMessage
import com.example.data.model.TicketSenderRole
import com.example.data.model.TicketStatus
import com.example.data.model.TopUpPackage
import com.example.data.model.WarrantyReplacementRequest
import com.example.data.repository.StoreRepository
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

sealed interface UiState<out T> {
    data object Loading : UiState<Nothing>
    data class Success<T>(val data: T) : UiState<T>
    data class Error(val message: String) : UiState<Nothing>
}

data class PromoEvaluation(
    val code: String = "",
    val discountAmount: Double = 0.0,
    val labelAr: String? = null
)

class StoreViewModel(
    private val repository: StoreRepository,
    private val localPrefs: StoreLocalPrefs,
    private val currentUserId: String,
    private val currentUserEmail: String?
) : ViewModel() {

    val isSignedIn: Boolean = currentUserId.isNotBlank()
    val isAdminUser: Boolean = isSignedIn && currentUserEmail?.lowercase() in StoreConfig.ADMIN_EMAILS

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _selectedCategoryKey = MutableStateFlow(StoreCategory.ALL.key)
    val selectedCategoryKey: StateFlow<String> = _selectedCategoryKey.asStateFlow()

    private val _selectedGameId = MutableStateFlow(StoreCatalog.games.first().id)
    val selectedGameId: StateFlow<String> = _selectedGameId.asStateFlow()

    private val _promoCode = MutableStateFlow("")
    val promoCode: StateFlow<String> = _promoCode.asStateFlow()

    private val _isSubmittingOrder = MutableStateFlow(false)
    val isSubmittingOrder: StateFlow<Boolean> = _isSubmittingOrder.asStateFlow()

    private val _isSubmittingTicket = MutableStateFlow(false)
    val isSubmittingTicket: StateFlow<Boolean> = _isSubmittingTicket.asStateFlow()

    private val _isSubmittingWarranty = MutableStateFlow(false)
    val isSubmittingWarranty: StateFlow<Boolean> = _isSubmittingWarranty.asStateFlow()

    private val _activeTicket = MutableStateFlow<SupportTicket?>(null)
    val activeTicket: StateFlow<SupportTicket?> = _activeTicket.asStateFlow()

    private val _developerUnlocked = MutableStateFlow(false)
    val developerUnlocked: StateFlow<Boolean> = _developerUnlocked.asStateFlow()

    private val _guestCartItems = MutableStateFlow(
        if (isSignedIn) emptyList() else localPrefs.loadGuestCartItems()
    )

    private val _seenAnnouncementIds = MutableStateFlow(
        localPrefs.loadSeenAnnouncementIds(currentUserId.ifBlank { "guest" })
    )

    private val _snackbarMessages = MutableSharedFlow<String>(extraBufferCapacity = 8)
    val snackbarMessages: SharedFlow<String> = _snackbarMessages.asSharedFlow()

    private val _signInPromptReasons = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val signInPromptReasons: SharedFlow<String> = _signInPromptReasons.asSharedFlow()

    init {
        if (isSignedIn) {
            val pendingGuestCart = localPrefs.loadGuestCartItems()
            if (pendingGuestCart.isNotEmpty()) {
                viewModelScope.launch {
                    var allSynced = true
                    pendingGuestCart.forEach { item ->
                        val res = repository.addToCart(
                            productId = item.productId,
                            title = item.title,
                            itemType = CartItemType.fromKey(item.itemType),
                            unitPrice = item.unitPrice,
                            quantity = item.quantity.toInt().coerceIn(1, 20),
                            packageLabel = item.packageLabel,
                            playerId = item.playerId,
                            serverZone = item.serverZone
                        )
                        if (res.isFailure) allSynced = false
                    }
                    if (allSynced) {
                        localPrefs.clearGuestCartItems()
                    }
                }
            }
        }
    }

    val storeSettings: StateFlow<LiveStoreSettings> =
        repository.observeStoreSettings().stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = LiveStoreSettings()
        )

    val remoteCatalogItems: StateFlow<List<RemoteCatalogItem>> =
        repository.observeRemoteCatalog().stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = emptyList()
        )

    val livePromos: StateFlow<List<StorePromoCode>> =
        repository.observeStorePromos().stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = emptyList()
        )

    val availablePromoRules: StateFlow<List<StoreConfig.PromoRule>> =
        livePromos.map { remoteList ->
            val remoteByCode = remoteList.associateBy { it.code.trim().uppercase() }
            val mergedDefaults = StoreConfig.PROMO_RULES.mapNotNull { defaultRule ->
                val override = remoteByCode[defaultRule.code]
                when {
                    override == null -> defaultRule
                    !override.active -> null
                    else -> override.toPromoRule()
                }
            }
            val defaultCodes = StoreConfig.PROMO_RULES.map { it.code }.toSet()
            val customActive = remoteList
                .filter { it.active && it.code.trim().uppercase() !in defaultCodes }
                .map { it.toPromoRule() }
            customActive + mergedDefaults
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = StoreConfig.PROMO_RULES
        )

    val allAnnouncements: StateFlow<List<StoreAnnouncement>> =
        repository.observeStoreAnnouncements().stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = emptyList()
        )

    val activeAnnouncements: StateFlow<List<StoreAnnouncement>> =
        allAnnouncements.map { list ->
            list.filter { it.active }
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = emptyList()
        )

    val unreadAnnouncementsCount: StateFlow<Int> =
        combine(activeAnnouncements, _seenAnnouncementIds) { activeList, seenIds ->
            activeList.count { it.id.isNotBlank() && it.id !in seenIds }
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = 0
        )

    val storefrontUiSlots: StateFlow<Map<String, RemoteCatalogItem>> =
        remoteCatalogItems.map { list ->
            list.filter { it.itemKind == "ui_banner" && it.active }
                .associateBy { it.id }
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = emptyMap()
        )

    val developerAuthState: StateFlow<UiState<DeveloperAuthRecord?>> =
        if (isAdminUser) {
            repository.observeDeveloperAuth(currentUserId)
                .toUiStateFlow("تعذر تحميل بيانات دخول المطور")
        } else {
            flowOf<UiState<DeveloperAuthRecord?>>(UiState.Success(null)).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(null)
            )
        }

    val cartState: StateFlow<UiState<List<CartItem>>> =
        if (isSignedIn) {
            repository.observeCartItems(currentUserId)
                .toUiStateFlow("Failed to load cart")
        } else {
            _guestCartItems.map<List<CartItem>, UiState<List<CartItem>>> { UiState.Success(it) }
                .stateIn(
                    scope = viewModelScope,
                    started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                    initialValue = UiState.Success(_guestCartItems.value)
                )
        }

    val ordersState: StateFlow<UiState<List<StoreOrder>>> =
        if (isSignedIn) {
            repository.observeOrders(currentUserId)
                .toUiStateFlow("Failed to load orders")
        } else {
            flowOf<UiState<List<StoreOrder>>>(UiState.Success(emptyList())).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(emptyList())
            )
        }

    val adminOrdersState: StateFlow<UiState<List<StoreOrder>>> =
        if (isAdminUser) {
            repository.observeAllOrdersForAdmin(currentUserId)
                .toUiStateFlow("Failed to load store orders")
        } else {
            flowOf<UiState<List<StoreOrder>>>(UiState.Success(emptyList())).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(emptyList())
            )
        }

    val userTicketsState: StateFlow<UiState<List<SupportTicket>>> =
        if (isSignedIn) {
            repository.observeUserTickets(currentUserId)
                .toUiStateFlow("Failed to load tickets")
        } else {
            flowOf<UiState<List<SupportTicket>>>(UiState.Success(emptyList())).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(emptyList())
            )
        }

    val adminTicketsState: StateFlow<UiState<List<SupportTicket>>> =
        if (isAdminUser) {
            repository.observeAllTicketsForAdmin(currentUserId)
                .toUiStateFlow("Failed to load customer tickets")
        } else {
            flowOf<UiState<List<SupportTicket>>>(UiState.Success(emptyList())).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(emptyList())
            )
        }

    val userWarrantyRequestsState: StateFlow<UiState<List<WarrantyReplacementRequest>>> =
        if (isSignedIn) {
            repository.observeUserWarrantyRequests(currentUserId)
                .toUiStateFlow("تعذر تحميل طلبات الاستبدال بالضمان")
        } else {
            flowOf<UiState<List<WarrantyReplacementRequest>>>(UiState.Success(emptyList())).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(emptyList())
            )
        }

    val adminWarrantyRequestsState: StateFlow<UiState<List<WarrantyReplacementRequest>>> =
        if (isAdminUser) {
            repository.observeAllWarrantyRequestsForAdmin(currentUserId)
                .toUiStateFlow("تعذر تحميل طلبات الضمان")
        } else {
            flowOf<UiState<List<WarrantyReplacementRequest>>>(UiState.Success(emptyList())).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(emptyList())
            )
        }

    @OptIn(ExperimentalCoroutinesApi::class)
    val activeTicketMessagesState: StateFlow<UiState<List<TicketMessage>>> =
        _activeTicket.flatMapLatest { ticket ->
            if (ticket == null || !isSignedIn) {
                flowOf(UiState.Success(emptyList()))
            } else {
                repository.observeTicketMessages(ticket.userId, ticket.id)
                    .map<List<TicketMessage>, UiState<List<TicketMessage>>> { UiState.Success(it) }
                    .catch { error ->
                        val firestoreError = generateSequence(error) { it.cause }
                            .filterIsInstance<FirebaseFirestoreException>()
                            .firstOrNull()
                        if (firestoreError == null && error is CancellationException) throw error
                        emit(UiState.Error((firestoreError ?: error).localizedMessage ?: "تعذر تحميل رسائل التذكرة"))
                    }
            }
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = UiState.Loading
        )

    val savedAccountsState: StateFlow<UiState<List<SavedGameAccount>>> =
        if (isSignedIn) {
            repository.observeSavedAccounts(currentUserId)
                .toUiStateFlow("Failed to load saved game accounts")
        } else {
            flowOf<UiState<List<SavedGameAccount>>>(UiState.Success(emptyList())).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(emptyList())
            )
        }

    val favoriteIdsState: StateFlow<UiState<Set<String>>> =
        if (isSignedIn) {
            repository.observeFavorites(currentUserId)
                .map { favorites -> favorites.map { it.productId }.toSet() }
                .toUiStateFlow("Failed to load favorites")
        } else {
            flowOf<UiState<Set<String>>>(UiState.Success(emptySet())).stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Success(emptySet())
            )
        }

    val allAccessories: StateFlow<List<ProductItem>> =
        remoteCatalogItems.map { remotes ->
            val remoteAcc = remotes.filter { it.itemKind == "accessory" }.associateBy { it.id }
            val mergedDefaults = StoreCatalog.accessories.mapNotNull { base ->
                val override = remoteAcc[base.id]
                if (override == null) {
                    base
                } else if (!override.active) {
                    null
                } else {
                    val resolvedWarranty = when {
                        override.warrantyMonths > 0 -> override.warrantyMonths
                        override.categoryKey == StoreCategory.WARRANTY.key -> 12
                        else -> 0
                    }
                    base.copy(
                        titleAr = override.titleAr.ifBlank { base.titleAr },
                        subtitleAr = override.subtitleAr ?: base.subtitleAr,
                        descriptionAr = override.descriptionAr ?: base.descriptionAr,
                        category = StoreCategory.entries.firstOrNull { it.key == override.categoryKey } ?: base.category,
                        categoryKey = override.categoryKey?.takeIf { it.isNotBlank() } ?: base.categoryKey,
                        priceEgp = if (override.priceEgp > 0) override.priceEgp else base.priceEgp,
                        originalPriceEgp = override.originalPriceEgp,
                        badgeAr = override.badgeAr,
                        featuredDeal = override.featuredDeal,
                        warrantyMonths = resolvedWarranty,
                        imageData = override.imageData ?: base.imageData
                    )
                }
            }
            val defaultIds = StoreCatalog.accessories.map { it.id }.toSet()
            val customAdded = remotes
                .filter { it.itemKind == "accessory" && it.active && it.id !in defaultIds }
                .map { remote ->
                    val resolvedKey = remote.categoryKey?.takeIf { it.isNotBlank() } ?: StoreCategory.CHARGERS.key
                    val cat = StoreCategory.entries.firstOrNull { it.key == resolvedKey }
                        ?: StoreCategory.GAMING_GEAR
                    val resolvedWarranty = when {
                        remote.warrantyMonths > 0 -> remote.warrantyMonths
                        resolvedKey == StoreCategory.WARRANTY.key -> 12
                        else -> 0
                    }
                    ProductItem(
                        id = remote.id,
                        titleAr = remote.titleAr,
                        subtitleAr = remote.subtitleAr ?: cat.labelAr,
                        descriptionAr = remote.descriptionAr ?: remote.subtitleAr ?: remote.titleAr,
                        category = cat,
                        categoryKey = resolvedKey,
                        priceEgp = remote.priceEgp,
                        originalPriceEgp = remote.originalPriceEgp,
                        rating = 4.9,
                        specs = buildList {
                            add("منتج مضاف من 4R")
                            add(remote.subtitleAr ?: cat.labelAr)
                            if (resolvedWarranty > 0) {
                                add("ضمان استبدال لمدة سنة (بدون قطع أو كسر والاحتفاظ بالعلبة)")
                            }
                        },
                        accentColor = if (resolvedWarranty > 0) Color(0xFF10B981) else Color(0xFF06B6D4),
                        badgeAr = remote.badgeAr ?: if (resolvedWarranty > 0) "ضمان سنة" else null,
                        featuredDeal = remote.featuredDeal,
                        warrantyMonths = resolvedWarranty,
                        imageData = remote.imageData
                    )
                }
            customAdded + mergedDefaults
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = StoreCatalog.accessories
        )

    val warrantyEligibleProducts: StateFlow<List<ProductItem>> =
        allAccessories.map { list ->
            list.filter { it.hasOneYearWarranty }
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = emptyList()
        )

    val flashOffers: StateFlow<List<FlashOfferDeal>> =
        combine(remoteCatalogItems, allAccessories) { remotes, accessories ->
            val explicitOffers = remotes
                .filter { it.itemKind == "flash_offer" && it.active && it.priceEgp > 0.0 }
                .map { remote ->
                    FlashOfferDeal(
                        id = remote.id,
                        titleAr = remote.titleAr,
                        subtitleAr = remote.subtitleAr?.ifBlank { "عرض خاص لفترة محدودة" } ?: "عرض خاص لفترة محدودة",
                        descriptionAr = remote.descriptionAr?.ifBlank { remote.subtitleAr ?: remote.titleAr }
                            ?: remote.titleAr,
                        categoryKey = remote.categoryKey?.takeIf { it.isNotBlank() } ?: StoreCategory.ALL.key,
                        priceEgp = remote.priceEgp,
                        originalPriceEgp = remote.originalPriceEgp,
                        badgeAr = remote.badgeAr,
                        imageData = remote.imageData,
                        accentColor = Color(0xFFF59E0B),
                        isFromFlashCatalog = true
                    )
                }
            val explicitIds = explicitOffers.map { it.id }.toSet()
            val discountedAccessories = accessories
                .filter { it.id !in explicitIds && (it.originalPriceEgp ?: 0.0) > it.priceEgp }
                .map { acc ->
                    FlashOfferDeal(
                        id = acc.id,
                        titleAr = acc.titleAr,
                        subtitleAr = acc.subtitleAr,
                        descriptionAr = acc.descriptionAr,
                        categoryKey = acc.categoryKey,
                        priceEgp = acc.priceEgp,
                        originalPriceEgp = acc.originalPriceEgp,
                        badgeAr = acc.badgeAr,
                        imageData = acc.imageData,
                        imageRes = acc.imageRes,
                        accentColor = acc.accentColor,
                        isFromFlashCatalog = false
                    )
                }
            explicitOffers + discountedAccessories
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = emptyList()
        )

    val allGames: StateFlow<List<GameTopUpTitle>> =
        remoteCatalogItems.map { remotes ->
            val remoteTitles = remotes.filter { it.itemKind == "game_title" }.associateBy { it.id }
            val remotePkgs = remotes.filter { it.itemKind == "topup_package" }
            val byId = remotePkgs.associateBy { it.id }
            val updatedDefaults = StoreCatalog.games.mapNotNull { game ->
                val titleOverride = remoteTitles[game.id]
                if (titleOverride != null && !titleOverride.active) {
                    null
                } else {
                    val defaultPkgIds = game.packages.map { it.id }.toSet()
                    val updatedDefaultPkgs = game.packages.mapNotNull { pkg ->
                        val override = byId[pkg.id]
                        when {
                            override == null -> pkg
                            !override.active -> null
                            else -> pkg.copy(
                                label = override.titleAr.ifBlank { pkg.label },
                                amountText = override.amountText ?: pkg.amountText,
                                bonusText = override.badgeAr,
                                priceEgp = if (override.priceEgp > 0) override.priceEgp else pkg.priceEgp,
                                popular = override.featuredDeal
                            )
                        }
                    }
                    val addedPkgs = remotePkgs
                        .filter { it.active && it.gameId == game.id && it.id !in defaultPkgIds }
                        .map { remote ->
                            TopUpPackage(
                                id = remote.id,
                                label = remote.titleAr,
                                amountText = remote.amountText ?: remote.titleAr,
                                bonusText = remote.badgeAr,
                                priceEgp = remote.priceEgp,
                                popular = remote.featuredDeal
                            )
                        }
                    game.copy(
                        nameAr = titleOverride?.titleAr?.ifBlank { game.nameAr } ?: game.nameAr,
                        nameEn = titleOverride?.nameEn?.ifBlank { game.nameEn } ?: game.nameEn,
                        currencyNameAr = titleOverride?.currencyNameAr?.ifBlank { game.currencyNameAr } ?: game.currencyNameAr,
                        deliveryTimeAr = titleOverride?.deliveryTimeAr?.ifBlank { game.deliveryTimeAr } ?: game.deliveryTimeAr,
                        idPlaceholderAr = titleOverride?.idPlaceholderAr?.ifBlank { game.idPlaceholderAr } ?: game.idPlaceholderAr,
                        zonePlaceholderAr = titleOverride?.zonePlaceholderAr?.ifBlank { game.zonePlaceholderAr } ?: game.zonePlaceholderAr,
                        requiresServerZone = titleOverride?.requiresServerZone ?: game.requiresServerZone,
                        imageData = titleOverride?.imageData ?: game.imageData,
                        packages = updatedDefaultPkgs + addedPkgs
                    )
                }
            }
            val defaultGameIds = StoreCatalog.games.map { it.id }.toSet()
            val palette = listOf(Color(0xFF8B5CF6), Color(0xFF06B6D4), Color(0xFF10B981), Color(0xFFF59E0B))
            val customAddedGames = remotes
                .filter { it.itemKind == "game_title" && it.active && it.id !in defaultGameIds }
                .mapIndexed { idx, remote ->
                    val gamePackages = remotePkgs
                        .filter { it.active && it.gameId == remote.id }
                        .map { pkgRemote ->
                            TopUpPackage(
                                id = pkgRemote.id,
                                label = pkgRemote.titleAr,
                                amountText = pkgRemote.amountText ?: pkgRemote.titleAr,
                                bonusText = pkgRemote.badgeAr,
                                priceEgp = pkgRemote.priceEgp,
                                popular = pkgRemote.featuredDeal
                            )
                        }
                    GameTopUpTitle(
                        id = remote.id,
                        nameAr = remote.titleAr,
                        nameEn = remote.nameEn?.ifBlank { remote.titleAr } ?: remote.titleAr,
                        currencyNameAr = remote.currencyNameAr?.ifBlank { "شحن مباشر" } ?: "شحن مباشر",
                        deliveryTimeAr = remote.deliveryTimeAr?.ifBlank { "شحن فوري عبر ID" } ?: "شحن فوري عبر ID",
                        requiresServerZone = remote.requiresServerZone,
                        idPlaceholderAr = remote.idPlaceholderAr?.ifBlank { "أدخل معرّف اللاعب (Player ID)" } ?: "أدخل معرّف اللاعب (Player ID)",
                        zonePlaceholderAr = remote.zonePlaceholderAr?.ifBlank { "معرف السيرفر (Zone ID)" } ?: "معرف السيرفر (Zone ID)",
                        accentColor = palette[idx % palette.size],
                        packages = gamePackages,
                        imageData = remote.imageData
                    )
                }
            customAddedGames + updatedDefaults
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = StoreCatalog.games
        )

    val filteredAccessories: StateFlow<List<ProductItem>> =
        combine(allAccessories, _searchQuery, _selectedCategoryKey) { list, query, categoryKey ->
            if (categoryKey == StoreCategory.GAME_TOPUP.key) {
                emptyList()
            } else {
                val q = query.trim()
                list.filter { item ->
                    val matchesCategory = when (categoryKey) {
                        StoreCategory.ALL.key -> true
                        StoreCategory.WARRANTY.key -> item.hasOneYearWarranty
                        else -> item.categoryKey == categoryKey
                    }
                    val matchesQuery = q.isEmpty() ||
                        item.titleAr.contains(q, ignoreCase = true) ||
                        item.subtitleAr.contains(q, ignoreCase = true) ||
                        item.descriptionAr.contains(q, ignoreCase = true)
                    matchesCategory && matchesQuery
                }
            }
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = StoreCatalog.accessories
        )

    val filteredGames: StateFlow<List<GameTopUpTitle>> =
        combine(allGames, _searchQuery, _selectedCategoryKey) { list, query, categoryKey ->
            val q = query.trim()
            if (categoryKey != StoreCategory.ALL.key && categoryKey != StoreCategory.GAME_TOPUP.key) {
                emptyList()
            } else {
                list.filter { game ->
                    q.isEmpty() ||
                        game.nameAr.contains(q, ignoreCase = true) ||
                        game.nameEn.contains(q, ignoreCase = true) ||
                        game.currencyNameAr.contains(q, ignoreCase = true)
                }
            }
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
            initialValue = StoreCatalog.games
        )

    private fun <T> Flow<T>.toUiStateFlow(fallbackMessage: String): StateFlow<UiState<T>> =
        this.map<T, UiState<T>> { UiState.Success(it) }
            .catch { error ->
                val firestoreError = generateSequence(error) { it.cause }
                    .filterIsInstance<FirebaseFirestoreException>()
                    .firstOrNull()
                if (firestoreError == null && error is CancellationException) throw error
                val rootError = firestoreError ?: error
                Log.w(TAG, fallbackMessage, rootError)
                emit(UiState.Error(rootError.localizedMessage ?: fallbackMessage))
            }
            .stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
                initialValue = UiState.Loading
            )

    fun updateSearchQuery(query: String) {
        _searchQuery.value = query
    }

    fun selectCategoryKey(categoryKey: String) {
        _selectedCategoryKey.value = categoryKey
    }

    fun selectGame(gameId: String) {
        _selectedGameId.value = gameId
    }

    fun markAllAnnouncementsSeen() {
        val allIds = activeAnnouncements.value.mapNotNull { it.id.takeIf { id -> id.isNotBlank() } }.toSet()
        if (allIds.isEmpty()) return
        val updated = _seenAnnouncementIds.value + allIds
        _seenAnnouncementIds.value = updated
        localPrefs.saveSeenAnnouncementIds(currentUserId.ifBlank { "guest" }, updated)
    }

    fun requestSignIn(reason: String = "سجّل دخولك بحساب Google لإتمام طلبك ومتابعته") {
        _signInPromptReasons.tryEmit(reason)
    }

    fun evaluatePromo(code: String, subtotal: Double): PromoEvaluation {
        val normalized = code.trim().uppercase()
        val rule = availablePromoRules.value.firstOrNull { it.code == normalized }
            ?: return PromoEvaluation(normalized, 0.0, null)
        if (subtotal < rule.minOrderEgp || subtotal <= 0.0) {
            return PromoEvaluation(normalized, 0.0, null)
        }
        val computed = if (rule.percentDiscount > 0.0) {
            (subtotal * rule.percentDiscount).coerceAtMost(rule.maxDiscountEgp)
        } else {
            rule.fixedDiscountEgp
        }
        return PromoEvaluation(rule.code, computed, rule.descriptionAr)
    }

    fun applyPromoCode(rawCode: String, subtotal: Double) {
        val trimmed = rawCode.trim().uppercase()
        if (trimmed.isEmpty()) {
            _promoCode.value = ""
            return
        }
        val eval = evaluatePromo(trimmed, subtotal)
        if (eval.discountAmount > 0) {
            _promoCode.value = trimmed
            emitMessage("تم تطبيق كود الخصم: ${eval.labelAr}")
        } else {
            _promoCode.value = ""
            val suggested = availablePromoRules.value.firstOrNull()?.code ?: "4R10"
            emitMessage("كود غير صالح أو لم يبلغ الحد الأدنى — جرب $suggested")
        }
    }

    fun clearPromoCode() {
        _promoCode.value = ""
    }

    fun notifyMessage(message: String) {
        emitMessage(message)
    }

    fun addAccessoryToCart(product: ProductItem, quantity: Int = 1) {
        addCartItemUnified(
            productId = product.id,
            title = product.titleAr,
            itemType = CartItemType.ACCESSORY,
            unitPrice = product.priceEgp,
            quantity = quantity,
            packageLabel = null,
            playerId = null,
            serverZone = null,
            successMessage = "تمت إضافة ${product.titleAr} إلى السلة"
        )
    }

    fun addFlashOfferToCart(deal: FlashOfferDeal, quantity: Int = 1) {
        addCartItemUnified(
            productId = deal.id,
            title = deal.titleAr,
            itemType = CartItemType.ACCESSORY,
            unitPrice = deal.priceEgp,
            quantity = quantity,
            packageLabel = deal.badgeAr,
            playerId = null,
            serverZone = null,
            successMessage = "تمت إضافة عرض ${deal.titleAr} إلى السلة"
        )
    }

    fun addTopUpToCart(
        game: GameTopUpTitle,
        pkg: TopUpPackage,
        playerId: String,
        serverZone: String?,
        saveAccount: Boolean
    ) {
        val cleanId = playerId.trim()
        if (cleanId.length < 2) {
            emitMessage("يرجى إدخال معرّف اللاعب (Player ID) بشكل صحيح")
            return
        }
        val cleanZone = serverZone?.trim()?.takeIf { it.isNotEmpty() }
        if (game.requiresServerZone && cleanZone == null) {
            emitMessage("يرجى إدخال رقم السيرفر (Zone ID) لهذه اللعبة")
            return
        }
        if (saveAccount && isSignedIn) {
            viewModelScope.launch {
                repository.saveGameAccount(
                    gameId = game.id,
                    gameName = game.nameAr,
                    playerId = cleanId,
                    serverZone = cleanZone
                )
            }
        }
        addCartItemUnified(
            productId = pkg.id,
            title = "شحن ${game.nameAr}",
            itemType = CartItemType.TOPUP,
            unitPrice = pkg.priceEgp,
            quantity = 1,
            packageLabel = pkg.label,
            playerId = cleanId,
            serverZone = cleanZone,
            successMessage = "تمت إضافة ${pkg.label} (${game.nameAr}) إلى السلة"
        )
    }

    private fun addCartItemUnified(
        productId: String,
        title: String,
        itemType: CartItemType,
        unitPrice: Double,
        quantity: Int,
        packageLabel: String?,
        playerId: String?,
        serverZone: String?,
        successMessage: String
    ) {
        if (!isSignedIn) {
            val cleanPlayerId = playerId?.trim()?.takeIf { it.isNotEmpty() }?.take(40)
            val cleanZone = serverZone?.trim()?.takeIf { it.isNotEmpty() }?.take(40)
            val current = _guestCartItems.value.toMutableList()
            val matchIndex = current.indexOfFirst {
                it.productId == productId && it.playerId == cleanPlayerId && it.serverZone == cleanZone
            }
            if (matchIndex >= 0) {
                val existing = current[matchIndex]
                current[matchIndex] = existing.copy(
                    quantity = (existing.quantity + quantity).coerceIn(1L, 20L)
                )
            } else {
                current.add(
                    0,
                    CartItem(
                        id = "guest_${productId}_${System.currentTimeMillis()}",
                        userId = "guest",
                        productId = productId,
                        title = title.take(120),
                        itemType = itemType.key,
                        unitPrice = unitPrice,
                        quantity = quantity.toLong().coerceIn(1L, 20L),
                        packageLabel = packageLabel?.take(60),
                        playerId = cleanPlayerId,
                        serverZone = cleanZone
                    )
                )
            }
            _guestCartItems.value = current
            localPrefs.saveGuestCartItems(current)
            emitMessage(successMessage)
            return
        }

        viewModelScope.launch {
            val result = repository.addToCart(
                productId = productId,
                title = title,
                itemType = itemType,
                unitPrice = unitPrice,
                quantity = quantity,
                packageLabel = packageLabel,
                playerId = playerId,
                serverZone = serverZone
            )
            result.fold(
                onSuccess = { emitMessage(successMessage) },
                onFailure = { emitMessage("تعذر إضافة المنتج للسلة: ${it.localizedMessage ?: "خطأ غير متوقع"}") }
            )
        }
    }

    fun updateCartQuantity(cartItemId: String, newQuantity: Int) {
        if (!isSignedIn) {
            val updated = if (newQuantity <= 0) {
                _guestCartItems.value.filterNot { it.id == cartItemId }
            } else {
                _guestCartItems.value.map {
                    if (it.id == cartItemId) it.copy(quantity = newQuantity.toLong().coerceIn(1L, 20L)) else it
                }
            }
            _guestCartItems.value = updated
            localPrefs.saveGuestCartItems(updated)
            return
        }
        viewModelScope.launch {
            repository.updateCartQuantity(cartItemId, newQuantity)
                .onFailure { emitMessage("تعذر تحديث الكمية") }
        }
    }

    fun removeCartItem(cartItemId: String) {
        if (!isSignedIn) {
            val updated = _guestCartItems.value.filterNot { it.id == cartItemId }
            _guestCartItems.value = updated
            localPrefs.saveGuestCartItems(updated)
            emitMessage("تم حذف العنصر من السلة")
            return
        }
        viewModelScope.launch {
            repository.removeCartItem(cartItemId)
                .onSuccess { emitMessage("تم حذف العنصر من السلة") }
                .onFailure { emitMessage("تعذر حذف العنصر") }
        }
    }

    fun toggleFavorite(productId: String, currentlyFavorite: Boolean) {
        if (!isSignedIn) {
            requestSignIn("سجّل دخولك بحساب Google لحفظ منتجاتك المفضلة")
            return
        }
        viewModelScope.launch {
            repository.toggleFavorite(productId, currentlyFavorite)
                .onSuccess {
                    emitMessage(if (currentlyFavorite) "تمت الإزالة من المفضلة" else "تمت الإضافة إلى المفضلة")
                }
                .onFailure { emitMessage("تعذر تحديث المفضلة") }
        }
    }

    fun saveGameAccount(
        game: GameTopUpTitle,
        playerId: String,
        serverZone: String?,
        nickname: String?
    ) {
        if (!isSignedIn) {
            requestSignIn("سجّل دخولك بحساب Google لحفظ معرّفات اللاعبين في حسابك")
            return
        }
        if (playerId.trim().length < 2) {
            emitMessage("أدخل معرّف لاعب صحيحاً (حرفان على الأقل)")
            return
        }
        viewModelScope.launch {
            repository.saveGameAccount(
                gameId = game.id,
                gameName = game.nameAr,
                playerId = playerId,
                serverZone = serverZone,
                nickname = nickname
            ).fold(
                onSuccess = { emitMessage("تم حفظ حساب ${game.nameAr} بنجاح") },
                onFailure = { emitMessage("تعذر حفظ الحساب") }
            )
        }
    }

    fun deleteGameAccount(accountId: String) {
        if (!isSignedIn) return
        viewModelScope.launch {
            repository.deleteGameAccount(accountId)
                .onSuccess { emitMessage("تم حذف الحساب المحفوظ") }
                .onFailure { emitMessage("تعذر حذف الحساب") }
        }
    }

    fun placeOrder(
        cartItems: List<CartItem>,
        paymentMethod: PaymentMethod,
        payerPhone: String,
        transferredAmountRaw: String,
        recipientName: String,
        phone: String,
        shippingAddress: String,
        onValidationError: (String) -> Unit,
        onSuccess: (String) -> Unit
    ) {
        if (!isSignedIn) {
            requestSignIn("يجب تسجيل الدخول بحساب Google أولاً لإتمام الطلب")
            onValidationError("سجّل دخولك بحساب Google أولاً لإتمام الطلب")
            return
        }
        if (cartItems.isEmpty() || _isSubmittingOrder.value) return

        val hasPhysical = cartItems.any { CartItemType.fromKey(it.itemType) == CartItemType.ACCESSORY }
        val hasTopUp = cartItems.any { CartItemType.fromKey(it.itemType) == CartItemType.TOPUP }

        if (hasTopUp && paymentMethod == PaymentMethod.CASH) {
            onValidationError("طلبات شحن الألعاب تتطلب التحويل عبر فودافون كاش أو إنستاباي")
            return
        }

        val normalizedContactPhone = StoreConfig.normalizeEgyptianPhone(phone)
        if (hasPhysical) {
            if (recipientName.trim().length < 2) {
                onValidationError("يرجى إدخال اسم المستلم")
                return
            }
            if (!StoreConfig.isValidEgyptianMobile(normalizedContactPhone)) {
                onValidationError("أدخل رقم موبايل للتواصل صحيح (11 رقم يبدأ بـ 01)")
                return
            }
            if (shippingAddress.trim().length < 5) {
                onValidationError("يرجى إدخال عنوان التوصيل بالتفصيل")
                return
            }
        }

        val liveSettings = storeSettings.value
        val subtotal = cartItems.sumOf { it.unitPrice * it.quantity }
        val promo = evaluatePromo(_promoCode.value, subtotal)
        val shippingFee = if (!hasPhysical || subtotal >= liveSettings.freeShippingThresholdEgp) {
            0.0
        } else {
            liveSettings.shippingFeeEgp
        }
        val total = (subtotal - promo.discountAmount + shippingFee).coerceAtLeast(1.0)

        var validatedSender: String? = null
        var validatedAmount: Double? = null

        when (paymentMethod) {
            PaymentMethod.VODAFONE_CASH -> {
                val normalizedPhone = StoreConfig.normalizeEgyptianPhone(payerPhone)
                if (!StoreConfig.isValidEgyptianMobile(normalizedPhone)) {
                    onValidationError("أدخل رقم فودافون كاش المحوّل منه بشكل صحيح (11 رقم يبدأ بـ 01)")
                    return
                }
                val parsedAmount = StoreConfig.normalizeDigits(transferredAmountRaw).toDoubleOrNull()
                if (parsedAmount == null || parsedAmount < total) {
                    onValidationError("المبلغ المحوّل يجب أن يكون ${total.toInt()} ج.م على الأقل")
                    return
                }
                validatedSender = normalizedPhone
                validatedAmount = parsedAmount
            }

            PaymentMethod.INSTAPAY -> {
                val normalizedSender = StoreConfig.normalizeDigits(payerPhone).trim()
                if (!StoreConfig.isValidInstaPaySender(normalizedSender)) {
                    onValidationError("أدخل رقم الموبايل أو حساب إنستاباي (مثل name@instapay) بشكل صحيح")
                    return
                }
                val parsedAmount = StoreConfig.normalizeDigits(transferredAmountRaw).toDoubleOrNull()
                if (parsedAmount == null || parsedAmount < total) {
                    onValidationError("المبلغ المحوّل يجب أن يكون ${total.toInt()} ج.م على الأقل")
                    return
                }
                validatedSender = normalizedSender
                validatedAmount = parsedAmount
            }

            PaymentMethod.CASH -> Unit
        }

        viewModelScope.launch {
            _isSubmittingOrder.value = true
            val result = repository.placeOrderAndClearCart(
                cartItems = cartItems,
                paymentMethod = paymentMethod,
                payerPhone = validatedSender,
                transferredAmount = validatedAmount,
                subtotal = subtotal,
                discount = promo.discountAmount,
                shippingFee = shippingFee,
                totalAmount = total,
                recipientName = recipientName.takeIf { hasPhysical },
                phone = normalizedContactPhone.takeIf { hasPhysical },
                shippingAddress = shippingAddress.takeIf { hasPhysical }
            )
            _isSubmittingOrder.value = false
            result.fold(
                onSuccess = { orderNumber ->
                    _promoCode.value = ""
                    emitMessage(
                        if (paymentMethod == PaymentMethod.CASH) {
                            "تم تأكيد الطلب $orderNumber بنجاح"
                        } else {
                            "تم استلام طلبك $orderNumber — لن يتم التنفيذ إلا بعد تأكيد استلام الدفع"
                        }
                    )
                    onSuccess(orderNumber)
                },
                onFailure = {
                    onValidationError("تعذر إرسال الطلب: ${it.localizedMessage ?: "تأكد من الاتصال وحاول مجدداً"}")
                }
            )
        }
    }

    fun cancelOrder(orderId: String) {
        if (!isSignedIn) return
        viewModelScope.launch {
            repository.cancelOrder(orderId)
                .onSuccess { emitMessage("تم إلغاء الطلب") }
                .onFailure { emitMessage("تعذر إلغاء الطلب") }
        }
    }

    fun adminConfirmPayment(order: StoreOrder) {
        viewModelScope.launch {
            repository.adminUpdateOrderStatus(
                targetUserId = order.userId,
                orderId = order.id,
                newStatus = OrderStatus.PROCESSING,
                paymentVerified = true
            ).fold(
                onSuccess = { emitMessage("تم تأكيد الدفع للطلب ${order.orderNumber} وبدأ التنفيذ") },
                onFailure = { emitMessage("تعذر تحديث حالة الطلب") }
            )
        }
    }

    fun adminCompleteOrder(order: StoreOrder) {
        viewModelScope.launch {
            repository.adminUpdateOrderStatus(
                targetUserId = order.userId,
                orderId = order.id,
                newStatus = OrderStatus.COMPLETED,
                paymentVerified = true
            ).fold(
                onSuccess = { emitMessage("تم تسليم وإكمال الطلب ${order.orderNumber}") },
                onFailure = { emitMessage("تعذر إكمال الطلب") }
            )
        }
    }

    fun adminCancelOrder(order: StoreOrder) {
        viewModelScope.launch {
            repository.adminUpdateOrderStatus(
                targetUserId = order.userId,
                orderId = order.id,
                newStatus = OrderStatus.CANCELLED,
                paymentVerified = order.paymentVerified
            ).fold(
                onSuccess = { emitMessage("تم إلغاء الطلب ${order.orderNumber}") },
                onFailure = { emitMessage("تعذر إلغاء الطلب") }
            )
        }
    }

    fun adminDeleteOrder(order: StoreOrder) {
        viewModelScope.launch {
            repository.adminDeleteOrder(order.userId, order.id).fold(
                onSuccess = { emitMessage("تم حذف الطلب ${order.orderNumber}") },
                onFailure = { emitMessage("تعذر حذف الطلب: ${it.localizedMessage ?: "خطأ"}") }
            )
        }
    }

    fun adminDeleteAllTestOrders(orders: List<StoreOrder>) {
        if (orders.isEmpty()) {
            emitMessage("لا توجد طلبات للحذف")
            return
        }
        viewModelScope.launch {
            repository.adminDeleteAllOrders(orders).fold(
                onSuccess = { count -> emitMessage("تم مسح $count طلب بنجاح") },
                onFailure = { emitMessage("تعذر مسح الطلبات: ${it.localizedMessage ?: "خطأ"}") }
            )
        }
    }

    fun submitWarrantyReplacementRequest(
        order: StoreOrder?,
        manualOrderNumber: String,
        product: ProductItem,
        customerPhone: String,
        issueDescription: String,
        noCutConfirmed: Boolean,
        noBreakConfirmed: Boolean,
        hasOriginalBoxConfirmed: Boolean,
        onError: (String) -> Unit,
        onSuccess: () -> Unit
    ) {
        if (!isSignedIn) {
            requestSignIn("سجّل دخولك بحساب Google لتقديم طلب استبدال بالضمان")
            onError("يجب تسجيل الدخول أولاً")
            return
        }
        if (_isSubmittingWarranty.value) return
        val orderNum = (order?.orderNumber?.takeIf { it.isNotBlank() } ?: manualOrderNumber).trim().uppercase()
        if (orderNum.length < 3) {
            onError("اختر الطلب أو أدخل رقم الطلب (3 أحرف على الأقل)")
            return
        }
        val purchaseMillis = order?.createdAt?.toDate()?.time
        if (purchaseMillis != null) {
            val ageMs = System.currentTimeMillis() - purchaseMillis
            val oneYearMs = 365L * 24L * 60L * 60L * 1000L
            if (ageMs > oneYearMs) {
                onError("انتهت مدة ضمان الاستبدال لهذا الطلب (مر أكثر من سنة على تاريخ الشراء)")
                return
            }
        }
        val normalizedPhone = StoreConfig.normalizeEgyptianPhone(customerPhone)
        if (!StoreConfig.isValidEgyptianMobile(normalizedPhone)) {
            onError("أدخل رقم موبايل للتواصل صحيح (11 رقم يبدأ بـ 01)")
            return
        }
        if (issueDescription.trim().length < 5) {
            onError("اشرح العطل أو سبب الاستبدال (5 أحرف على الأقل)")
            return
        }
        if (!noCutConfirmed || !noBreakConfirmed || !hasOriginalBoxConfirmed) {
            onError("يجب الموافقة على جميع شروط الضمان الثلاثة: لا يوجد قطع، لا يوجد كسر، الاحتفاظ بالعلبة")
            return
        }

        viewModelScope.launch {
            _isSubmittingWarranty.value = true
            val result = repository.createWarrantyReplacementRequest(
                orderId = order?.id,
                orderNumber = orderNum,
                purchaseTimestampMillis = purchaseMillis,
                productId = product.id,
                productTitle = product.titleAr,
                customerPhone = normalizedPhone,
                issueDescription = issueDescription,
                noCutConfirmed = noCutConfirmed,
                noBreakConfirmed = noBreakConfirmed,
                hasOriginalBoxConfirmed = hasOriginalBoxConfirmed
            )
            _isSubmittingWarranty.value = false
            result.fold(
                onSuccess = {
                    emitMessage("تم إرسال طلب الاستبدال بالضمان بنجاح — سيتم مراجعته قريباً")
                    onSuccess()
                },
                onFailure = {
                    onError("تعذر إرسال الطلب: ${it.localizedMessage ?: "حاول مجدداً"}")
                }
            )
        }
    }

    fun adminUpdateWarrantyStatus(
        request: WarrantyReplacementRequest,
        newStatus: ReplacementStatus,
        adminNote: String? = null
    ) {
        viewModelScope.launch {
            repository.adminUpdateWarrantyStatus(
                targetUserId = request.userId,
                requestId = request.id,
                newStatus = newStatus,
                adminNote = adminNote
            ).fold(
                onSuccess = { emitMessage("تم تحديث حالة طلب الضمان إلى: ${newStatus.labelAr}") },
                onFailure = { emitMessage("تعذر تحديث حالة طلب الضمان") }
            )
        }
    }

    fun openOrderTicket(
        order: StoreOrder,
        subject: String,
        initialMessage: String,
        customerName: String?,
        onOpened: (SupportTicket) -> Unit
    ) {
        if (!isSignedIn) {
            requestSignIn("سجّل دخولك لفتح تذكرة متابعة للطلب")
            return
        }
        if (_isSubmittingTicket.value) return
        if (subject.trim().length < 2 || initialMessage.trim().isEmpty()) {
            emitMessage("اكتب عنوان التذكرة ورسالتك للمطور")
            return
        }
        viewModelScope.launch {
            _isSubmittingTicket.value = true
            val result = repository.createOrderTicket(
                order = order,
                subject = subject,
                initialMessage = initialMessage,
                customerName = customerName
            )
            _isSubmittingTicket.value = false
            result.fold(
                onSuccess = { created ->
                    _activeTicket.value = created
                    emitMessage("تم فتح تذكرة للطلب ${order.orderNumber}")
                    onOpened(created)
                },
                onFailure = {
                    emitMessage("تعذر فتح التذكرة: ${it.localizedMessage ?: "حاول مجدداً"}")
                }
            )
        }
    }

    fun selectTicketForChat(ticket: SupportTicket, asAdmin: Boolean) {
        _activeTicket.value = ticket
        viewModelScope.launch {
            repository.markTicketRead(ticket, asAdmin)
        }
    }

    fun closeTicketChat() {
        _activeTicket.value = null
    }

    fun sendTicketReply(
        ticket: SupportTicket,
        body: String,
        asAdmin: Boolean,
        senderName: String?
    ) {
        if (body.trim().isEmpty()) return
        val role = if (asAdmin) TicketSenderRole.ADMIN else TicketSenderRole.CUSTOMER
        val name = if (asAdmin) "مطور 4R" else (senderName?.takeIf { it.isNotBlank() } ?: "عميل 4R")
        viewModelScope.launch {
            repository.sendTicketMessage(
                ticketOwnerUid = ticket.userId,
                ticketId = ticket.id,
                senderRole = role,
                senderName = name,
                body = body
            ).onFailure {
                emitMessage("تعذر إرسال الرسالة")
            }
        }
    }

    fun setTicketStatus(ticket: SupportTicket, newStatus: TicketStatus, asAdmin: Boolean) {
        viewModelScope.launch {
            repository.updateTicketStatus(
                ticketOwnerUid = ticket.userId,
                ticketId = ticket.id,
                newStatus = newStatus,
                lastMessage = ticket.lastMessage,
                asAdmin = asAdmin
            ).fold(
                onSuccess = {
                    _activeTicket.value = ticket.copy(status = newStatus.key)
                    emitMessage(
                        when (newStatus) {
                            TicketStatus.CLOSED -> "تم إغلاق التذكرة"
                            TicketStatus.OPEN -> "تمت إعادة فتح التذكرة"
                            TicketStatus.ANSWERED -> "تم تحديث حالة التذكرة"
                        }
                    )
                },
                onFailure = { emitMessage("تعذر تحديث حالة التذكرة") }
            )
        }
    }

    fun setupDeveloperCredentials(
        username: String,
        password: String,
        onError: (String) -> Unit,
        onSuccess: () -> Unit
    ) {
        if (username.trim().length < 2) {
            onError("اسم المستخدم يجب أن يكون حرفين على الأقل")
            return
        }
        if (password.length < 4) {
            onError("كلمة المرور يجب أن تكون 4 أحرف على الأقل")
            return
        }
        viewModelScope.launch {
            repository.saveDeveloperAuth(username, password).fold(
                onSuccess = {
                    _developerUnlocked.value = true
                    emitMessage("تم حفظ بيانات دخول برنامج المطور وفتحه بنجاح")
                    onSuccess()
                },
                onFailure = { onError(it.localizedMessage ?: "تعذر حفظ بيانات الدخول") }
            )
        }
    }

    fun unlockDeveloperStudio(
        username: String,
        password: String,
        onError: (String) -> Unit
    ) {
        val record = (developerAuthState.value as? UiState.Success)?.data
        if (record == null) {
            onError("لم يتم إعداد حساب المطور بعد")
            return
        }
        if (repository.verifyDeveloperCredentials(record, username, password)) {
            _developerUnlocked.value = true
            emitMessage("أهلاً بك في برنامج المطور 4R")
        } else {
            onError("اسم المستخدم أو كلمة المرور غير صحيحة")
        }
    }

    fun lockDeveloperStudio() {
        _developerUnlocked.value = false
    }

    fun saveLiveStoreSettings(settings: LiveStoreSettings, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            repository.saveStoreSettings(settings).fold(
                onSuccess = {
                    emitMessage("تم حفظ إعدادات الشحن والأصناف والدفع")
                    onDone()
                },
                onFailure = { emitMessage("تعذر حفظ الإعدادات: ${it.localizedMessage ?: "خطأ"}") }
            )
        }
    }

    fun saveCatalogItem(itemId: String, item: RemoteCatalogItem, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            repository.upsertCatalogItem(itemId, item).fold(
                onSuccess = {
                    emitMessage("تم حفظ التعديلات بنجاح")
                    onDone()
                },
                onFailure = { emitMessage("تعذر الحفظ: ${it.localizedMessage ?: "خطأ"}") }
            )
        }
    }

    fun deleteCatalogItem(itemId: String) {
        viewModelScope.launch {
            repository.deleteCatalogItem(itemId).fold(
                onSuccess = { emitMessage("تم الحذف بنجاح") },
                onFailure = { emitMessage("تعذر الحذف") }
            )
        }
    }

    fun savePromoCode(promoId: String, promo: StorePromoCode, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            repository.upsertStorePromo(promoId, promo).fold(
                onSuccess = {
                    emitMessage("تم حفظ كود الخصم ${promo.code.trim().uppercase()}")
                    onDone()
                },
                onFailure = { emitMessage("تعذر حفظ كود الخصم: ${it.localizedMessage ?: "خطأ"}") }
            )
        }
    }

    fun deletePromoCode(promoId: String) {
        viewModelScope.launch {
            repository.deleteStorePromo(promoId).fold(
                onSuccess = { emitMessage("تم حذف كود الخصم") },
                onFailure = { emitMessage("تعذر حذف كود الخصم") }
            )
        }
    }

    fun publishAnnouncement(
        announcementId: String,
        announcement: StoreAnnouncement,
        isEdit: Boolean,
        onDone: () -> Unit = {}
    ) {
        viewModelScope.launch {
            repository.upsertStoreAnnouncement(announcementId, announcement, isEdit).fold(
                onSuccess = {
                    emitMessage(if (isEdit) "تم تحديث الرسالة بنجاح" else "تم إرسال الرسالة للعملاء بنجاح")
                    onDone()
                },
                onFailure = { emitMessage("تعذر نشر الرسالة: ${it.localizedMessage ?: "خطأ"}") }
            )
        }
    }

    fun deleteAnnouncement(announcementId: String) {
        viewModelScope.launch {
            repository.deleteStoreAnnouncement(announcementId).fold(
                onSuccess = { emitMessage("تم حذف الرسالة") },
                onFailure = { emitMessage("تعذر حذف الرسالة") }
            )
        }
    }

    private fun emitMessage(message: String) {
        _snackbarMessages.tryEmit(message)
    }

    private companion object {
        const val TAG = "StoreVM"
        const val STOP_TIMEOUT_MILLIS = 5000L
    }
}
