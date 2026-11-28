package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.HourglassTop
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.SupportAgent
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.model.GameTopUpTitle
import com.example.data.model.OrderStatus
import com.example.data.model.PaymentMethod
import com.example.data.model.ProductItem
import com.example.data.model.SavedGameAccount
import com.example.data.model.StoreOrder
import com.example.data.model.SupportTicket
import com.example.data.model.TicketStatus
import com.example.data.model.WarrantyReplacementRequest
import com.example.ui.components.OrderStatusChip
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.StoreShimmerSkeletonList
import com.example.ui.components.formatEgp
import com.example.ui.theme.AmberWarning
import com.example.ui.theme.CoralError
import com.example.ui.theme.EmeraldSuccess
import com.example.ui.viewmodel.UiState
import com.example.util.ArabicBidi
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun OrdersProfileScreen(
    isSignedIn: Boolean,
    isOnline: Boolean,
    onRetryOnline: () -> Boolean,
    userName: String?,
    userEmail: String?,
    isAdminUser: Boolean,
    ordersState: UiState<List<StoreOrder>>,
    userTicketsState: UiState<List<SupportTicket>>,
    userWarrantyRequestsState: UiState<List<WarrantyReplacementRequest>>,
    warrantyEligibleProducts: List<ProductItem>,
    allAccessories: List<ProductItem>,
    allGames: List<GameTopUpTitle>,
    savedAccountsState: UiState<List<SavedGameAccount>>,
    favoriteIdsState: UiState<Set<String>>,
    onRequestSignIn: () -> Unit,
    onCancelOrder: (String) -> Unit,
    onOpenCreateTicket: (StoreOrder) -> Unit,
    onOpenTicketChat: (SupportTicket) -> Unit,
    onOpenWarrantyReplacement: () -> Unit,
    onOpenDeveloperStudio: () -> Unit,
    onSaveAccount: (GameTopUpTitle, String, String?, String?) -> Unit,
    onDeleteAccount: (String) -> Unit,
    onQuickAddFavorite: (ProductItem) -> Unit,
    onOpenGameTopUp: (String) -> Unit,
    onSignOut: () -> Unit
) {
    if (!isSignedIn) {
        GuestOrdersProfileCard(onRequestSignIn = onRequestSignIn)
        return
    }

    var showAddAccountDialog by remember { mutableStateOf(false) }

    val userTickets = remember(userTicketsState) {
        (userTicketsState as? UiState.Success)?.data.orEmpty()
    }
    val ticketsByOrderId = remember(userTickets) {
        userTickets.groupBy { it.orderId }.mapValues { it.value.firstOrNull() }
    }
    val accessoryMap = remember(allAccessories) {
        allAccessories.associateBy { it.id }
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            ProfileHeaderCard(
                userName = userName,
                userEmail = userEmail,
                isAdminUser = isAdminUser,
                onSecretOpenDeveloperStudio = onOpenDeveloperStudio,
                onSignOut = onSignOut
            )
        }

        if (userTickets.isNotEmpty()) {
            item {
                Text(
                    text = "تذاكر الدعم الفني (${userTickets.size})",
                    style = MaterialTheme.typography.titleLarge
                )
            }
            item {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(userTickets, key = { it.id }) { ticket ->
                        CustomerTicketMiniCard(
                            ticket = ticket,
                            onClick = { onOpenTicketChat(ticket) }
                        )
                    }
                }
            }
        }

        item {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = "معرفات الألعاب المحفوظة",
                    style = MaterialTheme.typography.titleLarge
                )
                TextButton(
                    onClick = { showAddAccountDialog = true },
                    modifier = Modifier.testTag("add_saved_account_button")
                ) {
                    Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(ArabicBidi.formatMixed("إضافة ID"))
                }
            }
        }

        item {
            when (savedAccountsState) {
                UiState.Loading -> CircularProgressIndicator(modifier = Modifier.size(24.dp))
                is UiState.Error -> Text(
                    text = savedAccountsState.message,
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall
                )
                is UiState.Success -> {
                    val accounts = savedAccountsState.data
                    if (accounts.isEmpty()) {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainer,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = "احفظ معرّف اللاعب الخاص بك في ببجي أو فري فاير لتسريع الشحن بضغطة واحدة.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(14.dp)
                            )
                        }
                    } else {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            items(accounts, key = { it.id }) { account ->
                                SavedAccountCard(
                                    account = account,
                                    onUseForTopUp = { onOpenGameTopUp(account.gameId) },
                                    onDelete = { onDeleteAccount(account.id) }
                                )
                            }
                        }
                    }
                }
            }
        }

        if (favoriteIdsState is UiState.Success && favoriteIdsState.data.isNotEmpty()) {
            val favProducts = favoriteIdsState.data.mapNotNull { accessoryMap[it] }
            if (favProducts.isNotEmpty()) {
                item {
                    Text(
                        text = "المفضلة (${favProducts.size})",
                        style = MaterialTheme.typography.titleLarge
                    )
                }
                item {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        items(favProducts, key = { it.id }) { product ->
                            Surface(
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier
                                    .width(210.dp)
                                    .clip(RoundedCornerShape(16.dp))
                                    .clickable { onQuickAddFavorite(product) }
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.padding(12.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.Favorite,
                                        contentDescription = null,
                                        tint = CoralError,
                                        modifier = Modifier.size(20.dp)
                                    )
                                    Spacer(modifier = Modifier.width(10.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = product.titleAr,
                                            style = MaterialTheme.typography.titleSmall,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Text(
                                            text = "${formatEgp(product.priceEgp)} • اضغط للإضافة",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        val warrantyRequests = (userWarrantyRequestsState as? UiState.Success)?.data.orEmpty()
        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(1.dp, EmeraldSuccess.copy(alpha = 0.35f)),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("warranty_replacement_section")
            ) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(16.dp)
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
                            text = "خانة الاستبدال بالضمان (خلال سنة)",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Text(
                        text = "يشمل المنتجات المحددة بالضمان فقط، بشرط عدم وجود قطع أو كسر والاحتفاظ بالعلبة الأصلية.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Button(
                        onClick = onOpenWarrantyReplacement,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("open_warranty_request_button")
                    ) {
                        Icon(Icons.Filled.VerifiedUser, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (warrantyEligibleProducts.isNotEmpty()) {
                                "تقديم طلب استبدال جديد (${warrantyEligibleProducts.size} منتج بضمان)"
                            } else {
                                "تقديم طلب استبدال بالضمان"
                            }
                        )
                    }
                }
            }
        }

        if (warrantyRequests.isNotEmpty()) {
            items(warrantyRequests, key = { "wr_${it.id}" }) { req ->
                CustomerWarrantyRequestCard(request = req)
            }
        }

        item {
            Text(
                text = "سجل طلباتي",
                style = MaterialTheme.typography.titleLarge
            )
        }

        when (ordersState) {
            UiState.Loading -> {
                item {
                    StoreShimmerSkeletonList(
                        cardCount = 2,
                        isOffline = !isOnline,
                        onRetry = { onRetryOnline() }
                    )
                }
            }

            is UiState.Error -> {
                item {
                    Text(
                        text = ordersState.message,
                        color = MaterialTheme.colorScheme.error,
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            }

            is UiState.Success -> {
                val orders = ordersState.data
                if (orders.isEmpty()) {
                    item {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainer,
                            shape = RoundedCornerShape(18.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.padding(24.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Filled.ReceiptLong,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(38.dp)
                                )
                                Spacer(modifier = Modifier.height(8.dp))
                                Text(
                                    text = "لا توجد طلبات سابقة حتى الآن",
                                    style = MaterialTheme.typography.titleMedium
                                )
                                Text(
                                    text = "ستظهر جميع طلبات الإكسسوارات وشحن الألعاب هنا لمتابعتها.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                } else {
                    items(orders, key = { it.id }) { order ->
                        val linkedTicket = ticketsByOrderId[order.id]
                        OrderHistoryCard(
                            order = order,
                            linkedTicket = linkedTicket,
                            onCancel = { onCancelOrder(order.id) },
                            onOpenTicket = {
                                if (linkedTicket != null) {
                                    onOpenTicketChat(linkedTicket)
                                } else {
                                    onOpenCreateTicket(order)
                                }
                            }
                        )
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(16.dp)) }
    }

    if (showAddAccountDialog && allGames.isNotEmpty()) {
        AddSavedAccountDialog(
            games = allGames,
            onDismiss = { showAddAccountDialog = false },
            onConfirm = { game, id, zone, nick ->
                onSaveAccount(game, id, zone, nick)
                showAddAccountDialog = false
            }
        )
    }
}

@Composable
private fun GuestOrdersProfileCard(
    onRequestSignIn: () -> Unit
) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp)
    ) {
        Surface(
            color = MaterialTheme.colorScheme.surfaceContainer,
            shape = RoundedCornerShape(24.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.padding(24.dp)
            ) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .size(72.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primaryContainer)
                ) {
                    Icon(
                        imageVector = Icons.Filled.Storefront,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onPrimaryContainer,
                        modifier = Modifier.size(36.dp)
                    )
                }
                Text(
                    text = ArabicBidi.formatMixed("سجّل دخولك لحساب 4R"),
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = ArabicBidi.formatMixed(
                        "يمكنك التصفح وإضافة المنتجات للسلة كزائر، وعند التسجيل بحساب Google ستتمكن من إتمام الطلبات ومتابعة الشحن وتذاكر الدعم وحفظ معرفات الألعاب."
                    ),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(4.dp))
                Button(
                    onClick = onRequestSignIn,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp)
                        .testTag("guest_profile_signin_button")
                ) {
                    Icon(Icons.AutoMirrored.Filled.Login, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(ArabicBidi.formatMixed("تسجيل الدخول بحساب Google"), style = MaterialTheme.typography.titleSmall)
                }
            }
        }
    }
}

@Composable
private fun CustomerTicketMiniCard(
    ticket: SupportTicket,
    onClick: () -> Unit
) {
    val st = TicketStatus.fromKey(ticket.status)
    val badgeColor = when (st) {
        TicketStatus.OPEN -> AmberWarning
        TicketStatus.ANSWERED -> EmeraldSuccess
        TicketStatus.CLOSED -> CoralError
    }
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        border = if (ticket.unreadForCustomer) BorderStroke(1.5.dp, EmeraldSuccess) else null,
        modifier = Modifier
            .width(240.dp)
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .testTag("customer_ticket_card_${ticket.id}")
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(4.dp),
            modifier = Modifier.padding(12.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = ArabicBidi.formatMixed("طلب ${ArabicBidi.ltr(ticket.orderNumber)}"),
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
                Text(
                    text = if (ticket.unreadForCustomer) "رد جديد!" else st.labelAr,
                    style = MaterialTheme.typography.labelSmall,
                    color = badgeColor
                )
            }
            Text(
                text = ticket.subject,
                style = MaterialTheme.typography.titleSmall,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (ticket.lastMessage.isNotBlank()) {
                Text(
                    text = ticket.lastMessage,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun ProfileHeaderCard(
    userName: String?,
    userEmail: String?,
    isAdminUser: Boolean,
    onSecretOpenDeveloperStudio: () -> Unit,
    onSignOut: () -> Unit
) {
    var avatarTapCount by remember { mutableIntStateOf(0) }
    var avatarLastTapMs by remember { mutableLongStateOf(0L) }

    Surface(
        color = MaterialTheme.colorScheme.surfaceContainer,
        shape = RoundedCornerShape(22.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(16.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(54.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.primaryContainer)
                    .combinedClickable(
                        enabled = isAdminUser,
                        onClick = {
                            val now = System.currentTimeMillis()
                            avatarTapCount = if (now - avatarLastTapMs <= 2200L) avatarTapCount + 1 else 1
                            avatarLastTapMs = now
                            if (avatarTapCount >= 5) {
                                avatarTapCount = 0
                                onSecretOpenDeveloperStudio()
                            }
                        },
                        onLongClick = {
                            if (isAdminUser) {
                                onSecretOpenDeveloperStudio()
                            }
                        }
                    )
                    .testTag("profile_avatar_badge"),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Filled.Person,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onPrimaryContainer,
                    modifier = Modifier.size(28.dp)
                )
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = userName?.takeIf { it.isNotBlank() }?.let { ArabicBidi.formatMixed(it) }
                        ?: ArabicBidi.formatMixed("عميل 4R"),
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                if (!userEmail.isNullOrBlank()) {
                    Text(
                        text = userEmail,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            IconButton(
                onClick = onSignOut,
                modifier = Modifier
                    .minimumInteractiveComponentSize()
                    .testTag("sign_out_button")
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.Logout,
                    contentDescription = stringResource(id = R.string.cd_sign_out),
                    tint = CoralError
                )
            }
        }
    }
}

@Composable
private fun SavedAccountCard(
    account: SavedGameAccount,
    onUseForTopUp: () -> Unit,
    onDelete: () -> Unit
) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier
            .width(210.dp)
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onUseForTopUp)
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Filled.SportsEsports,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.secondary,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(text = account.gameName, style = MaterialTheme.typography.titleSmall)
                }
                IconButton(onClick = onDelete, modifier = Modifier.size(28.dp)) {
                    Icon(
                        imageVector = Icons.Filled.DeleteOutline,
                        contentDescription = stringResource(id = R.string.cd_delete_item),
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(text = "ID: ${account.playerId}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
            if (!account.nickname.isNullOrBlank()) {
                Text(text = account.nickname, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun OrderHistoryCard(
    order: StoreOrder,
    linkedTicket: SupportTicket?,
    onCancel: () -> Unit,
    onOpenTicket: () -> Unit
) {
    val dateText = remember(order.createdAt) {
        val date = order.createdAt?.toDate() ?: Date()
        SimpleDateFormat("dd MMM yyyy • HH:mm", Locale.getDefault()).format(date)
    }
    val status = OrderStatus.fromKey(order.status)
    val paymentLabel = PaymentMethod.displayLabelForKey(order.paymentMethod)

    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier
            .fillMaxWidth()
            .testTag("order_card_${order.id}")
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
                    text = ArabicBidi.formatMixed("طلب ${ArabicBidi.ltr(order.orderNumber)}"),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
                OrderStatusChip(order.status)
            }

            if (status == OrderStatus.AWAITING_PAYMENT_REVIEW) {
                Surface(
                    color = AmberWarning.copy(alpha = 0.14f),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(10.dp)) {
                        Icon(Icons.Filled.HourglassTop, contentDescription = null, tint = AmberWarning, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "لن يتم التنفيذ أو الشحن إلا بعد تأكيد استلام التحويل",
                            style = MaterialTheme.typography.bodySmall,
                            color = AmberWarning
                        )
                    }
                }
            } else if (order.paymentVerified) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Verified, contentDescription = null, tint = EmeraldSuccess, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("تم تأكيد استلام الدفع", style = MaterialTheme.typography.labelMedium, color = EmeraldSuccess)
                }
            }

            Text(ArabicBidi.formatMixed(order.itemsSummary), style = MaterialTheme.typography.bodyMedium)

            if (!order.payerPhone.isNullOrBlank()) {
                val amtText = order.transferredAmount?.let { " • مبلغ: ${formatEgp(it)}" } ?: ""
                Text(
                    ArabicBidi.formatMixed("التحويل من: ${ArabicBidi.ltr(order.payerPhone)}$amtText"),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            if (!order.topUpDetails.isNullOrBlank()) {
                Text(
                    ArabicBidi.formatMixed("بيانات الشحن: ${order.topUpDetails}"),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.secondary
                )
            }
            if (!order.shippingAddress.isNullOrBlank()) {
                Text(
                    ArabicBidi.formatMixed("التوصيل: ${order.shippingAddress}"),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Column {
                Text(
                    ArabicBidi.formatMixed("$paymentLabel • $dateText"),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = "الإجمالي: ${formatEgp(order.totalAmount)}",
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold
                )
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                OutlinedButton(
                    onClick = onOpenTicket,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .weight(1f)
                        .testTag("open_order_ticket_btn_${order.id}")
                ) {
                    Icon(Icons.Filled.SupportAgent, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = when {
                            linkedTicket == null -> "فتح تذكرة للطلب"
                            linkedTicket.unreadForCustomer -> "متابعة التذكرة (رد جديد)"
                            else -> "متابعة التذكرة"
                        },
                        style = MaterialTheme.typography.labelMedium
                    )
                }

                if (status == OrderStatus.AWAITING_PAYMENT_REVIEW || status == OrderStatus.PENDING) {
                    OutlinedButton(
                        onClick = onCancel,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.testTag("cancel_order_btn_${order.id}")
                    ) {
                        Text("إلغاء", color = CoralError)
                    }
                }
            }
        }
    }
}

@Composable
private fun AddSavedAccountDialog(
    games: List<GameTopUpTitle>,
    onDismiss: () -> Unit,
    onConfirm: (GameTopUpTitle, String, String?, String?) -> Unit
) {
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    DisposableEffect(Unit) {
        onDispose { runCatching { textToolbar.hide() } }
    }

    fun dismissCleanly() {
        runCatching { textToolbar.hide() }
        focusManager.clearFocus(force = true)
        onDismiss()
    }

    var selectedGame by remember { mutableStateOf(games.first()) }
    var playerId by remember { mutableStateOf("") }
    var serverZone by remember { mutableStateOf("") }
    var nickname by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = ::dismissCleanly,
        title = { Text("حفظ معرّف لاعب جديد", style = MaterialTheme.typography.titleLarge) },
        text = {
            ProvideSafeTextToolbar {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(games, key = { it.id }) { game ->
                            FilterChip(
                                selected = selectedGame.id == game.id,
                                onClick = {
                                    runCatching { textToolbar.hide() }
                                    focusManager.clearFocus(force = true)
                                    selectedGame = game
                                },
                                label = { Text(game.nameAr) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = playerId,
                        onValueChange = { playerId = it },
                        label = { Text(ArabicBidi.formatMixed("معرّف اللاعب (Player ID)")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (selectedGame.requiresServerZone) {
                        OutlinedTextField(
                            value = serverZone,
                            onValueChange = { serverZone = it },
                            label = { Text(ArabicBidi.formatMixed("السيرفر (Zone ID)")) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                    OutlinedTextField(
                        value = nickname,
                        onValueChange = { nickname = it },
                        label = { Text("اسم توضيحي (اختياري)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    onConfirm(
                        selectedGame,
                        playerId,
                        serverZone.takeIf { selectedGame.requiresServerZone && it.isNotBlank() },
                        nickname.takeIf { it.isNotBlank() }
                    )
                },
                enabled = playerId.trim().length >= 2
            ) {
                Text("حفظ")
            }
        },
        dismissButton = {
            TextButton(onClick = ::dismissCleanly) { Text("إلغاء") }
        }
    )
}
