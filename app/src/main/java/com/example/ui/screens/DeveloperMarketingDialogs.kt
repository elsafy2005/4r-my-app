package com.example.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.config.StoreConfig
import com.example.data.model.AnnouncementKind
import com.example.data.model.GameTopUpTitle
import com.example.data.model.RemoteCatalogItem
import com.example.data.model.StoreAnnouncement
import com.example.data.model.StorePromoCode
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.StoreCatalogImage
import com.example.ui.components.encodePickedImageToDataUri
import com.example.ui.theme.CoralError
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.roundToInt

@Composable
fun FlashOfferEditorDialog(
    existing: RemoteCatalogItem?,
    onDismiss: () -> Unit,
    onSave: (offerId: String, item: RemoteCatalogItem) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    var title by remember(existing?.id) { mutableStateOf(existing?.titleAr.orEmpty()) }
    var subtitle by remember(existing?.id) { mutableStateOf(existing?.subtitleAr.orEmpty()) }
    var description by remember(existing?.id) { mutableStateOf(existing?.descriptionAr.orEmpty()) }
    var priceText by remember(existing?.id) {
        mutableStateOf(existing?.priceEgp?.takeIf { it > 0 }?.roundToInt()?.toString().orEmpty())
    }
    var originalPriceText by remember(existing?.id) {
        mutableStateOf(existing?.originalPriceEgp?.roundToInt()?.toString().orEmpty())
    }
    var badge by remember(existing?.id) { mutableStateOf(existing?.badgeAr ?: "عرض خاص") }
    var imageData by remember(existing?.id) { mutableStateOf(existing?.imageData.orEmpty()) }
    var active by remember(existing?.id) { mutableStateOf(existing?.active ?: true) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val picker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            scope.launch {
                val encoded = withContext(Dispatchers.IO) { encodePickedImageToDataUri(context, uri) }
                if (encoded != null) imageData = encoded else errorMsg = "تعذر معالجة الصورة"
            }
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (existing == null) "إضافة عرض / خصم جديد" else "تعديل العرض") },
        text = {
            ProvideSafeTextToolbar {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.verticalScroll(rememberScrollState())
                ) {
                    if (imageData.isNotBlank()) {
                        Box(modifier = Modifier.fillMaxWidth().height(100.dp).clip(RoundedCornerShape(12.dp))) {
                            StoreCatalogImage(
                                imageData = imageData,
                                imageRes = null,
                                fallbackIcon = Icons.Filled.LocalOffer,
                                accentColor = MaterialTheme.colorScheme.secondary,
                                contentDescription = title,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                            },
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Filled.PhotoLibrary, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("صورة العرض")
                        }
                        if (imageData.isNotBlank()) {
                            TextButton(onClick = { imageData = "" }) { Text("إزالة", color = CoralError) }
                        }
                    }
                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it; errorMsg = null },
                        label = { Text("عنوان العرض") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = subtitle,
                        onValueChange = { subtitle = it },
                        label = { Text("تفاصيل مختصرة (مثال: وفر 200 ج.م)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = description,
                        onValueChange = { description = it },
                        label = { Text("الوصف الكامل للعرض") },
                        maxLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = priceText,
                            onValueChange = { priceText = it; errorMsg = null },
                            label = { Text("سعر العرض") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = originalPriceText,
                            onValueChange = { originalPriceText = it },
                            label = { Text("السعر قبل الخصم") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    OutlinedTextField(
                        value = badge,
                        onValueChange = { badge = it },
                        label = { Text("الشارة (مثال: خصم 25%)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text("تفعيل العرض في المتجر")
                        Switch(checked = active, onCheckedChange = { active = it })
                    }
                    if (!errorMsg.isNullOrBlank()) {
                        Text(errorMsg.orEmpty(), color = CoralError, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    val parsedPrice = StoreConfig.normalizeDigits(priceText).toDoubleOrNull()
                    if (title.trim().length < 2) {
                        errorMsg = "أدخل عنوان العرض"
                        return@Button
                    }
                    if (parsedPrice == null || parsedPrice <= 0.0) {
                        errorMsg = "أدخل سعر العرض بشكل صحيح"
                        return@Button
                    }
                    val parsedOrig = StoreConfig.normalizeDigits(originalPriceText).toDoubleOrNull()
                    val itemId = existing?.id ?: "offer_${System.currentTimeMillis()}"
                    onSave(
                        itemId,
                        RemoteCatalogItem(
                            id = itemId,
                            itemKind = "flash_offer",
                            titleAr = title.trim(),
                            subtitleAr = subtitle.trim().takeIf { it.isNotEmpty() },
                            descriptionAr = description.trim().takeIf { it.isNotEmpty() },
                            priceEgp = parsedPrice,
                            originalPriceEgp = parsedOrig?.takeIf { it > parsedPrice },
                            badgeAr = badge.trim().takeIf { it.isNotEmpty() },
                            imageData = imageData.trim().takeIf { it.isNotEmpty() },
                            featuredDeal = true,
                            active = active
                        )
                    )
                }
            ) { Text("حفظ العرض") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("إلغاء") } }
    )
}

@Composable
fun PromoCodeEditorDialog(
    existing: StorePromoCode?,
    onDismiss: () -> Unit,
    onSave: (promoId: String, promo: StorePromoCode) -> Unit
) {
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    var code by remember(existing?.id) { mutableStateOf(existing?.code.orEmpty()) }
    var discountType by remember(existing?.id) { mutableStateOf(existing?.discountType ?: "percent") }
    var discountValueText by remember(existing?.id) {
        mutableStateOf(existing?.discountValue?.takeIf { it > 0 }?.roundToInt()?.toString().orEmpty())
    }
    var minOrderText by remember(existing?.id) {
        mutableStateOf(existing?.minOrderEgp?.roundToInt()?.toString() ?: "0")
    }
    var maxDiscountText by remember(existing?.id) {
        mutableStateOf(existing?.maxDiscountEgp?.roundToInt()?.toString() ?: "300")
    }
    var description by remember(existing?.id) { mutableStateOf(existing?.descriptionAr.orEmpty()) }
    var active by remember(existing?.id) { mutableStateOf(existing?.active ?: true) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (existing == null) "إضافة برومو كود جديد" else "تعديل البرومو كود") },
        text = {
            ProvideSafeTextToolbar {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.verticalScroll(rememberScrollState())
                ) {
                    OutlinedTextField(
                        value = code,
                        onValueChange = { code = it.uppercase().replace(" ", ""); errorMsg = null },
                        label = { Text("الكود (مثال: VIP20)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = discountType == "percent",
                            onClick = { discountType = "percent" },
                            label = { Text("نسبة مئوية (%)") }
                        )
                        FilterChip(
                            selected = discountType == "fixed",
                            onClick = { discountType = "fixed" },
                            label = { Text("مبلغ ثابت (ج.م)") }
                        )
                    }
                    OutlinedTextField(
                        value = discountValueText,
                        onValueChange = { discountValueText = it; errorMsg = null },
                        label = { Text(if (discountType == "percent") "النسبة % (1 - 95)" else "مبلغ الخصم (ج.م)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = minOrderText,
                            onValueChange = { minOrderText = it },
                            label = { Text("أقل طلب (ج.م)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        if (discountType == "percent") {
                            OutlinedTextField(
                                value = maxDiscountText,
                                onValueChange = { maxDiscountText = it },
                                label = { Text("أقصى خصم (ج.م)") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                    OutlinedTextField(
                        value = description,
                        onValueChange = { description = it },
                        label = { Text("وصف الكود للعميل") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text("تفعيل الكود حالياً")
                        Switch(checked = active, onCheckedChange = { active = it })
                    }
                    if (!errorMsg.isNullOrBlank()) {
                        Text(errorMsg.orEmpty(), color = CoralError, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    val cleanCode = code.trim().uppercase()
                    val parsedVal = StoreConfig.normalizeDigits(discountValueText).toDoubleOrNull()
                    if (cleanCode.length !in 2..24) {
                        errorMsg = "الكود يجب أن يكون بين ٢ و ٢٤ حرف"
                        return@Button
                    }
                    if (parsedVal == null || parsedVal <= 0.0 || (discountType == "percent" && parsedVal > 95.0)) {
                        errorMsg = "أدخل قيمة خصم صحيحة (النسبة حتى 95%)"
                        return@Button
                    }
                    val minOrder = (StoreConfig.normalizeDigits(minOrderText).toDoubleOrNull() ?: 0.0).coerceAtLeast(0.0)
                    val maxDisc = (StoreConfig.normalizeDigits(maxDiscountText).toDoubleOrNull() ?: 300.0).coerceAtLeast(0.0)
                    val promoId = existing?.id?.ifBlank { cleanCode } ?: cleanCode
                    onSave(
                        promoId,
                        StorePromoCode(
                            id = promoId,
                            code = cleanCode,
                            discountType = discountType,
                            discountValue = parsedVal,
                            minOrderEgp = minOrder,
                            maxDiscountEgp = maxDisc,
                            descriptionAr = description.trim(),
                            active = active
                        )
                    )
                }
            ) { Text("حفظ الكود") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("إلغاء") } }
    )
}

@Composable
fun AnnouncementEditorDialog(
    existing: StoreAnnouncement?,
    games: List<GameTopUpTitle>,
    onDismiss: () -> Unit,
    onSave: (id: String, announcement: StoreAnnouncement, isEdit: Boolean) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    var title by remember(existing?.id) { mutableStateOf(existing?.titleAr.orEmpty()) }
    var body by remember(existing?.id) { mutableStateOf(existing?.bodyAr.orEmpty()) }
    var kind by remember(existing?.id) { mutableStateOf(existing?.kind ?: AnnouncementKind.OFFER.key) }
    var promoCode by remember(existing?.id) { mutableStateOf(existing?.promoCode.orEmpty()) }
    var targetGameId by remember(existing?.id) { mutableStateOf(existing?.targetGameId.orEmpty()) }
    var imageData by remember(existing?.id) { mutableStateOf(existing?.imageData.orEmpty()) }
    var pinned by remember(existing?.id) { mutableStateOf(existing?.pinned ?: true) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val picker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            scope.launch {
                val encoded = withContext(Dispatchers.IO) { encodePickedImageToDataUri(context, uri) }
                if (encoded != null) imageData = encoded else errorMsg = "تعذر ضغط الصورة"
            }
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (existing == null) "إرسال رسالة / إشعار للعملاء" else "تعديل الرسالة") },
        text = {
            ProvideSafeTextToolbar {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.verticalScroll(rememberScrollState())
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        AnnouncementKind.entries.forEach { k ->
                            FilterChip(
                                selected = kind == k.key,
                                onClick = { kind = k.key },
                                label = { Text(k.labelAr) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it; errorMsg = null },
                        label = { Text("عنوان الرسالة") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = body,
                        onValueChange = { body = it; errorMsg = null },
                        label = { Text("محتوى الرسالة أو تفاصيل العرض") },
                        maxLines = 4,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = promoCode,
                        onValueChange = { promoCode = it.uppercase().replace(" ", "") },
                        label = { Text("ربط برومو كود (اختياري)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Text("توجيه لصفحة شحن لعبة (اختياري):", style = MaterialTheme.typography.labelMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(
                            selected = targetGameId.isBlank(),
                            onClick = { targetGameId = "" },
                            label = { Text("بدون") }
                        )
                        games.take(2).forEach { game ->
                            FilterChip(
                                selected = targetGameId == game.id,
                                onClick = { targetGameId = game.id },
                                label = { Text(game.nameAr) }
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                            },
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Filled.PhotoLibrary, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(if (imageData.isBlank()) "إرفاق صورة" else "تغيير الصورة")
                        }
                        if (imageData.isNotBlank()) {
                            TextButton(onClick = { imageData = "" }) { Text("إزالة", color = CoralError) }
                        }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text("تثبيت الإشعار أعلى صفحة المتجر")
                        Switch(checked = pinned, onCheckedChange = { pinned = it })
                    }
                    if (!errorMsg.isNullOrBlank()) {
                        Text(errorMsg.orEmpty(), color = CoralError, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    if (title.trim().length < 2 || body.trim().length < 2) {
                        errorMsg = "أدخل عنوان ومحتوى الرسالة"
                        return@Button
                    }
                    val docId = existing?.id ?: "ann_${System.currentTimeMillis()}"
                    onSave(
                        docId,
                        StoreAnnouncement(
                            id = docId,
                            titleAr = title.trim(),
                            bodyAr = body.trim(),
                            kind = kind,
                            promoCode = promoCode.trim().takeIf { it.isNotEmpty() },
                            targetGameId = targetGameId.trim().takeIf { it.isNotEmpty() },
                            imageData = imageData.trim().takeIf { it.isNotEmpty() },
                            pinned = pinned,
                            active = existing?.active ?: true,
                            createdAt = existing?.createdAt
                        ),
                        existing != null
                    )
                }
            ) { Text(if (existing == null) "إرسال للعملاء" else "حفظ التعديل") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("إلغاء") } }
    )
}
