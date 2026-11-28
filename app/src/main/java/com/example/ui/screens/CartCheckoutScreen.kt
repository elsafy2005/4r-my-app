package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.config.StoreConfig
import com.example.data.model.CartItem
import com.example.data.model.CartItemType
import com.example.data.model.LiveStoreSettings
import com.example.data.model.PaymentMethod
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.StoreShimmerSkeletonList
import com.example.ui.components.formatEgp
import com.example.ui.theme.CoralError
import com.example.ui.theme.EmeraldSuccess
import com.example.ui.viewmodel.PromoEvaluation
import com.example.ui.viewmodel.UiState
import kotlin.math.roundToInt

@Composable
fun CartCheckoutScreen(
    cartState: UiState<List<CartItem>>,
    promoCode: String,
    availablePromoRules: List<StoreConfig.PromoRule>,
    isSubmittingOrder: Boolean,
    isSignedIn: Boolean,
    isOnline: Boolean,
    onRetryOnline: () -> Boolean,
    storeSettings: LiveStoreSettings,
    userDisplayName: String?,
    defaultPhone: String,
    defaultAddress: String,
    evaluatePromo: (String, Double) -> PromoEvaluation,
    onApplyPromo: (String, Double) -> Unit,
    onClearPromo: () -> Unit,
    onUpdateQuantity: (String, Int) -> Unit,
    onRemoveItem: (String) -> Unit,
    onPlaceOrder: (
        items: List<CartItem>,
        method: PaymentMethod,
        payerPhone: String,
        transferredAmountRaw: String,
        name: String,
        phone: String,
        address: String,
        onValidationError: (String) -> Unit,
        onSuccess: (String) -> Unit
    ) -> Unit,
    onRequireSignIn: (String) -> Unit,
    onNotify: (String) -> Unit,
    onBrowseStore: () -> Unit,
    onViewOrders: () -> Unit
) {
    var showCheckoutSheet by remember { mutableStateOf(false) }
    val rootFocusManager = LocalFocusManager.current
    val rootTextToolbar = LocalTextToolbar.current

    DisposableEffect(Unit) {
        onDispose {
            runCatching { rootTextToolbar.hide() }
        }
    }

    if (showCheckoutSheet) {
        BackHandler {
            runCatching { rootTextToolbar.hide() }
            rootFocusManager.clearFocus(force = true)
            showCheckoutSheet = false
        }
    }

    when (cartState) {
        UiState.Loading -> {
            StoreShimmerSkeletonList(
                cardCount = 3,
                isOffline = !isOnline,
                onRetry = { onRetryOnline() }
            )
        }

        is UiState.Error -> {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = cartState.message,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.error,
                    textAlign = TextAlign.Center
                )
            }
        }

        is UiState.Success -> {
            val items = cartState.data
            if (items.isEmpty()) {
                EmptyCartView(onBrowseStore = onBrowseStore)
            } else {
                val subtotal = items.sumOf { it.unitPrice * it.quantity }
                val hasPhysical = items.any {
                    CartItemType.fromKey(it.itemType) == CartItemType.ACCESSORY
                }
                val hasTopUp = items.any {
                    CartItemType.fromKey(it.itemType) == CartItemType.TOPUP
                }
                val promo = evaluatePromo(promoCode, subtotal)
                val shippingFee = if (!hasPhysical || subtotal >= storeSettings.freeShippingThresholdEgp) {
                    0.0
                } else {
                    storeSettings.shippingFeeEgp
                }
                val total = (subtotal - promo.discountAmount + shippingFee).coerceAtLeast(1.0)
                var promoInput by remember(promoCode) { mutableStateOf(promoCode) }

                LazyColumn(
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxSize()
                ) {
                    item {
                        Text(
                            text = "سلة التسوق (${items.sumOf { it.quantity }} قطعة)",
                            style = MaterialTheme.typography.headlineSmall
                        )
                    }

                    items(items, key = { it.id }) { item ->
                        CartItemRowCard(
                            item = item,
                            onIncrease = { onUpdateQuantity(item.id, item.quantity.toInt() + 1) },
                            onDecrease = { onUpdateQuantity(item.id, item.quantity.toInt() - 1) },
                            onRemove = { onRemoveItem(item.id) }
                        )
                    }

                    item {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainer,
                            shape = RoundedCornerShape(18.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.padding(14.dp)
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Filled.LocalOffer,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.secondary,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = "كود الخصم (اختر كود أو اكتبه)",
                                        style = MaterialTheme.typography.labelLarge
                                    )
                                }
                                if (availablePromoRules.isNotEmpty()) {
                                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        items(availablePromoRules, key = { it.code }) { rule ->
                                            val isApplied = promoCode.equals(rule.code, ignoreCase = true)
                                            FilterChip(
                                                selected = isApplied,
                                                onClick = {
                                                    runCatching { rootTextToolbar.hide() }
                                                    rootFocusManager.clearFocus(force = true)
                                                    promoInput = rule.code
                                                    onApplyPromo(rule.code, subtotal)
                                                },
                                                label = { Text(rule.code) }
                                            )
                                        }
                                    }
                                }
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    OutlinedTextField(
                                        value = promoInput,
                                        onValueChange = { promoInput = it },
                                        placeholder = { Text("أدخل الكود") },
                                        singleLine = true,
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier
                                            .weight(1f)
                                            .testTag("promo_code_input")
                                    )
                                    if (promoCode.isNotEmpty()) {
                                        TextButton(onClick = {
                                            promoInput = ""
                                            onClearPromo()
                                        }) {
                                            Text("إلغاء")
                                        }
                                    } else {
                                        Button(
                                            onClick = {
                                                runCatching { rootTextToolbar.hide() }
                                                rootFocusManager.clearFocus(force = true)
                                                onApplyPromo(promoInput, subtotal)
                                            },
                                            shape = RoundedCornerShape(12.dp),
                                            modifier = Modifier.testTag("apply_promo_button")
                                        ) {
                                            Text("تطبيق")
                                        }
                                    }
                                }
                            }
                        }
                    }

                    item {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainer,
                            shape = RoundedCornerShape(20.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.padding(16.dp)
                            ) {
                                SummaryPriceRow("المجموع الفرعي", formatEgp(subtotal))
                                if (promo.discountAmount > 0) {
                                    SummaryPriceRow(
                                        "الخصم (${promo.code})",
                                        "-${formatEgp(promo.discountAmount)}",
                                        valueColor = EmeraldSuccess
                                    )
                                }
                                SummaryPriceRow(
                                    "رسوم الشحن",
                                    if (shippingFee == 0.0) "مجاني" else formatEgp(shippingFee),
                                    valueColor = if (shippingFee == 0.0) EmeraldSuccess else MaterialTheme.colorScheme.onSurface
                                )
                                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.25f))
                                SummaryPriceRow(
                                    label = "الإجمالي النهائي",
                                    value = formatEgp(total),
                                    isBold = true,
                                    valueColor = MaterialTheme.colorScheme.primary
                                )
                                if (!isSignedIn) {
                                    Surface(
                                        color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f),
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                            modifier = Modifier.padding(10.dp)
                                        ) {
                                            Icon(
                                                imageVector = Icons.AutoMirrored.Filled.Login,
                                                contentDescription = null,
                                                tint = MaterialTheme.colorScheme.primary,
                                                modifier = Modifier.size(18.dp)
                                            )
                                            Text(
                                                text = "يتطلب تأكيد الطلب تسجيل الدخول بحساب Google أولاً — سلتك محفوظة.",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurface
                                            )
                                        }
                                    }
                                }
                                Spacer(modifier = Modifier.height(6.dp))
                                Button(
                                    onClick = {
                                        runCatching { rootTextToolbar.hide() }
                                        rootFocusManager.clearFocus(force = true)
                                        if (!isSignedIn) {
                                            onRequireSignIn("سجّل دخولك بحساب Google لإتمام طلبك ومتابعة حالة الدفع")
                                        } else if (!isOnline && !onRetryOnline()) {
                                            onNotify("لا يوجد اتصال بالإنترنت — تأكد من الشبكة لإتمام الطلب")
                                        } else {
                                            showCheckoutSheet = true
                                        }
                                    },
                                    shape = RoundedCornerShape(16.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(54.dp)
                                        .testTag("proceed_checkout_button")
                                ) {
                                    if (!isSignedIn) {
                                        Icon(
                                            imageVector = Icons.AutoMirrored.Filled.Login,
                                            contentDescription = null,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text(
                                            text = "سجّل دخولك لإتمام الطلب (${formatEgp(total)})",
                                            style = MaterialTheme.typography.titleSmall
                                        )
                                    } else {
                                        Text(
                                            text = "إتمام الدفع (${formatEgp(total)})",
                                            style = MaterialTheme.typography.titleMedium
                                        )
                                    }
                                }
                            }
                        }
                    }

                    item { Spacer(modifier = Modifier.height(16.dp)) }
                }

                if (showCheckoutSheet) {
                    CheckoutModalSheet(
                        items = items,
                        hasPhysicalItems = hasPhysical,
                        hasTopUpItems = hasTopUp,
                        totalAmount = total,
                        storeSettings = storeSettings,
                        defaultName = userDisplayName.orEmpty(),
                        defaultPhone = defaultPhone,
                        defaultAddress = defaultAddress,
                        isSubmitting = isSubmittingOrder,
                        onCopyNumber = { label, number ->
                            onNotify("تم نسخ رقم $label: $number")
                        },
                        onDismiss = { showCheckoutSheet = false },
                        onConfirm = { method, payerPhone, transferredRaw, name, phone, address, onError ->
                            onPlaceOrder(
                                items,
                                method,
                                payerPhone,
                                transferredRaw,
                                name,
                                phone,
                                address,
                                onError
                            ) {
                                showCheckoutSheet = false
                                onViewOrders()
                            }
                        }
                    )
                }
            }
        }
    }
}

@Composable
private fun CartItemRowCard(
    item: CartItem,
    onIncrease: () -> Unit,
    onDecrease: () -> Unit,
    onRemove: () -> Unit
) {
    val isTopUp = CartItemType.fromKey(item.itemType) == CartItemType.TOPUP
    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier
            .fillMaxWidth()
            .testTag("cart_item_${item.id}")
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(50.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(
                        if (isTopUp) MaterialTheme.colorScheme.secondaryContainer
                        else MaterialTheme.colorScheme.primaryContainer
                    ),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = if (isTopUp) Icons.Filled.SportsEsports else Icons.Filled.PhoneAndroid,
                    contentDescription = null,
                    tint = if (isTopUp) MaterialTheme.colorScheme.onSecondaryContainer else MaterialTheme.colorScheme.onPrimaryContainer
                )
            }

            Spacer(modifier = Modifier.width(12.dp))

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = item.title,
                    style = MaterialTheme.typography.titleSmall
                )
                if (!item.packageLabel.isNullOrBlank()) {
                    Text(
                        text = "الباقة: ${item.packageLabel}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.secondary
                    )
                }
                if (!item.playerId.isNullOrBlank()) {
                    val zonePart = item.serverZone?.let { " | سيرفر: $it" } ?: ""
                    Text(
                        text = "ID: ${item.playerId}$zonePart",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = formatEgp(item.unitPrice * item.quantity),
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold
                )
            }

            Column(horizontalAlignment = Alignment.End) {
                IconButton(
                    onClick = onRemove,
                    modifier = Modifier.minimumInteractiveComponentSize()
                ) {
                    Icon(
                        imageVector = Icons.Filled.DeleteOutline,
                        contentDescription = stringResource(id = R.string.cd_delete_item),
                        tint = CoralError
                    )
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(
                        onClick = onDecrease,
                        modifier = Modifier.minimumInteractiveComponentSize()
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Remove,
                            contentDescription = stringResource(id = R.string.cd_decrease_qty)
                        )
                    }
                    Text(
                        text = "${item.quantity}",
                        style = MaterialTheme.typography.titleSmall,
                        modifier = Modifier.padding(horizontal = 4.dp)
                    )
                    IconButton(
                        onClick = onIncrease,
                        modifier = Modifier.minimumInteractiveComponentSize()
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Add,
                            contentDescription = stringResource(id = R.string.cd_increase_qty)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SummaryPriceRow(
    label: String,
    value: String,
    isBold: Boolean = false,
    valueColor: Color = MaterialTheme.colorScheme.onSurface
) {
    Row(
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier.fillMaxWidth()
    ) {
        Text(
            text = label,
            style = if (isBold) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Text(
            text = value,
            style = if (isBold) MaterialTheme.typography.titleLarge else MaterialTheme.typography.bodyMedium,
            color = valueColor,
            fontWeight = if (isBold) FontWeight.Bold else FontWeight.SemiBold
        )
    }
}

@Composable
private fun EmptyCartView(onBrowseStore: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(84.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(MaterialTheme.colorScheme.primaryContainer),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Filled.ShoppingBag,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onPrimaryContainer,
                    modifier = Modifier.size(42.dp)
                )
            }
            Text(
                text = "سلتك فارغة حالياً",
                style = MaterialTheme.typography.titleLarge
            )
            Text(
                text = "أضف إكسسوارات الموبايل أو باقات شحن الألعاب لتبدأ طلبك.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
            Spacer(modifier = Modifier.height(6.dp))
            Button(
                onClick = onBrowseStore,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.testTag("empty_cart_browse_button")
            ) {
                Text("تصفح المتجر الآن")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CheckoutModalSheet(
    items: List<CartItem>,
    hasPhysicalItems: Boolean,
    hasTopUpItems: Boolean,
    totalAmount: Double,
    storeSettings: LiveStoreSettings,
    defaultName: String,
    defaultPhone: String,
    defaultAddress: String,
    isSubmitting: Boolean,
    onCopyNumber: (String, String) -> Unit,
    onDismiss: () -> Unit,
    onConfirm: (
        method: PaymentMethod,
        payerPhone: String,
        transferredRaw: String,
        name: String,
        phone: String,
        address: String,
        onError: (String) -> Unit
    ) -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val clipboard = LocalClipboardManager.current

    var paymentMethod by remember { mutableStateOf(PaymentMethod.VODAFONE_CASH) }
    var payerPhone by remember(defaultPhone) { mutableStateOf(defaultPhone) }
    var transferredAmountRaw by remember(totalAmount) {
        mutableStateOf("${totalAmount.roundToInt()}")
    }

    var recipientName by remember(defaultName) { mutableStateOf(defaultName) }
    var phone by remember(defaultPhone) { mutableStateOf(defaultPhone) }
    var address by remember(defaultAddress) { mutableStateOf(defaultAddress) }
    var inlineError by remember { mutableStateOf<String?>(null) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        ProvideSafeTextToolbar {
            val focusManager = LocalFocusManager.current
            val textToolbar = LocalTextToolbar.current

            fun dismissCleanly() {
                runCatching { textToolbar.hide() }
                focusManager.clearFocus(force = true)
                onDismiss()
            }

            Column(
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp)
            ) {
                Text(
                    text = "إتمام الطلب السريع",
                    style = MaterialTheme.typography.titleLarge
                )

                Surface(
                    color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.padding(14.dp)
                    ) {
                        Text(
                            text = "${items.sumOf { it.quantity }} عنصر",
                            style = MaterialTheme.typography.titleSmall
                        )
                        Text(
                            text = "الإجمالي: ${formatEgp(totalAmount)}",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }

                Text(
                    text = "اختر وسيلة الدفع:",
                    style = MaterialTheme.typography.titleSmall
                )

                PaymentMethod.entries.forEach { method ->
                    val enabled = method != PaymentMethod.CASH || (hasPhysicalItems && !hasTopUpItems)
                    val selected = paymentMethod == method
                    Surface(
                        color = if (selected) {
                            MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                        } else {
                            MaterialTheme.colorScheme.surfaceContainer
                        },
                        border = BorderStroke(
                            width = if (selected) 1.5.dp else 1.dp,
                            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline.copy(alpha = 0.25f)
                        ),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .clickable(enabled = enabled) {
                                runCatching { textToolbar.hide() }
                                focusManager.clearFocus(force = true)
                                inlineError = null
                                paymentMethod = method
                            }
                            .testTag("payment_method_${method.key}")
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(12.dp)
                        ) {
                            RadioButton(
                                selected = selected,
                                onClick = {
                                    if (enabled) {
                                        runCatching { textToolbar.hide() }
                                        focusManager.clearFocus(force = true)
                                        inlineError = null
                                        paymentMethod = method
                                    }
                                },
                                enabled = enabled
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = method.labelAr,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = if (enabled) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Text(
                                    text = if (!enabled && method == PaymentMethod.CASH) {
                                        "غير متاح عند وجود شحن ألعاب"
                                    } else {
                                        val liveTarget = storeSettings.targetNumberFor(method)
                                        if (liveTarget != null) "حوّل المبلغ إلى $liveTarget" else method.subtitleAr
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            val liveCopyNumber = storeSettings.targetNumberFor(method)
                            if (liveCopyNumber != null) {
                                OutlinedButton(
                                    onClick = {
                                        clipboard.setText(AnnotatedString(liveCopyNumber))
                                        onCopyNumber(method.labelAr, liveCopyNumber)
                                    },
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                    shape = RoundedCornerShape(10.dp),
                                    modifier = Modifier.testTag("copy_${method.key}_number")
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.ContentCopy,
                                        contentDescription = "نسخ رقم ${method.labelAr}",
                                        modifier = Modifier.size(15.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text("نسخ", style = MaterialTheme.typography.labelMedium)
                                }
                            }
                        }
                    }
                }

                if (paymentMethod != PaymentMethod.CASH) {
                    val targetNumber = storeSettings.targetNumberFor(paymentMethod).orEmpty()
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.35f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.padding(14.dp)
                        ) {
                            Text(
                                text = "حوّل ${formatEgp(totalAmount)} إلى $targetNumber ثم اكتب رقمك واضغط إرسال:",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.SemiBold
                            )

                            OutlinedTextField(
                                value = payerPhone,
                                onValueChange = {
                                    payerPhone = it
                                    inlineError = null
                                },
                                label = {
                                    Text(
                                        if (paymentMethod == PaymentMethod.VODAFONE_CASH) {
                                            "رقم فودافون كاش المحوّل منه"
                                        } else {
                                            "رقمك أو حساب إنستاباي المحوّل منه"
                                        }
                                    )
                                },
                                placeholder = {
                                    Text(
                                        if (paymentMethod == PaymentMethod.VODAFONE_CASH) "010xxxxxxxx"
                                        else "010xxxxxxxx أو name@instapay"
                                    )
                                },
                                keyboardOptions = KeyboardOptions(
                                    keyboardType = if (paymentMethod == PaymentMethod.VODAFONE_CASH) KeyboardType.Phone else KeyboardType.Text
                                ),
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("payer_phone_input")
                            )

                            OutlinedTextField(
                                value = transferredAmountRaw,
                                onValueChange = {
                                    transferredAmountRaw = it
                                    inlineError = null
                                },
                                label = { Text("المبلغ المحوّل (ج.م)") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("transferred_amount_input")
                            )

                            Text(
                                text = "تنبيه: الطلب يصل للإدارة للمراجعة ولن يتم التسليم إلا بعد تأكيد استلام التحويل.",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }

                if (hasPhysicalItems) {
                    Text(
                        text = "بيانات التوصيل:",
                        style = MaterialTheme.typography.titleSmall
                    )
                    OutlinedTextField(
                        value = recipientName,
                        onValueChange = {
                            recipientName = it
                            inlineError = null
                        },
                        label = { Text("اسم المستلم") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("checkout_name_input")
                    )
                    OutlinedTextField(
                        value = phone,
                        onValueChange = {
                            phone = it
                            inlineError = null
                        },
                        label = { Text("رقم موبايل للتواصل (01xxxxxxxxx)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("checkout_phone_input")
                    )
                    OutlinedTextField(
                        value = address,
                        onValueChange = {
                            address = it
                            inlineError = null
                        },
                        label = { Text("العنوان بالتفصيل") },
                        maxLines = 2,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("checkout_address_input")
                    )
                }

                if (!inlineError.isNullOrBlank()) {
                    Surface(
                        color = CoralError.copy(alpha = 0.14f),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Filled.ErrorOutline,
                                contentDescription = null,
                                tint = CoralError,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = inlineError.orEmpty(),
                                style = MaterialTheme.typography.bodySmall,
                                color = CoralError
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(2.dp))

                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    OutlinedButton(
                        onClick = ::dismissCleanly,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(52.dp)
                    ) {
                        Text("رجوع")
                    }
                    Button(
                        onClick = {
                            runCatching { textToolbar.hide() }
                            focusManager.clearFocus(force = true)
                            inlineError = null
                            onConfirm(
                                paymentMethod,
                                payerPhone,
                                transferredAmountRaw,
                                recipientName,
                                phone,
                                address
                            ) { errorMsg ->
                                inlineError = errorMsg
                            }
                        },
                        enabled = !isSubmitting,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .weight(2f)
                            .height(52.dp)
                            .testTag("confirm_order_button")
                    ) {
                        if (isSubmitting) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                color = MaterialTheme.colorScheme.onPrimary,
                                strokeWidth = 2.dp
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Filled.VerifiedUser,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "إرسال الطلب الآن",
                                style = MaterialTheme.typography.titleSmall
                            )
                        }
                    }
                }
            }
        }
    }
}
