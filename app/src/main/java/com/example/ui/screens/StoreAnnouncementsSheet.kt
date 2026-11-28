package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.NotificationsNone
import androidx.compose.material.icons.filled.PushPin
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.data.model.AnnouncementKind
import com.example.data.model.StoreAnnouncement
import com.example.ui.components.StoreCatalogImage
import com.example.ui.theme.AmberWarning
import com.example.ui.theme.EmeraldSuccess
import com.example.util.ArabicBidi
import java.text.SimpleDateFormat
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun StoreAnnouncementsSheet(
    announcements: List<StoreAnnouncement>,
    onDismiss: () -> Unit,
    onCopyPromoCode: (String) -> Unit,
    onNavigateToGame: (String) -> Unit,
    onNavigateToCategory: (String) -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val clipboard = LocalClipboardManager.current

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 18.dp)
                .padding(bottom = 28.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Surface(
                    color = MaterialTheme.colorScheme.primaryContainer,
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(
                        imageVector = Icons.Filled.Campaign,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onPrimaryContainer,
                        modifier = Modifier.padding(8.dp).size(22.dp)
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = ArabicBidi.formatMixed("رسائل وعروض متجر 4R"),
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "أحدث الخصومات والمنتجات الجديدة والتنبيهات الفورية",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            if (announcements.isEmpty()) {
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(28.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.NotificationsNone,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(40.dp)
                        )
                        Text(
                            text = "لا توجد رسائل أو عروض منشورة حالياً",
                            style = MaterialTheme.typography.titleSmall,
                            textAlign = TextAlign.Center
                        )
                        Text(
                            text = "تابع هنا لمعرفة أحدث أكواد الخصم والمنتجات المضافة.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            } else {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    contentPadding = PaddingValues(bottom = 12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    items(announcements, key = { it.id }) { item ->
                        AnnouncementCardItem(
                            announcement = item,
                            onCopyCode = { code ->
                                clipboard.setText(AnnotatedString(code))
                                onCopyPromoCode(code)
                            },
                            onOpenGame = { gameId ->
                                onDismiss()
                                onNavigateToGame(gameId)
                            },
                            onOpenCategory = { catKey ->
                                onDismiss()
                                onNavigateToCategory(catKey)
                            }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AnnouncementCardItem(
    announcement: StoreAnnouncement,
    onCopyCode: (String) -> Unit,
    onOpenGame: (String) -> Unit,
    onOpenCategory: (String) -> Unit
) {
    val kind = AnnouncementKind.fromKey(announcement.kind)
    val accent = when (kind) {
        AnnouncementKind.OFFER -> AmberWarning
        AnnouncementKind.PRODUCT -> EmeraldSuccess
        AnnouncementKind.ALERT -> MaterialTheme.colorScheme.primary
    }
    val dateLabel = announcement.createdAt?.toDate()?.let {
        SimpleDateFormat("dd MMM • hh:mm a", Locale("ar")).format(it)
    }.orEmpty()

    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        border = if (announcement.pinned) BorderStroke(1.2.dp, accent.copy(alpha = 0.55f)) else null,
        modifier = Modifier
            .fillMaxWidth()
            .testTag("announcement_card_${announcement.id}")
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.padding(14.dp)
        ) {
            if (!announcement.imageData.isNullOrBlank()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(140.dp)
                        .clip(RoundedCornerShape(14.dp))
                ) {
                    StoreCatalogImage(
                        imageData = announcement.imageData,
                        imageRes = null,
                        fallbackIcon = Icons.Filled.Campaign,
                        accentColor = accent,
                        contentDescription = announcement.titleAr,
                        modifier = Modifier.fillMaxSize()
                    )
                }
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Surface(
                    color = accent.copy(alpha = 0.16f),
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                    ) {
                        Icon(
                            imageVector = when (kind) {
                                AnnouncementKind.OFFER -> Icons.Filled.LocalOffer
                                AnnouncementKind.PRODUCT -> Icons.Filled.ShoppingBag
                                AnnouncementKind.ALERT -> Icons.Filled.Campaign
                            },
                            contentDescription = null,
                            tint = accent,
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = kind.labelAr,
                            style = MaterialTheme.typography.labelSmall,
                            color = accent
                        )
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (announcement.pinned) {
                        Icon(
                            imageVector = Icons.Filled.PushPin,
                            contentDescription = "مثبت",
                            tint = accent,
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                    }
                    if (dateLabel.isNotEmpty()) {
                        Text(
                            text = dateLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            Text(
                text = ArabicBidi.formatMixed(announcement.titleAr),
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )

            Text(
                text = ArabicBidi.formatMixed(announcement.bodyAr),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                if (!announcement.promoCode.isNullOrBlank()) {
                    OutlinedButton(
                        onClick = { onCopyCode(announcement.promoCode) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Filled.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(ArabicBidi.formatMixed("نسخ كود ${ArabicBidi.ltr(announcement.promoCode)}"))
                    }
                }
                if (!announcement.targetGameId.isNullOrBlank()) {
                    Button(
                        onClick = { onOpenGame(announcement.targetGameId) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Filled.SportsEsports, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("افتح الشحن")
                    }
                } else if (!announcement.targetCategoryKey.isNullOrBlank()) {
                    Button(
                        onClick = { onOpenCategory(announcement.targetCategoryKey) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("تصفح القسم")
                    }
                }
            }
        }
    }
}
