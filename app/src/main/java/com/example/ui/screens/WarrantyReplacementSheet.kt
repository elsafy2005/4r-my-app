package com.example.ui.screens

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
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.model.ProductItem
import com.example.data.model.ReplacementStatus
import com.example.data.model.StoreOrder
import com.example.data.model.WarrantyReplacementRequest
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.StoreShimmerSkeletonList
import com.example.ui.theme.AmberWarning
import com.example.ui.theme.CoralError
import com.example.ui.theme.EmeraldSuccess
import com.example.ui.viewmodel.UiState
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private const val ONE_YEAR_MILLIS = 365L * 24L * 60L * 60L * 1000L

@Composable
fun CreateWarrantyReplacementDialog(
    warrantyProducts: List<ProductItem>,
    initialProduct: ProductItem?,
    orders: List<StoreOrder>,
    defaultPhone: String,
    isSubmitting: Boolean,
    onDismiss: () -> Unit,
    onSubmit: (
        selectedOrder: StoreOrder?,
        manualOrderNumber: String,
        product: ProductItem,
        phone: String,
        issueDescription: String,
        noCutConfirmed: Boolean,
        noBreakConfirmed: Boolean,
        hasOriginalBoxConfirmed: Boolean,
        onError: (String) -> Unit
    ) -> Unit
) {
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    fun closeCleanly() {
        runCatching { textToolbar.hide() }
        focusManager.clearFocus(force = true)
        onDismiss()
    }

    val eligibleOrders = remember(orders) {
        val now = System.currentTimeMillis()
        orders.filter { order ->
            val createdMs = order.createdAt?.toDate()?.time ?: now
            (now - createdMs) <= ONE_YEAR_MILLIS
        }
    }

    var selectedProduct by remember(initialProduct, warrantyProducts) {
        mutableStateOf(initialProduct ?: warrantyProducts.firstOrNull())
    }
    var selectedOrder by remember(eligibleOrders) {
        mutableStateOf(eligibleOrders.firstOrNull())
    }
    var manualOrderNumber by remember { mutableStateOf("") }
    var customerPhone by remember(defaultPhone) { mutableStateOf(defaultPhone) }
    var issueDescription by remember { mutableStateOf("") }
    var noCutConfirmed by remember { mutableStateOf(false) }
    var noBreakConfirmed by remember { mutableStateOf(false) }
    var hasOriginalBoxConfirmed by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = ::closeCleanly,
        title = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Filled.VerifiedUser,
                    contentDescription = null,
                    tint = EmeraldSuccess,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text("طلب استبدال بالضمان (خلال سنة)", style = MaterialTheme.typography.titleLarge)
            }
        },
        text = {
            ProvideSafeTextToolbar {
                val dialogToolbar = LocalTextToolbar.current
                DisposableEffect(Unit) {
                    onDispose { runCatching { dialogToolbar.hide() } }
                }

                Column(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier
                        .heightIn(max = 440.dp)
                        .verticalScroll(rememberScrollState())
                ) {
                    Surface(
                        color = EmeraldSuccess.copy(alpha = 0.12f),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                            modifier = Modifier.padding(10.dp)
                        ) {
                            Text(
                                text = "شروط الاستبدال خلال سنة من الشراء:",
                                style = MaterialTheme.typography.labelLarge,
                                color = EmeraldSuccess,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "• عدم وجود أي قطع في المنتج أو الأسلاك\n• عدم وجود كسر أو صدمات\n• الاحتفاظ بالعلبة الأصلية للمنتج",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                        }
                    }

                    if (warrantyProducts.isEmpty()) {
                        Surface(
                            color = AmberWarning.copy(alpha = 0.14f),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.padding(12.dp)
                            ) {
                                Icon(Icons.Filled.WarningAmber, contentDescription = null, tint = AmberWarning)
                                Text(
                                    text = "لم يقم المطور بإضافة منتجات مشمولة بالضمان حتى الآن.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                            }
                        }
                    } else {
                        Text("اختر المنتج المشمول بالضمان:", style = MaterialTheme.typography.labelLarge)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(warrantyProducts, key = { it.id }) { prod ->
                                FilterChip(
                                    selected = selectedProduct?.id == prod.id,
                                    onClick = {
                                        selectedProduct = prod
                                        errorMsg = null
                                    },
                                    label = {
                                        Text(
                                            text = prod.titleAr,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                            }
                        }

                        if (eligibleOrders.isNotEmpty()) {
                            Text("اختر الطلب (خلال آخر سنة):", style = MaterialTheme.typography.labelLarge)
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                items(eligibleOrders, key = { it.id }) { order ->
                                    FilterChip(
                                        selected = selectedOrder?.id == order.id,
                                        onClick = {
                                            selectedOrder = order
                                            errorMsg = null
                                        },
                                        label = { Text(order.orderNumber) }
                                    )
                                }
                                item {
                                    FilterChip(
                                        selected = selectedOrder == null,
                                        onClick = { selectedOrder = null },
                                        label = { Text("رقم طلب آخر") }
                                    )
                                }
                            }
                        }

                        if (selectedOrder == null) {
                            OutlinedTextField(
                                value = manualOrderNumber,
                                onValueChange = {
                                    manualOrderNumber = it
                                    errorMsg = null
                                },
                                label = { Text("رقم الطلب (مثال: 4R-123456)") },
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("warranty_order_num_input")
                            )
                        }

                        OutlinedTextField(
                            value = customerPhone,
                            onValueChange = {
                                customerPhone = it
                                errorMsg = null
                            },
                            label = { Text("رقم الموبايل للتواصل") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("warranty_phone_input")
                        )

                        OutlinedTextField(
                            value = issueDescription,
                            onValueChange = {
                                issueDescription = it
                                errorMsg = null
                            },
                            label = { Text("وصف العطل أو المشكلة بالتفصيل") },
                            minLines = 2,
                            maxLines = 4,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("warranty_issue_input")
                        )

                        Text("إقرار شروط الضمان (إلزامي):", style = MaterialTheme.typography.labelLarge)

                        WarrantyConditionRow(
                            checked = noCutConfirmed,
                            text = "أؤكد عدم وجود أي قطع في المنتج أو الأسلاك",
                            testTag = "warranty_check_no_cut",
                            onCheckedChange = {
                                noCutConfirmed = it
                                errorMsg = null
                            }
                        )
                        WarrantyConditionRow(
                            checked = noBreakConfirmed,
                            text = "أؤكد عدم وجود كسر أو صدمات في المنتج",
                            testTag = "warranty_check_no_break",
                            onCheckedChange = {
                                noBreakConfirmed = it
                                errorMsg = null
                            }
                        )
                        WarrantyConditionRow(
                            checked = hasOriginalBoxConfirmed,
                            text = "أؤكد الاحتفاظ بالعلبة الأصلية للمنتج كاملة",
                            testTag = "warranty_check_original_box",
                            onCheckedChange = {
                                hasOriginalBoxConfirmed = it
                                errorMsg = null
                            }
                        )
                    }

                    if (!errorMsg.isNullOrBlank()) {
                        Text(
                            text = errorMsg.orEmpty(),
                            color = CoralError,
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            }
        },
        confirmButton = {
            val product = selectedProduct
            val canSubmit = !isSubmitting &&
                product != null &&
                noCutConfirmed &&
                noBreakConfirmed &&
                hasOriginalBoxConfirmed &&
                issueDescription.trim().length >= 5

            Button(
                onClick = {
                    val chosen = selectedProduct ?: return@Button
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    onSubmit(
                        selectedOrder,
                        manualOrderNumber,
                        chosen,
                        customerPhone,
                        issueDescription,
                        noCutConfirmed,
                        noBreakConfirmed,
                        hasOriginalBoxConfirmed
                    ) { errorMsg = it }
                },
                enabled = canSubmit,
                modifier = Modifier.testTag("warranty_submit_button")
            ) {
                if (isSubmitting) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(18.dp),
                        strokeWidth = 2.dp,
                        color = MaterialTheme.colorScheme.onPrimary
                    )
                } else {
                    Text("إرسال طلب الاستبدال")
                }
            }
        },
        dismissButton = {
            TextButton(onClick = ::closeCleanly) {
                Text("إلغاء")
            }
        }
    )
}

@Composable
private fun WarrantyConditionRow(
    checked: Boolean,
    text: String,
    testTag: String,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .clickable { onCheckedChange(!checked) }
            .padding(vertical = 2.dp)
    ) {
        Checkbox(
            checked = checked,
            onCheckedChange = onCheckedChange,
            modifier = Modifier.testTag(testTag)
        )
        Text(
            text = text,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface
        )
    }
}

@Composable
fun WarrantyStatusChip(statusKey: String) {
    val status = ReplacementStatus.fromKey(statusKey)
    val (bg, fg) = when (status) {
        ReplacementStatus.PENDING -> AmberWarning.copy(alpha = 0.16f) to AmberWarning
        ReplacementStatus.APPROVED -> MaterialTheme.colorScheme.primary.copy(alpha = 0.16f) to MaterialTheme.colorScheme.primary
        ReplacementStatus.COMPLETED -> EmeraldSuccess.copy(alpha = 0.16f) to EmeraldSuccess
        ReplacementStatus.REJECTED -> CoralError.copy(alpha = 0.16f) to CoralError
    }
    Surface(color = bg, shape = RoundedCornerShape(50.dp)) {
        Text(
            text = status.labelAr,
            style = MaterialTheme.typography.labelSmall,
            color = fg,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
        )
    }
}

@Composable
fun CustomerWarrantyRequestCard(request: WarrantyReplacementRequest) {
    val dateText = remember(request.createdAt) {
        val date = request.createdAt?.toDate() ?: Date()
        SimpleDateFormat("dd MMM yyyy", Locale.getDefault()).format(date)
    }
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        border = BorderStroke(1.dp, EmeraldSuccess.copy(alpha = 0.28f)),
        modifier = Modifier
            .fillMaxWidth()
            .testTag("customer_warranty_card_${request.id}")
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
                Text(
                    text = request.productTitle,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(8.dp))
                WarrantyStatusChip(request.status)
            }
            Text(
                text = "طلب ${request.orderNumber} • $dateText",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.primary
            )
            Text(
                text = request.issueDescription,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = "الشروط المؤكدة: لا يوجد قطع ✓ • لا يوجد كسر ✓ • العلبة متوفرة ✓",
                style = MaterialTheme.typography.labelSmall,
                color = EmeraldSuccess
            )
            if (!request.adminNote.isNullOrBlank()) {
                Surface(
                    color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.4f),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "رد الإدارة: ${request.adminNote}",
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.padding(8.dp)
                    )
                }
            }
        }
    }
}

@Composable
fun DeveloperWarrantyTab(
    warrantyRequestsState: UiState<List<WarrantyReplacementRequest>>,
    isOnline: Boolean,
    onRetryOnline: () -> Boolean,
    onUpdateStatus: (WarrantyReplacementRequest, ReplacementStatus, String?) -> Unit
) {
    var filter by remember { mutableStateOf("pending") }
    var noteDialogTarget by remember { mutableStateOf<Pair<WarrantyReplacementRequest, ReplacementStatus>?>(null) }

    when (warrantyRequestsState) {
        UiState.Loading -> StoreShimmerSkeletonList(
            cardCount = 3,
            isOffline = !isOnline,
            onRetry = { onRetryOnline() }
        )
        is UiState.Error -> Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier.fillMaxSize().padding(20.dp)
        ) {
            Text(warrantyRequestsState.message, color = CoralError)
        }
        is UiState.Success -> {
            val allRequests = warrantyRequestsState.data
            val filtered = when (filter) {
                "pending" -> allRequests.filter {
                    val st = ReplacementStatus.fromKey(it.status)
                    st == ReplacementStatus.PENDING || st == ReplacementStatus.APPROVED
                }
                else -> allRequests
            }
            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = filter == "pending",
                            onClick = { filter = "pending" },
                            label = {
                                val count = allRequests.count {
                                    val st = ReplacementStatus.fromKey(it.status)
                                    st == ReplacementStatus.PENDING || st == ReplacementStatus.APPROVED
                                }
                                Text("قيد المتابعة ($count)")
                            }
                        )
                        FilterChip(
                            selected = filter == "all",
                            onClick = { filter = "all" },
                            label = { Text("الكل (${allRequests.size})") }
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
                                text = "لا توجد طلبات استبدال بالضمان حالياً.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(20.dp)
                            )
                        }
                    }
                } else {
                    items(filtered, key = { "${it.userId}_${it.id}" }) { req ->
                        val st = ReplacementStatus.fromKey(req.status)
                        Card(
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("dev_warranty_card_${req.id}")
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
                                        text = req.productTitle,
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    WarrantyStatusChip(req.status)
                                }
                                Text(
                                    text = "طلب ${req.orderNumber} • هاتف: ${req.customerPhone}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.primary
                                )
                                if (!req.customerEmail.isNullOrBlank()) {
                                    Text(
                                        text = "البريد: ${req.customerEmail}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                Text(req.issueDescription, style = MaterialTheme.typography.bodyMedium)
                                Text(
                                    text = "الشروط المؤكدة من العميل: بدون قطع ✓ | بدون كسر ✓ | العلبة الأصلية ✓",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = EmeraldSuccess
                                )
                                if (!req.adminNote.isNullOrBlank()) {
                                    Text(
                                        text = "ملاحظة المطور: ${req.adminNote}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.secondary
                                    )
                                }

                                if (st != ReplacementStatus.COMPLETED && st != ReplacementStatus.REJECTED) {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        if (st == ReplacementStatus.PENDING) {
                                            Button(
                                                onClick = { noteDialogTarget = req to ReplacementStatus.APPROVED },
                                                shape = RoundedCornerShape(12.dp),
                                                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Icon(Icons.Filled.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                                                Spacer(modifier = Modifier.width(4.dp))
                                                Text("موافقة", style = MaterialTheme.typography.labelMedium)
                                            }
                                        } else if (st == ReplacementStatus.APPROVED) {
                                            Button(
                                                onClick = { noteDialogTarget = req to ReplacementStatus.COMPLETED },
                                                shape = RoundedCornerShape(12.dp),
                                                colors = ButtonDefaults.buttonColors(containerColor = EmeraldSuccess),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Icon(Icons.Filled.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                                                Spacer(modifier = Modifier.width(4.dp))
                                                Text("تم الاستبدال", style = MaterialTheme.typography.labelMedium)
                                            }
                                        }

                                        OutlinedButton(
                                            onClick = { noteDialogTarget = req to ReplacementStatus.REJECTED },
                                            shape = RoundedCornerShape(12.dp)
                                        ) {
                                            Icon(Icons.Filled.Close, contentDescription = null, tint = CoralError, modifier = Modifier.size(16.dp))
                                            Spacer(modifier = Modifier.width(4.dp))
                                            Text("رفض", color = CoralError, style = MaterialTheme.typography.labelMedium)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    noteDialogTarget?.let { (req, nextStatus) ->
        var adminNote by remember(req.id, nextStatus) { mutableStateOf(req.adminNote.orEmpty()) }
        val focusManager = LocalFocusManager.current
        val textToolbar = LocalTextToolbar.current

        AlertDialog(
            onDismissRequest = {
                runCatching { textToolbar.hide() }
                focusManager.clearFocus(force = true)
                noteDialogTarget = null
            },
            title = { Text("تحديث حالة الضمان: ${nextStatus.labelAr}") },
            text = {
                ProvideSafeTextToolbar {
                    OutlinedTextField(
                        value = adminNote,
                        onValueChange = { adminNote = it },
                        label = { Text("ملاحظة للعميل (اختياري)") },
                        maxLines = 3,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        runCatching { textToolbar.hide() }
                        focusManager.clearFocus(force = true)
                        onUpdateStatus(req, nextStatus, adminNote.trim().takeIf { it.isNotEmpty() })
                        noteDialogTarget = null
                    }
                ) {
                    Text("تأكيد")
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        runCatching { textToolbar.hide() }
                        focusManager.clearFocus(force = true)
                        noteDialogTarget = null
                    }
                ) {
                    Text("إلغاء")
                }
            }
        )
    }
}
