package com.example.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.RestartAlt
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.model.RemoteCatalogItem
import com.example.data.model.StoreUiSlots
import com.example.ui.components.StoreCatalogImage
import com.example.ui.components.encodePickedImageToDataUri
import com.example.ui.theme.CoralError
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun DeveloperUiImagesTab(
    uiSlots: Map<String, RemoteCatalogItem>,
    onSaveSlot: (slotId: String, item: RemoteCatalogItem) -> Unit,
    onResetSlot: (slotId: String) -> Unit
) {
    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            Text(
                text = "تغيير صور الواجهة وصفحة المتجر",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "يمكنك رفع صورة من جهازك أو وضع رابط صورة مباشر لتحديث واجهة المتجر للعملاء فوراً.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        item {
            UiBannerSlotEditorCard(
                slotId = StoreUiSlots.HERO_BANNER,
                sectionTitle = "البانر الرئيسي (واجهة المتجر)",
                defaultTitle = "متجر التقنية والألعاب المتكامل",
                defaultSubtitle = "شحن مجاني للإكسسوارات فوق الحد المحدد",
                defaultBadge = "كود 4R10 لخصم 10% • فودافون كاش & إنستاباي",
                defaultRes = R.drawable.img_hero_banner,
                fallbackIcon = Icons.Filled.Image,
                existing = uiSlots[StoreUiSlots.HERO_BANNER],
                showBadgeField = true,
                onSave = onSaveSlot,
                onReset = onResetSlot
            )
        }

        item {
            UiBannerSlotEditorCard(
                slotId = StoreUiSlots.ACCESSORIES_BANNER,
                sectionTitle = "بطاقة قسم إكسسوارات الموبايل",
                defaultTitle = "إكسسوارات الموبايل",
                defaultSubtitle = "شواحن، سماعات، تبريد",
                defaultBadge = "",
                defaultRes = R.drawable.img_accessories_showcase,
                fallbackIcon = Icons.Filled.Storefront,
                existing = uiSlots[StoreUiSlots.ACCESSORIES_BANNER],
                showBadgeField = false,
                onSave = onSaveSlot,
                onReset = onResetSlot
            )
        }

        item {
            UiBannerSlotEditorCard(
                slotId = StoreUiSlots.GAMING_BANNER,
                sectionTitle = "بطاقة قسم شحن الألعاب",
                defaultTitle = "شحن الألعاب",
                defaultSubtitle = "UC • Diamonds • PSN",
                defaultBadge = "",
                defaultRes = R.drawable.img_gaming_topup,
                fallbackIcon = Icons.Filled.SportsEsports,
                existing = uiSlots[StoreUiSlots.GAMING_BANNER],
                showBadgeField = false,
                onSave = onSaveSlot,
                onReset = onResetSlot
            )
        }

        item {
            UiBannerSlotEditorCard(
                slotId = StoreUiSlots.STORE_LOGO,
                sectionTitle = "شعار / صورة الهيدر الخاصة بالمتجر",
                defaultTitle = "4R Store",
                defaultSubtitle = "إكسسوارات أصلية وشحن ألعاب بأفضل الأسعار",
                defaultBadge = "",
                defaultRes = null,
                fallbackIcon = Icons.Filled.Storefront,
                existing = uiSlots[StoreUiSlots.STORE_LOGO],
                showBadgeField = false,
                onSave = onSaveSlot,
                onReset = onResetSlot
            )
        }
    }
}

@Composable
private fun UiBannerSlotEditorCard(
    slotId: String,
    sectionTitle: String,
    defaultTitle: String,
    defaultSubtitle: String,
    defaultBadge: String,
    defaultRes: Int?,
    fallbackIcon: ImageVector,
    existing: RemoteCatalogItem?,
    showBadgeField: Boolean,
    onSave: (String, RemoteCatalogItem) -> Unit,
    onReset: (String) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    var titleText by remember(existing?.titleAr) { mutableStateOf(existing?.titleAr ?: defaultTitle) }
    var subtitleText by remember(existing?.subtitleAr) { mutableStateOf(existing?.subtitleAr ?: defaultSubtitle) }
    var badgeText by remember(existing?.badgeAr) { mutableStateOf(existing?.badgeAr ?: defaultBadge) }
    var imageData by remember(existing?.imageData) { mutableStateOf(existing?.imageData.orEmpty()) }
    var encodingError by remember { mutableStateOf<String?>(null) }

    val picker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            scope.launch {
                val encoded = withContext(Dispatchers.IO) { encodePickedImageToDataUri(context, uri) }
                if (encoded != null) {
                    imageData = encoded
                    encodingError = null
                } else {
                    encodingError = "تعذر ضغط الصورة المختارة"
                }
            }
        }
    }

    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier
            .fillMaxWidth()
            .testTag("ui_slot_card_$slotId")
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.padding(14.dp)
        ) {
            Text(sectionTitle, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(120.dp)
                    .clip(RoundedCornerShape(14.dp))
            ) {
                StoreCatalogImage(
                    imageData = imageData.ifBlank { null },
                    imageRes = defaultRes,
                    fallbackIcon = fallbackIcon,
                    accentColor = MaterialTheme.colorScheme.primary,
                    contentDescription = sectionTitle,
                    modifier = Modifier.fillMaxSize()
                )
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = {
                        picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                    },
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Filled.PhotoLibrary, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("اختر من الهاتف")
                }
                if (existing != null || imageData.isNotBlank()) {
                    OutlinedButton(
                        onClick = {
                            imageData = ""
                            titleText = defaultTitle
                            subtitleText = defaultSubtitle
                            badgeText = defaultBadge
                            onReset(slotId)
                        },
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Filled.RestartAlt, contentDescription = null, tint = CoralError, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("استعادة", color = CoralError)
                    }
                }
            }

            OutlinedTextField(
                value = if (imageData.startsWith("data:image")) "" else imageData,
                onValueChange = { imageData = it },
                label = { Text("أو رابط صورة مباشر (https://...)") },
                placeholder = {
                    if (imageData.startsWith("data:image")) Text("تم رفع صورة من الهاتف بنجاح ✓") else Text("https://...")
                },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = titleText,
                onValueChange = { titleText = it },
                label = { Text("العنوان الظاهر") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = subtitleText,
                onValueChange = { subtitleText = it },
                label = { Text("الوصف المختصر") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            if (showBadgeField) {
                OutlinedTextField(
                    value = badgeText,
                    onValueChange = { badgeText = it },
                    label = { Text("شريط العرض العلوي (Badge)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            if (!encodingError.isNullOrBlank()) {
                Text(encodingError.orEmpty(), color = CoralError, style = MaterialTheme.typography.bodySmall)
            }

            Button(
                onClick = {
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    onSave(
                        slotId,
                        RemoteCatalogItem(
                            id = slotId,
                            itemKind = "ui_banner",
                            titleAr = titleText.trim().ifBlank { defaultTitle },
                            subtitleAr = subtitleText.trim().takeIf { it.isNotEmpty() },
                            badgeAr = if (showBadgeField) badgeText.trim().takeIf { it.isNotEmpty() } else null,
                            imageData = imageData.trim().takeIf { it.isNotEmpty() },
                            priceEgp = 0.0,
                            active = true
                        )
                    )
                },
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("حفظ وتحديث الواجهة")
            }
        }
    }
}
