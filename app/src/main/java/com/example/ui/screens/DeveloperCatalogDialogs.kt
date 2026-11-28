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
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddPhotoAlternate
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.config.StoreConfig
import com.example.data.model.GameTopUpTitle
import com.example.data.model.LiveStoreSettings
import com.example.data.model.RemoteCatalogItem
import com.example.data.model.StoreCategory
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.StoreCatalogImage
import com.example.ui.components.categoryIconForKey
import com.example.ui.components.encodePickedImageToDataUri
import com.example.ui.theme.CoralError
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.roundToInt

data class CatalogEditDraft(
    val id: String?,
    val itemKind: String,
    val titleAr: String = "",
    val subtitleAr: String = "",
    val descriptionAr: String = "",
    val categoryKey: String = StoreCategory.CHARGERS.key,
    val gameId: String = "pubg",
    val amountText: String = "",
    val priceText: String = "",
    val originalPriceText: String = "",
    val badgeAr: String = "",
    val imageData: String = "",
    val fallbackImageRes: Int? = null,
    val featuredDeal: Boolean = false,
    val warrantyMonths: Int = 0,
    val active: Boolean = true
)

@Composable
fun CatalogItemEditorDialog(
    draft: CatalogEditDraft,
    games: List<GameTopUpTitle>,
    storeSettings: LiveStoreSettings,
    onDismiss: () -> Unit,
    onSave: (itemId: String, item: RemoteCatalogItem) -> Unit
) {
    val isAccessory = draft.itemKind == "accessory"
    var titleAr by remember(draft) { mutableStateOf(draft.titleAr) }
    var subtitleAr by remember(draft) { mutableStateOf(draft.subtitleAr) }
    var descriptionAr by remember(draft) { mutableStateOf(draft.descriptionAr) }
    var categoryKey by remember(draft) { mutableStateOf(draft.categoryKey) }
    var gameId by remember(draft) { mutableStateOf(draft.gameId) }
    var amountText by remember(draft) { mutableStateOf(draft.amountText) }
    var priceText by remember(draft) { mutableStateOf(draft.priceText) }
    var originalPriceText by remember(draft) { mutableStateOf(draft.originalPriceText) }
    var badgeAr by remember(draft) { mutableStateOf(draft.badgeAr) }
    var imageData by remember(draft) { mutableStateOf(draft.imageData) }
    var featuredDeal by remember(draft) { mutableStateOf(draft.featuredDeal) }
    var hasOneYearWarranty by remember(draft) {
        mutableStateOf(draft.warrantyMonths > 0 || draft.categoryKey == StoreCategory.WARRANTY.key)
    }
    var active by remember(draft) { mutableStateOf(draft.active) }
    var isProcessingImage by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    val pickPhotoLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            scope.launch {
                isProcessingImage = true
                val encoded = withContext(Dispatchers.IO) {
                    encodePickedImageToDataUri(context, uri)
                }
                isProcessingImage = false
                if (encoded != null) {
                    imageData = encoded
                    errorMsg = null
                } else {
                    errorMsg = "تعذر معالجة الصورة أو حجمها كبير جداً"
                }
            }
        }
    }

    fun closeCleanly() {
        runCatching { textToolbar.hide() }
        focusManager.clearFocus(force = true)
        onDismiss()
    }

    AlertDialog(
        onDismissRequest = ::closeCleanly,
        title = {
            val prefix = if (draft.id == null) "إضافة" else "تعديل"
            val noun = if (isAccessory) "منتج إكسسوار" else "باقة شحن لعبة"
            Text("$prefix $noun", style = MaterialTheme.typography.titleLarge)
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
                        .heightIn(max = 430.dp)
                        .verticalScroll(rememberScrollState())
                ) {
                    if (isAccessory) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(104.dp)
                                .clip(RoundedCornerShape(14.dp))
                        ) {
                            StoreCatalogImage(
                                imageData = imageData.ifBlank { null },
                                imageRes = draft.fallbackImageRes,
                                fallbackIcon = categoryIconForKey(categoryKey),
                                accentColor = MaterialTheme.colorScheme.primary,
                                contentDescription = titleAr,
                                modifier = Modifier.fillMaxSize()
                            )
                        }

                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            OutlinedButton(
                                onClick = {
                                    pickPhotoLauncher.launch(
                                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                    )
                                },
                                enabled = !isProcessingImage,
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("dev_item_pick_image_btn")
                            ) {
                                Icon(Icons.Filled.AddPhotoAlternate, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(if (isProcessingImage) "جاري التحميل..." else "اختيار صورة")
                            }
                            if (imageData.isNotBlank()) {
                                OutlinedButton(onClick = { imageData = "" }) {
                                    Icon(Icons.Filled.DeleteOutline, contentDescription = null, tint = CoralError, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text("مسح", color = CoralError)
                                }
                            }
                        }

                        if (!imageData.startsWith("data:image", ignoreCase = true)) {
                            OutlinedTextField(
                                value = imageData,
                                onValueChange = { imageData = it },
                                label = { Text("أو رابط الصورة (https://...)") },
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth()
                            )
                        }

                        val editableCats = remember(storeSettings) {
                            storeSettings.allAccessoryCategoryEntries()
                        }
                        Text("الصنف:", style = MaterialTheme.typography.labelLarge)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(editableCats, key = { it.first }) { (key, label) ->
                                FilterChip(
                                    selected = categoryKey == key,
                                    onClick = {
                                        categoryKey = key
                                        if (key == StoreCategory.WARRANTY.key) {
                                            hasOneYearWarranty = true
                                        }
                                    },
                                    label = { Text(label) }
                                )
                            }
                        }
                    } else {
                        Text("اللعبة:", style = MaterialTheme.typography.labelLarge)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(games, key = { it.id }) { game ->
                                FilterChip(
                                    selected = gameId == game.id,
                                    onClick = { gameId = game.id },
                                    label = { Text(game.nameAr) }
                                )
                            }
                        }
                    }

                    OutlinedTextField(
                        value = titleAr,
                        onValueChange = {
                            titleAr = it
                            errorMsg = null
                        },
                        label = { Text(if (isAccessory) "اسم المنتج" else "عنوان الباقة (مثال: 660 UC)") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("dev_item_title_input")
                    )

                    if (isAccessory) {
                        OutlinedTextField(
                            value = subtitleAr,
                            onValueChange = { subtitleAr = it },
                            label = { Text("وصف مختصر") },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = descriptionAr,
                            onValueChange = { descriptionAr = it },
                            label = { Text("تفاصيل المنتج") },
                            maxLines = 3,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    } else {
                        OutlinedTextField(
                            value = amountText,
                            onValueChange = { amountText = it },
                            label = { Text("تفاصيل الشدات / الجواهر") },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = priceText,
                            onValueChange = {
                                priceText = it
                                errorMsg = null
                            },
                            label = { Text("السعر (ج.م)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("dev_item_price_input")
                        )
                        if (isAccessory) {
                            OutlinedTextField(
                                value = originalPriceText,
                                onValueChange = { originalPriceText = it },
                                label = { Text("قبل الخصم (اختياري)") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    OutlinedTextField(
                        value = badgeAr,
                        onValueChange = { badgeAr = it },
                        label = { Text(if (isAccessory) "شارة العرض (مثال: الأكثر مبيعاً)" else "بونص أو شارة (مثال: +60 بونص)") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = featuredDeal, onCheckedChange = { featuredDeal = it })
                        Text(
                            if (isAccessory) "عرض مميز" else "الأكثر طلباً",
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }

                    if (isAccessory) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(
                                checked = hasOneYearWarranty,
                                onCheckedChange = { hasOneYearWarranty = it },
                                modifier = Modifier.testTag("dev_item_warranty_checkbox")
                            )
                            Text(
                                "يشمل ضمان استبدال سنة (بدون قطع أو كسر ومع العلبة)",
                                style = MaterialTheme.typography.bodySmall
                            )
                        }
                    }

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = active, onCheckedChange = { active = it })
                        Text("متاح للعرض في المتجر", style = MaterialTheme.typography.bodyMedium)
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
            Button(
                onClick = {
                    val cleanTitle = titleAr.trim()
                    val parsedPrice = StoreConfig.normalizeDigits(priceText).toDoubleOrNull()
                    val parsedOld = StoreConfig.normalizeDigits(originalPriceText).toDoubleOrNull()
                    if (cleanTitle.length < 2) {
                        errorMsg = "أدخل اسماً صحيحاً"
                        return@Button
                    }
                    if (parsedPrice == null || parsedPrice <= 0.0) {
                        errorMsg = "أدخل سعراً صحيحاً أكبر من 0"
                        return@Button
                    }
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    val targetId = draft.id ?: "custom_${System.currentTimeMillis()}"
                    onSave(
                        targetId,
                        RemoteCatalogItem(
                            id = targetId,
                            itemKind = draft.itemKind,
                            titleAr = cleanTitle,
                            subtitleAr = subtitleAr.trim().takeIf { it.isNotEmpty() },
                            descriptionAr = descriptionAr.trim().takeIf { it.isNotEmpty() },
                            categoryKey = if (isAccessory) categoryKey else null,
                            gameId = if (!isAccessory) gameId else null,
                            amountText = if (!isAccessory) amountText.trim().ifBlank { cleanTitle } else null,
                            priceEgp = parsedPrice.roundToInt().toDouble(),
                            originalPriceEgp = parsedOld?.takeIf { it > parsedPrice },
                            badgeAr = badgeAr.trim().takeIf { it.isNotEmpty() },
                            imageData = if (isAccessory) imageData.trim().takeIf { it.isNotEmpty() } else null,
                            featuredDeal = featuredDeal,
                            warrantyMonths = if (isAccessory && (hasOneYearWarranty || categoryKey == StoreCategory.WARRANTY.key)) 12 else 0,
                            active = active
                        )
                    )
                },
                enabled = !isProcessingImage,
                modifier = Modifier.testTag("dev_save_item_button")
            ) {
                Text("حفظ")
            }
        },
        dismissButton = {
            TextButton(onClick = ::closeCleanly) {
                Text("إلغاء")
            }
        }
    )
}
