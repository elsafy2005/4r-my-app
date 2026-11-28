package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AddShoppingCart
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.model.FlashOfferDeal
import com.example.data.model.GameTopUpTitle
import com.example.data.model.LiveStoreSettings
import com.example.data.model.ProductItem
import com.example.data.model.RemoteCatalogItem
import com.example.data.model.StoreAnnouncement
import com.example.data.model.StoreCategory
import com.example.data.model.StoreUiSlots
import com.example.ui.components.ProductAccessoryCard
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.StoreCatalogImage
import com.example.ui.components.categoryIconForKey
import com.example.ui.components.formatEgp
import com.example.ui.theme.AmberWarning
import com.example.ui.theme.CoralError
import com.example.ui.theme.EmeraldSuccess
import com.example.config.StoreConfig
import com.example.util.ArabicBidi

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeStoreScreen(
    userDisplayName: String?,
    isAdminUser: Boolean,
    searchQuery: String,
    selectedCategoryKey: String,
    storeSettings: LiveStoreSettings,
    accessories: List<ProductItem>,
    games: List<GameTopUpTitle>,
    flashOffers: List<FlashOfferDeal>,
    uiSlots: Map<String, RemoteCatalogItem>,
    activeAnnouncements: List<StoreAnnouncement>,
    unreadAnnouncementsCount: Int,
    favoriteIds: Set<String>,
    onSearchChange: (String) -> Unit,
    onSelectCategoryKey: (String) -> Unit,
    onToggleFavorite: (String, Boolean) -> Unit,
    onAddAccessoryToCart: (ProductItem, Int) -> Unit,
    onAddFlashOfferToCart: (FlashOfferDeal) -> Unit,
    onOpenAnnouncements: () -> Unit,
    onOpenGameTopUp: (String) -> Unit,
    onOpenWarrantyReplacement: (ProductItem?) -> Unit,
    onSecretOpenDeveloperStudio: () -> Unit
) {
    var selectedProduct by remember { mutableStateOf<ProductItem?>(null) }
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    LaunchedEffect(selectedProduct) {
        if (selectedProduct != null) {
            runCatching { textToolbar.hide() }
            focusManager.clearFocus(force = true)
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            runCatching { textToolbar.hide() }
        }
    }

    if (selectedProduct != null) {
        BackHandler { selectedProduct = null }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val columnCount = when {
            maxWidth >= 900.dp -> 4
            maxWidth >= 600.dp -> 3
            else -> 2
        }

        LazyColumn(
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
            modifier = Modifier.fillMaxSize()
        ) {
            item {
                StoreHeaderRow(
                    userDisplayName = userDisplayName,
                    isAdminUser = isAdminUser,
                    logoSlot = uiSlots[StoreUiSlots.STORE_LOGO],
                    unreadAnnouncementsCount = unreadAnnouncementsCount,
                    onOpenAnnouncements = onOpenAnnouncements,
                    onJumpToTopUp = { onOpenGameTopUp(games.firstOrNull()?.id ?: "pubg") },
                    onSecretTrigger = onSecretOpenDeveloperStudio
                )
            }

            if (!storeSettings.storeNoticeBanner.isNullOrBlank()) {
                item {
                    Surface(
                        color = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.7f),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Filled.Bolt,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.secondary,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = ArabicBidi.formatMixed(storeSettings.storeNoticeBanner.orEmpty()),
                                style = MaterialTheme.typography.labelLarge,
                                color = MaterialTheme.colorScheme.onSecondaryContainer
                            )
                        }
                    }
                }
            }

            val topAnnouncement = activeAnnouncements.firstOrNull { it.pinned } ?: activeAnnouncements.firstOrNull()
            if (topAnnouncement != null) {
                item {
                    Surface(
                        color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .clickable(onClick = onOpenAnnouncements)
                            .testTag("home_announcement_strip")
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Filled.Campaign,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(20.dp)
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = ArabicBidi.formatMixed(topAnnouncement.titleAr),
                                    style = MaterialTheme.typography.titleSmall,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = ArabicBidi.formatMixed(topAnnouncement.bodyAr),
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Text(
                                text = "عرض الكل",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                    }
                }
            }

            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = onSearchChange,
                    placeholder = {
                        Text(
                            text = "ابحث عن شاحن، سماعة، جراب، أو شدات ببجي...",
                            style = MaterialTheme.typography.bodyMedium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    },
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Filled.Search,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary
                        )
                    },
                    trailingIcon = {
                        AnimatedVisibility(visible = searchQuery.isNotEmpty()) {
                            IconButton(
                                onClick = { onSearchChange("") },
                                modifier = Modifier.testTag("clear_search_button")
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.Close,
                                    contentDescription = stringResource(id = R.string.cd_clear_search)
                                )
                            }
                        }
                    },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedContainerColor = MaterialTheme.colorScheme.surfaceContainer,
                        unfocusedContainerColor = MaterialTheme.colorScheme.surfaceContainer,
                        focusedBorderColor = MaterialTheme.colorScheme.primary,
                        unfocusedBorderColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.4f)
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("store_search_input")
                )
            }

            if (searchQuery.isBlank() && selectedCategoryKey == StoreCategory.ALL.key) {
                item {
                    HeroShowcaseCard(
                        freeShippingThresholdEgp = storeSettings.freeShippingThresholdEgp,
                        heroSlot = uiSlots[StoreUiSlots.HERO_BANNER],
                        onExploreAccessories = { onSelectCategoryKey(StoreCategory.CHARGERS.key) },
                        onExploreTopUp = { onOpenGameTopUp(games.firstOrNull()?.id ?: "pubg") }
                    )
                }

                item {
                    QuickDivisionSplitRow(
                        accessoriesSlot = uiSlots[StoreUiSlots.ACCESSORIES_BANNER],
                        gamingSlot = uiSlots[StoreUiSlots.GAMING_BANNER],
                        onAccessoriesClick = { onSelectCategoryKey(StoreCategory.GAMING_GEAR.key) },
                        onGamingClick = { onOpenGameTopUp(games.firstOrNull()?.id ?: "pubg") }
                    )
                }
            }

            item {
                val filterEntries = remember(storeSettings) {
                    storeSettings.allStoreFilterEntries()
                }
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    items(filterEntries, key = { it.first }) { (key, label) ->
                        val isSelected = selectedCategoryKey == key
                        FilterChip(
                            selected = isSelected,
                            onClick = { onSelectCategoryKey(key) },
                            label = {
                                Text(
                                    text = label,
                                    style = MaterialTheme.typography.labelLarge
                                )
                            },
                            leadingIcon = {
                                Icon(
                                    imageVector = categoryIconForKey(key),
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp)
                                )
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = MaterialTheme.colorScheme.primary,
                                selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                                selectedLeadingIconColor = MaterialTheme.colorScheme.onPrimary
                            ),
                            modifier = Modifier.testTag("category_chip_$key")
                        )
                    }
                }
            }

            if (flashOffers.isNotEmpty() && selectedCategoryKey != StoreCategory.GAME_TOPUP.key) {
                item {
                    SectionTitleRow(
                        title = "العروض والخصومات الفورية 🔥",
                        subtitle = "خصومات حصرية لفترة محدودة"
                    )
                }
                item {
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        items(flashOffers, key = { it.id }) { deal ->
                            FlashOfferQuickCard(
                                deal = deal,
                                onAddToCart = { onAddFlashOfferToCart(deal) }
                            )
                        }
                    }
                }
            }

            if (games.isNotEmpty()) {
                item {
                    SectionTitleRow(
                        title = "شحن الألعاب الفوري",
                        subtitle = "استلم شداتك وجواهرك خلال ثوانٍ",
                        actionText = "عرض الكل",
                        onAction = { onOpenGameTopUp(games.first().id) }
                    )
                }

                item {
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        items(games, key = { it.id }) { game ->
                            GameQuickCard(
                                game = game,
                                onClick = { onOpenGameTopUp(game.id) }
                            )
                        }
                    }
                }
            }

            if (selectedCategoryKey != StoreCategory.GAME_TOPUP.key) {
                if (selectedCategoryKey == StoreCategory.WARRANTY.key) {
                    item {
                        Surface(
                            color = EmeraldSuccess.copy(alpha = 0.12f),
                            shape = RoundedCornerShape(18.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("home_warranty_banner")
                        ) {
                            Column(
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.padding(14.dp)
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Filled.VerifiedUser,
                                        contentDescription = null,
                                        tint = EmeraldSuccess,
                                        modifier = Modifier.size(22.dp)
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = "منتجات بضمان استبدال لمدة سنة كاملة",
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                                Text(
                                    text = "شروط الاستبدال خلال سنة: عدم وجود أي قطع في المنتج أو الأسلاك، عدم وجود كسر، والاحتفاظ بالعلبة الأصلية.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Button(
                                    onClick = { onOpenWarrantyReplacement(null) },
                                    shape = RoundedCornerShape(12.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldSuccess),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("home_warranty_request_button")
                                ) {
                                    Icon(Icons.Filled.VerifiedUser, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text("طلب استبدال بالضمان (خلال سنة)")
                                }
                            }
                        }
                    }
                }

                item {
                    SectionTitleRow(
                        title = if (selectedCategoryKey == StoreCategory.ALL.key) {
                            "إكسسوارات الموبايل المختارة"
                        } else {
                            storeSettings.labelForCategoryKey(selectedCategoryKey)
                        },
                        subtitle = "${accessories.size} منتج متاح للتوصيل السريع"
                    )
                }

                if (accessories.isEmpty()) {
                    item {
                        if (selectedCategoryKey == StoreCategory.WARRANTY.key) {
                            Surface(
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                shape = RoundedCornerShape(18.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(8.dp),
                                    modifier = Modifier.padding(20.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.VerifiedUser,
                                        contentDescription = null,
                                        tint = EmeraldSuccess,
                                        modifier = Modifier.size(36.dp)
                                    )
                                    Text(
                                        text = "لا توجد منتجات ضمان مضافة حالياً",
                                        style = MaterialTheme.typography.titleMedium
                                    )
                                    Text(
                                        text = "تظهر هنا فقط المنتجات المحددة التي يضيفها المطور بضمان سنة.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    Button(
                                        onClick = { onSelectCategoryKey(StoreCategory.ALL.key) },
                                        shape = RoundedCornerShape(12.dp)
                                    ) {
                                        Text("عرض كل المنتجات")
                                    }
                                }
                            }
                        } else {
                            EmptySearchPlaceholder(onReset = {
                                onSearchChange("")
                                onSelectCategoryKey(StoreCategory.ALL.key)
                            })
                        }
                    }
                } else {
                    val rows = accessories.chunked(columnCount)
                    items(rows) { rowItems ->
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            rowItems.forEach { product ->
                                ProductAccessoryCard(
                                    product = product,
                                    isFavorite = favoriteIds.contains(product.id),
                                    onToggleFavorite = {
                                        onToggleFavorite(product.id, favoriteIds.contains(product.id))
                                    },
                                    onAddToCart = { onAddAccessoryToCart(product, 1) },
                                    onClick = { selectedProduct = product },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            repeat(columnCount - rowItems.size) {
                                Spacer(modifier = Modifier.weight(1f))
                            }
                        }
                    }
                }
            }

            item { Spacer(modifier = Modifier.height(16.dp)) }
        }
    }

    selectedProduct?.let { product ->
        ProductDetailSheet(
            product = product,
            categoryLabel = storeSettings.labelForCategoryKey(product.categoryKey),
            isFavorite = favoriteIds.contains(product.id),
            onDismiss = { selectedProduct = null },
            onToggleFavorite = { onToggleFavorite(product.id, favoriteIds.contains(product.id)) },
            onAddToCart = { qty ->
                onAddAccessoryToCart(product, qty)
                selectedProduct = null
            },
            onOpenWarrantyReplacement = { prod ->
                selectedProduct = null
                onOpenWarrantyReplacement(prod)
            }
        )
    }
}

@Composable
private fun StoreHeaderRow(
    userDisplayName: String?,
    isAdminUser: Boolean,
    logoSlot: RemoteCatalogItem?,
    unreadAnnouncementsCount: Int,
    onOpenAnnouncements: () -> Unit,
    onJumpToTopUp: () -> Unit,
    onSecretTrigger: () -> Unit
) {
    var tapCount by remember { mutableIntStateOf(0) }
    var lastTapMs by remember { mutableLongStateOf(0L) }

    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier.fillMaxWidth()
    ) {
        if (!logoSlot?.imageData.isNullOrBlank()) {
            Box(
                modifier = Modifier
                    .size(42.dp)
                    .clip(CircleShape)
            ) {
                StoreCatalogImage(
                    imageData = logoSlot?.imageData,
                    imageRes = null,
                    fallbackIcon = Icons.Filled.Storefront,
                    accentColor = MaterialTheme.colorScheme.primary,
                    contentDescription = "شعار متجر 4R",
                    iconSize = 20.dp,
                    modifier = Modifier.fillMaxSize()
                )
            }
            Spacer(modifier = Modifier.width(10.dp))
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .clickable(
                    enabled = isAdminUser,
                    onClick = {
                        val now = System.currentTimeMillis()
                        tapCount = if (now - lastTapMs <= 2200L) tapCount + 1 else 1
                        lastTapMs = now
                        if (tapCount >= 5) {
                            tapCount = 0
                            onSecretTrigger()
                        }
                    }
                )
        ) {
            val firstName = userDisplayName?.trim()?.split(" ")?.firstOrNull().orEmpty()
            val headerTitle = if (firstName.isNotEmpty()) {
                "أهلاً، ${ArabicBidi.autoIsolate(firstName)}"
            } else {
                logoSlot?.titleAr?.takeIf { it.isNotBlank() }
                    ?: "أهلاً بك في ${ArabicBidi.ltr(StoreConfig.STORE_NAME)}"
            }
            val headerSubtitle = logoSlot?.subtitleAr?.takeIf { it.isNotBlank() }
                ?: "إكسسوارات أصلية وشحن ألعاب بأفضل الأسعار"
            Text(
                text = ArabicBidi.formatMixed(headerTitle),
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = ArabicBidi.formatMixed(headerSubtitle),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }

        IconButton(
            onClick = onOpenAnnouncements,
            modifier = Modifier.testTag("home_notifications_button")
        ) {
            if (unreadAnnouncementsCount > 0) {
                BadgedBox(
                    badge = {
                        Badge { Text("$unreadAnnouncementsCount") }
                    }
                ) {
                    Icon(
                        imageVector = Icons.Filled.Notifications,
                        contentDescription = "إشعارات ورسائل المتجر",
                        tint = MaterialTheme.colorScheme.primary
                    )
                }
            } else {
                Icon(
                    imageVector = Icons.Filled.Notifications,
                    contentDescription = "إشعارات ورسائل المتجر",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        Surface(
            color = MaterialTheme.colorScheme.secondaryContainer,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .clip(RoundedCornerShape(14.dp))
                .clickable(onClick = onJumpToTopUp)
                .testTag("header_quick_topup")
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
            ) {
                Icon(
                    imageVector = Icons.Filled.Bolt,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSecondaryContainer,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = "شحن فوري",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSecondaryContainer
                )
            }
        }
    }
}

@Composable
private fun HeroShowcaseCard(
    freeShippingThresholdEgp: Double,
    heroSlot: RemoteCatalogItem?,
    onExploreAccessories: () -> Unit,
    onExploreTopUp: () -> Unit
) {
    val badgeText = ArabicBidi.formatMixed(
        heroSlot?.badgeAr?.takeIf { it.isNotBlank() }
            ?: "كود ${ArabicBidi.ltr("4R10")} لخصم 10% • فودافون كاش & إنستاباي"
    )
    val titleText = ArabicBidi.formatMixed(
        heroSlot?.titleAr?.takeIf { it.isNotBlank() }
            ?: "متجر التقنية والألعاب المتكامل"
    )
    val subtitleText = ArabicBidi.formatMixed(
        heroSlot?.subtitleAr?.takeIf { it.isNotBlank() }
            ?: "شحن مجاني للإكسسوارات فوق ${formatEgp(freeShippingThresholdEgp)}"
    )

    Card(
        shape = RoundedCornerShape(24.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Box(modifier = Modifier.height(190.dp)) {
            StoreCatalogImage(
                imageData = heroSlot?.imageData,
                imageRes = R.drawable.img_hero_banner,
                fallbackIcon = Icons.Filled.Storefront,
                accentColor = MaterialTheme.colorScheme.primary,
                contentDescription = stringResource(id = R.string.cd_hero_banner),
                modifier = Modifier.fillMaxSize()
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.horizontalGradient(
                            colors = listOf(
                                Color(0x440B1120),
                                Color(0x990B1120),
                                Color(0xEE0B1120)
                            )
                        )
                    )
            )
            Column(
                verticalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier
                    .fillMaxSize()
                    .padding(18.dp)
            ) {
                Surface(
                    color = MaterialTheme.colorScheme.secondary,
                    shape = RoundedCornerShape(50.dp)
                ) {
                    Text(
                        text = badgeText,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSecondary,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    )
                }

                Column {
                    Text(
                        text = titleText,
                        style = MaterialTheme.typography.titleLarge,
                        color = Color.White,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = subtitleText,
                        style = MaterialTheme.typography.bodySmall,
                        color = Color.White.copy(alpha = 0.85f)
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = onExploreTopUp,
                            shape = RoundedCornerShape(12.dp),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                            modifier = Modifier.testTag("hero_topup_cta")
                        ) {
                            Text("اشحن لعبتك", style = MaterialTheme.typography.labelMedium)
                        }
                        Surface(
                            color = Color.White.copy(alpha = 0.16f),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .clip(RoundedCornerShape(12.dp))
                                .clickable(onClick = onExploreAccessories)
                                .testTag("hero_accessories_cta")
                        ) {
                            Text(
                                text = "تصفح الشواحن",
                                style = MaterialTheme.typography.labelMedium,
                                color = Color.White,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun QuickDivisionSplitRow(
    accessoriesSlot: RemoteCatalogItem?,
    gamingSlot: RemoteCatalogItem?,
    onAccessoriesClick: () -> Unit,
    onGamingClick: () -> Unit
) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        DivisionBannerCard(
            imageData = accessoriesSlot?.imageData,
            imageRes = R.drawable.img_accessories_showcase,
            contentDescription = stringResource(id = R.string.cd_accessories_banner),
            title = accessoriesSlot?.titleAr?.takeIf { it.isNotBlank() } ?: "إكسسوارات الموبايل",
            subtitle = accessoriesSlot?.subtitleAr?.takeIf { it.isNotBlank() } ?: "شواحن، سماعات، تبريد",
            onClick = onAccessoriesClick,
            modifier = Modifier
                .weight(1f)
                .testTag("division_accessories_card")
        )
        DivisionBannerCard(
            imageData = gamingSlot?.imageData,
            imageRes = R.drawable.img_gaming_topup,
            contentDescription = stringResource(id = R.string.cd_gaming_banner),
            title = gamingSlot?.titleAr?.takeIf { it.isNotBlank() } ?: "شحن الألعاب",
            subtitle = gamingSlot?.subtitleAr?.takeIf { it.isNotBlank() } ?: "UC • Diamonds • PSN",
            onClick = onGamingClick,
            modifier = Modifier
                .weight(1f)
                .testTag("division_gaming_card")
        )
    }
}

@Composable
private fun DivisionBannerCard(
    imageData: String?,
    imageRes: Int,
    contentDescription: String,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        shape = RoundedCornerShape(18.dp),
        modifier = modifier
            .height(106.dp)
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
    ) {
        Box(modifier = Modifier.fillMaxSize()) {
            StoreCatalogImage(
                imageData = imageData,
                imageRes = imageRes,
                fallbackIcon = Icons.Filled.Storefront,
                accentColor = MaterialTheme.colorScheme.primary,
                contentDescription = contentDescription,
                modifier = Modifier.fillMaxSize()
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            colors = listOf(Color(0x330A101F), Color(0xDF0A101F))
                        )
                    )
            )
            Column(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(12.dp)
            ) {
                Text(
                    text = ArabicBidi.formatMixed(title),
                    style = MaterialTheme.typography.titleSmall,
                    color = Color.White,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = ArabicBidi.formatMixed(subtitle),
                    style = MaterialTheme.typography.labelSmall,
                    color = Color.White.copy(alpha = 0.85f)
                )
            }
        }
    }
}

@Composable
private fun FlashOfferQuickCard(
    deal: FlashOfferDeal,
    onAddToCart: () -> Unit
) {
    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier
            .width(214.dp)
            .testTag("flash_offer_card_${deal.id}")
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.padding(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(98.dp)
                    .clip(RoundedCornerShape(12.dp))
            ) {
                StoreCatalogImage(
                    imageData = deal.imageData,
                    imageRes = deal.imageRes,
                    fallbackIcon = Icons.Filled.LocalOffer,
                    accentColor = deal.accentColor,
                    contentDescription = deal.titleAr,
                    iconSize = 32.dp,
                    modifier = Modifier.fillMaxSize()
                )
                if (deal.discountPercent > 0 || !deal.badgeAr.isNullOrBlank()) {
                    Surface(
                        color = CoralError,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .padding(6.dp)
                    ) {
                        Text(
                            text = if (deal.discountPercent > 0) "خصم ${deal.discountPercent}%" else deal.badgeAr.orEmpty(),
                            style = MaterialTheme.typography.labelSmall,
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }
            }

            Text(
                text = ArabicBidi.formatMixed(deal.titleAr),
                style = MaterialTheme.typography.titleSmall,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = ArabicBidi.formatMixed(deal.subtitleAr),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = formatEgp(deal.priceEgp),
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold
                )
                deal.originalPriceEgp?.let { orig ->
                    if (orig > deal.priceEgp) {
                        Text(
                            text = formatEgp(orig),
                            style = MaterialTheme.typography.bodySmall.copy(
                                textDecoration = TextDecoration.LineThrough
                            ),
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            Button(
                onClick = onAddToCart,
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Icon(Icons.Filled.AddShoppingCart, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("أضف العرض", style = MaterialTheme.typography.labelMedium)
            }
        }
    }
}

@Composable
private fun SectionTitleRow(
    title: String,
    subtitle: String,
    actionText: String? = null,
    onAction: (() -> Unit)? = null
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (actionText != null && onAction != null) {
            Text(
                text = actionText,
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier
                    .clip(RoundedCornerShape(8.dp))
                    .clickable(onClick = onAction)
                    .padding(horizontal = 8.dp, vertical = 6.dp)
            )
        }
    }
}

@Composable
private fun GameQuickCard(
    game: GameTopUpTitle,
    onClick: () -> Unit
) {
    val lowestPrice = game.packages.minOfOrNull { it.priceEgp } ?: 0.0
    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier
            .width(164.dp)
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
            .testTag("quick_game_card_${game.id}")
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(86.dp)
                    .clip(RoundedCornerShape(12.dp))
            ) {
                StoreCatalogImage(
                    imageData = game.imageData,
                    imageRes = game.imageRes,
                    fallbackIcon = Icons.Filled.SportsEsports,
                    accentColor = game.accentColor,
                    contentDescription = game.nameAr,
                    iconSize = 32.dp,
                    modifier = Modifier.fillMaxSize()
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = ArabicBidi.formatMixed(game.nameAr),
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = ArabicBidi.formatMixed(game.currencyNameAr),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = if (lowestPrice > 0) "تبدأ من ${formatEgp(lowestPrice)}" else "شحن فوري",
                style = MaterialTheme.typography.labelMedium,
                color = game.accentColor
            )
        }
    }
}

@Composable
private fun EmptySearchPlaceholder(onReset: () -> Unit) {
    Surface(
        color = MaterialTheme.colorScheme.surfaceContainer,
        shape = RoundedCornerShape(20.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.padding(24.dp)
        ) {
            Icon(
                imageVector = Icons.Filled.Search,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(42.dp)
            )
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "لم نجد منتجات مطابقة لبحثك",
                style = MaterialTheme.typography.titleMedium
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "جرب البحث باسم آخر أو عرض جميع الأقسام",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(modifier = Modifier.height(12.dp))
            Button(onClick = onReset, shape = RoundedCornerShape(12.dp)) {
                Text("عرض كل المنتجات")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ProductDetailSheet(
    product: ProductItem,
    categoryLabel: String,
    isFavorite: Boolean,
    onDismiss: () -> Unit,
    onToggleFavorite: () -> Unit,
    onAddToCart: (Int) -> Unit,
    onOpenWarrantyReplacement: (ProductItem) -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var quantity by remember(product.id) { mutableIntStateOf(1) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        ProvideSafeTextToolbar {
            Column(
                verticalArrangement = Arrangement.spacedBy(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp)
            ) {
                if (!product.imageData.isNullOrBlank() || product.imageRes != null) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(156.dp)
                            .clip(RoundedCornerShape(18.dp))
                    ) {
                        StoreCatalogImage(
                            imageData = product.imageData,
                            imageRes = product.imageRes,
                            fallbackIcon = categoryIconForKey(product.categoryKey),
                            accentColor = product.accentColor,
                            contentDescription = product.titleAr,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.weight(1f)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(56.dp)
                                .clip(RoundedCornerShape(16.dp))
                        ) {
                            StoreCatalogImage(
                                imageData = product.imageData,
                                imageRes = product.imageRes,
                                fallbackIcon = categoryIconForKey(product.categoryKey),
                                accentColor = product.accentColor,
                                contentDescription = null,
                                iconSize = 28.dp,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                        Spacer(modifier = Modifier.width(12.dp))
                        Column {
                            Text(
                                text = ArabicBidi.formatMixed(product.titleAr),
                                style = MaterialTheme.typography.titleLarge
                            )
                            Text(
                                text = ArabicBidi.formatMixed(categoryLabel),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                    }
                    IconButton(onClick = onToggleFavorite) {
                        Icon(
                            imageVector = if (isFavorite) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder,
                            contentDescription = stringResource(id = R.string.cd_favorite_button),
                            tint = if (isFavorite) CoralError else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = formatEgp(product.priceEgp),
                        style = MaterialTheme.typography.headlineSmall,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.Bold
                    )
                    if (product.originalPriceEgp != null) {
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = formatEgp(product.originalPriceEgp),
                            style = MaterialTheme.typography.bodyMedium.copy(
                                textDecoration = TextDecoration.LineThrough
                            ),
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Spacer(modifier = Modifier.weight(1f))
                    Icon(
                        imageVector = Icons.Filled.Star,
                        contentDescription = null,
                        tint = AmberWarning,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "${product.rating} تقييم ممتاز",
                        style = MaterialTheme.typography.labelMedium
                    )
                }

                Text(
                    text = ArabicBidi.formatMixed(product.descriptionAr),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    product.specs.forEach { spec ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Filled.CheckCircle,
                                contentDescription = null,
                                tint = EmeraldSuccess,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = ArabicBidi.formatMixed(spec),
                                style = MaterialTheme.typography.bodyMedium
                            )
                        }
                    }
                }

                if (product.hasOneYearWarranty) {
                    Surface(
                        color = EmeraldSuccess.copy(alpha = 0.12f),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(12.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = Icons.Filled.VerifiedUser,
                                    contentDescription = null,
                                    tint = EmeraldSuccess,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = "يشمل ضمان استبدال لمدة سنة",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = EmeraldSuccess,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                            Text(
                                text = "الشروط: عدم وجود قطع أو كسر في المنتج والاحتفاظ بالعلبة الأصلية.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            OutlinedButton(
                                onClick = { onOpenWarrantyReplacement(product) },
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("detail_warranty_replace_button")
                            ) {
                                Text("تقديم طلب استبدال بالضمان", color = EmeraldSuccess)
                            }
                        }
                    }
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            IconButton(onClick = { if (quantity > 1) quantity-- }) {
                                Icon(
                                    imageVector = Icons.Filled.Remove,
                                    contentDescription = stringResource(id = R.string.cd_decrease_qty)
                                )
                            }
                            Text(
                                text = "$quantity",
                                style = MaterialTheme.typography.titleMedium,
                                modifier = Modifier.padding(horizontal = 8.dp)
                            )
                            IconButton(onClick = { if (quantity < 10) quantity++ }) {
                                Icon(
                                    imageVector = Icons.Filled.Add,
                                    contentDescription = stringResource(id = R.string.cd_increase_qty)
                                )
                            }
                        }
                    }

                    Button(
                        onClick = { onAddToCart(quantity) },
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MaterialTheme.colorScheme.primary,
                            contentColor = MaterialTheme.colorScheme.onPrimary
                        ),
                        modifier = Modifier
                            .weight(1f)
                            .height(52.dp)
                            .testTag("detail_add_to_cart_button")
                    ) {
                        Icon(
                            imageVector = Icons.Filled.AddShoppingCart,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "إضافة (${formatEgp(product.priceEgp * quantity)})",
                            style = MaterialTheme.typography.titleSmall
                        )
                    }
                }
            }
        }
    }
}
