package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.Percent
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.model.AnnouncementKind
import com.example.data.model.GameTopUpTitle
import com.example.data.model.OrderStatus
import com.example.data.model.RemoteCatalogItem
import com.example.data.model.StoreAnnouncement
import com.example.data.model.StoreOrder
import com.example.data.model.StorePromoCode
import com.example.ui.components.StoreCatalogImage
import com.example.ui.components.formatEgp
import com.example.ui.theme.AmberWarning
import com.example.ui.theme.CoralError
import com.example.ui.theme.EmeraldSuccess
import com.example.ui.viewmodel.UiState

@Composable
fun DeveloperMarketingTab(
    adminOrdersState: UiState<List<StoreOrder>>,
    remoteCatalogItems: List<RemoteCatalogItem>,
    livePromos: List<StorePromoCode>,
    allAnnouncements: List<StoreAnnouncement>,
    games: List<GameTopUpTitle>,
    onSaveFlashOffer: (String, RemoteCatalogItem, () -> Unit) -> Unit,
    onDeleteFlashOffer: (String) -> Unit,
    onSavePromo: (String, StorePromoCode, () -> Unit) -> Unit,
    onDeletePromo: (String) -> Unit,
    onPublishAnnouncement: (String, StoreAnnouncement, Boolean, () -> Unit) -> Unit,
    onDeleteAnnouncement: (String) -> Unit
) {
    var mode by remember { mutableStateOf("offers") }
    var editingOffer by remember { mutableStateOf<RemoteCatalogItem?>(null) }
    var showNewOfferDialog by remember { mutableStateOf(false) }
    var editingPromo by remember { mutableStateOf<StorePromoCode?>(null) }
    var showNewPromoDialog by remember { mutableStateOf(false) }
    var editingAnnouncement by remember { mutableStateOf<StoreAnnouncement?>(null) }
    var showNewAnnouncementDialog by remember { mutableStateOf(false) }

    val flashOfferItems = remember(remoteCatalogItems) {
        remoteCatalogItems.filter { it.itemKind == "flash_offer" }
    }

    val orders = (adminOrdersState as? UiState.Success)?.data.orEmpty()
    val confirmedRevenue = remember(orders) {
        orders.filter {
            val st = OrderStatus.fromKey(it.status)
            st == OrderStatus.PROCESSING || st == OrderStatus.COMPLETED
        }.sumOf { it.totalAmount }
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            Surface(
                color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f),
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.padding(14.dp)
                ) {
                    Column {
                        Text("إيرادات الطلبات المؤكدة", style = MaterialTheme.typography.labelMedium)
                        Text(
                            text = formatEgp(confirmedRevenue),
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("النشاط التسويقي", style = MaterialTheme.typography.labelMedium)
                        Text(
                            text = "${flashOfferItems.count { it.active }} عرض • ${livePromos.count { it.active }} برومو • ${allAnnouncements.size} رسالة",
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
            }
        }

        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                FilterChip(
                    selected = mode == "offers",
                    onClick = { mode = "offers" },
                    label = { Text("العروض والخصومات") }
                )
                FilterChip(
                    selected = mode == "promos",
                    onClick = { mode = "promos" },
                    label = { Text("البرومو كود") }
                )
                FilterChip(
                    selected = mode == "messages",
                    onClick = { mode = "messages" },
                    label = { Text("رسائل العملاء") }
                )
            }
        }

        item {
            Button(
                onClick = {
                    when (mode) {
                        "offers" -> showNewOfferDialog = true
                        "promos" -> showNewPromoDialog = true
                        else -> showNewAnnouncementDialog = true
                    }
                },
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("dev_marketing_add_button")
            ) {
                Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    when (mode) {
                        "offers" -> "إضافة عرض أو خصم جديد"
                        "promos" -> "إضافة برومو كود جديد"
                        else -> "إرسال رسالة / إشعار لكل العملاء"
                    }
                )
            }
        }

        when (mode) {
            "offers" -> {
                if (flashOfferItems.isEmpty()) {
                    item {
                        EmptyMarketingBox("لم يتم إنشاء عروض خاصة بعد — اضغط الزر أعلاه لإضافة عرض أو خصم مميز يظهر بأعلى المتجر.")
                    }
                } else {
                    items(flashOfferItems, key = { it.id }) { offer ->
                        Card(
                            shape = RoundedCornerShape(14.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(12.dp)
                            ) {
                                Box(modifier = Modifier.size(48.dp).clip(RoundedCornerShape(10.dp))) {
                                    StoreCatalogImage(
                                        imageData = offer.imageData,
                                        imageRes = null,
                                        fallbackIcon = Icons.Filled.LocalOffer,
                                        accentColor = AmberWarning,
                                        contentDescription = offer.titleAr,
                                        iconSize = 24.dp,
                                        modifier = Modifier.fillMaxSize()
                                    )
                                }
                                Spacer(modifier = Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(offer.titleAr, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                    val oldPart = offer.originalPriceEgp?.let { " (بدلاً من ${formatEgp(it)})" } ?: ""
                                    Text(
                                        text = "${formatEgp(offer.priceEgp)}$oldPart",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EmeraldSuccess
                                    )
                                }
                                IconButton(onClick = { editingOffer = offer }) {
                                    Icon(Icons.Filled.Edit, contentDescription = "تعديل العرض")
                                }
                                IconButton(onClick = { onDeleteFlashOffer(offer.id) }) {
                                    Icon(Icons.Filled.DeleteOutline, contentDescription = "حذف العرض", tint = CoralError)
                                }
                            }
                        }
                    }
                }
            }

            "promos" -> {
                if (livePromos.isEmpty()) {
                    item {
                        EmptyMarketingBox("الأكواد الافتراضية (4R10 و TECH10 و GAMER50) فعالة حالياً — يمكنك إضافة أي كود خصم مخصص من الزر أعلاه.")
                    }
                } else {
                    items(livePromos, key = { it.id }) { promo ->
                        Card(
                            shape = RoundedCornerShape(14.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(12.dp)
                            ) {
                                Surface(
                                    color = MaterialTheme.colorScheme.secondaryContainer,
                                    shape = RoundedCornerShape(10.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.Percent,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.onSecondaryContainer,
                                        modifier = Modifier.padding(10.dp).size(20.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = promo.code,
                                        style = MaterialTheme.typography.titleSmall,
                                        fontWeight = FontWeight.Bold
                                    )
                                    Text(
                                        text = promo.descriptionAr,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                Switch(
                                    checked = promo.active,
                                    onCheckedChange = { enabled ->
                                        onSavePromo(promo.id, promo.copy(active = enabled)) {}
                                    }
                                )
                                IconButton(onClick = { editingPromo = promo }) {
                                    Icon(Icons.Filled.Edit, contentDescription = "تعديل الكود")
                                }
                                IconButton(onClick = { onDeletePromo(promo.id) }) {
                                    Icon(Icons.Filled.DeleteOutline, contentDescription = "حذف الكود", tint = CoralError)
                                }
                            }
                        }
                    }
                }
            }

            else -> {
                if (allAnnouncements.isEmpty()) {
                    item {
                        EmptyMarketingBox("لم ترسل رسائل جماعية للعملاء بعد — أرسل إعلاناً عن عرض جديد أو منتج مضاف الآن.")
                    }
                } else {
                    items(allAnnouncements, key = { it.id }) { ann ->
                        val kind = AnnouncementKind.fromKey(ann.kind)
                        Card(
                            shape = RoundedCornerShape(14.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(12.dp)
                            ) {
                                Surface(
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                    shape = RoundedCornerShape(10.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.Campaign,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                        modifier = Modifier.padding(10.dp).size(20.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${kind.labelAr} • ${ann.titleAr}", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                    Text(ann.bodyAr, style = MaterialTheme.typography.bodySmall, maxLines = 2, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                IconButton(onClick = { editingAnnouncement = ann }) {
                                    Icon(Icons.Filled.Edit, contentDescription = "تعديل الرسالة")
                                }
                                IconButton(onClick = { onDeleteAnnouncement(ann.id) }) {
                                    Icon(Icons.Filled.DeleteOutline, contentDescription = "حذف الرسالة", tint = CoralError)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showNewOfferDialog || editingOffer != null) {
        FlashOfferEditorDialog(
            existing = editingOffer,
            onDismiss = {
                showNewOfferDialog = false
                editingOffer = null
            },
            onSave = { offerId, item ->
                onSaveFlashOffer(offerId, item) {
                    showNewOfferDialog = false
                    editingOffer = null
                }
            }
        )
    }

    if (showNewPromoDialog || editingPromo != null) {
        PromoCodeEditorDialog(
            existing = editingPromo,
            onDismiss = {
                showNewPromoDialog = false
                editingPromo = null
            },
            onSave = { promoId, promo ->
                onSavePromo(promoId, promo) {
                    showNewPromoDialog = false
                    editingPromo = null
                }
            }
        )
    }

    if (showNewAnnouncementDialog || editingAnnouncement != null) {
        AnnouncementEditorDialog(
            existing = editingAnnouncement,
            games = games,
            onDismiss = {
                showNewAnnouncementDialog = false
                editingAnnouncement = null
            },
            onSave = { annId, ann, isEdit ->
                onPublishAnnouncement(annId, ann, isEdit) {
                    showNewAnnouncementDialog = false
                    editingAnnouncement = null
                }
            }
        )
    }
}

@Composable
private fun EmptyMarketingBox(message: String) {
    Surface(
        color = MaterialTheme.colorScheme.surfaceContainer,
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Text(
            text = message,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(18.dp)
        )
    }
}
