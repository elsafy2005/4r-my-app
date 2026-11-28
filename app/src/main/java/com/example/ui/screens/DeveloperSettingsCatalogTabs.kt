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
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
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
import com.example.data.catalog.StoreCatalog
import com.example.data.model.GameTopUpTitle
import com.example.data.model.LiveStoreSettings
import com.example.data.model.ProductItem
import com.example.data.model.RemoteCatalogItem
import com.example.ui.components.StoreCatalogImage
import com.example.ui.components.categoryIconForKey
import com.example.ui.components.formatEgp
import com.example.ui.theme.CoralError
import kotlin.math.roundToInt

@Composable
fun DeveloperCatalogTab(
    accessories: List<ProductItem>,
    games: List<GameTopUpTitle>,
    remoteCatalogItems: List<RemoteCatalogItem>,
    storeSettings: LiveStoreSettings,
    onOpenEditor: (CatalogEditDraft) -> Unit,
    onOpenGameEditor: (GameEditDraft) -> Unit,
    onDeleteCustomItem: (String) -> Unit
) {
    var mode by remember { mutableStateOf("accessories") }
    val baseAccIds = remember { StoreCatalog.accessories.map { it.id }.toSet() }
    val baseGameIds = remember { StoreCatalog.games.map { it.id }.toSet() }
    val basePkgIds = remember { StoreCatalog.games.flatMap { g -> g.packages.map { it.id } }.toSet() }
    val remoteById = remember(remoteCatalogItems) { remoteCatalogItems.associateBy { it.id } }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                FilterChip(
                    selected = mode == "accessories",
                    onClick = { mode = "accessories" },
                    label = { Text("الإكسسوارات (${accessories.size})") }
                )
                FilterChip(
                    selected = mode == "topups",
                    onClick = { mode = "topups" },
                    label = { Text("الباقات") }
                )
                FilterChip(
                    selected = mode == "games",
                    onClick = { mode = "games" },
                    label = { Text("الألعاب (${games.size})") }
                )
            }
        }

        item {
            Button(
                onClick = {
                    when (mode) {
                        "accessories" -> onOpenEditor(CatalogEditDraft(id = null, itemKind = "accessory"))
                        "topups" -> onOpenEditor(
                            CatalogEditDraft(
                                id = null,
                                itemKind = "topup_package",
                                gameId = games.firstOrNull()?.id ?: "pubg"
                            )
                        )
                        else -> onOpenGameEditor(GameEditDraft(id = null))
                    }
                },
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("dev_add_catalog_item_button")
            ) {
                Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    when (mode) {
                        "accessories" -> "إضافة منتج إكسسوار جديد"
                        "topups" -> "إضافة باقة شحن جديدة"
                        else -> "إضافة لعبة جديدة"
                    }
                )
            }
        }

        when (mode) {
            "accessories" -> {
                items(accessories, key = { it.id }) { product ->
                    val isCustom = product.id !in baseAccIds
                    Card(
                        shape = RoundedCornerShape(14.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(12.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(44.dp)
                                    .clip(RoundedCornerShape(10.dp))
                            ) {
                                StoreCatalogImage(
                                    imageData = product.imageData,
                                    imageRes = product.imageRes,
                                    fallbackIcon = categoryIconForKey(product.categoryKey),
                                    accentColor = product.accentColor,
                                    contentDescription = product.titleAr,
                                    iconSize = 22.dp,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                            Spacer(modifier = Modifier.width(10.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(product.titleAr, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                Text(
                                    text = "${storeSettings.labelForCategoryKey(product.categoryKey)} • ${formatEgp(product.priceEgp)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.primary
                                )
                            }
                            IconButton(
                                onClick = {
                                    onOpenEditor(
                                        CatalogEditDraft(
                                            id = product.id,
                                            itemKind = "accessory",
                                            titleAr = product.titleAr,
                                            subtitleAr = product.subtitleAr,
                                            descriptionAr = product.descriptionAr,
                                            categoryKey = product.categoryKey,
                                            priceText = "${product.priceEgp.roundToInt()}",
                                            originalPriceText = product.originalPriceEgp?.roundToInt()?.toString().orEmpty(),
                                            badgeAr = product.badgeAr.orEmpty(),
                                            imageData = remoteById[product.id]?.imageData ?: product.imageData.orEmpty(),
                                            fallbackImageRes = product.imageRes,
                                            featuredDeal = product.featuredDeal,
                                            warrantyMonths = product.warrantyMonths,
                                            active = remoteById[product.id]?.active ?: true
                                        )
                                    )
                                }
                            ) {
                                Icon(Icons.Filled.Edit, contentDescription = "تعديل المنتج")
                            }
                            if (isCustom) {
                                IconButton(onClick = { onDeleteCustomItem(product.id) }) {
                                    Icon(Icons.Filled.DeleteOutline, contentDescription = "حذف المنتج", tint = CoralError)
                                }
                            }
                        }
                    }
                }
            }

            "games" -> {
                items(games, key = { it.id }) { game ->
                    val isCustom = game.id !in baseGameIds
                    Card(
                        shape = RoundedCornerShape(14.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(12.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(48.dp)
                                    .clip(RoundedCornerShape(12.dp))
                            ) {
                                StoreCatalogImage(
                                    imageData = game.imageData,
                                    imageRes = game.imageRes,
                                    fallbackIcon = Icons.Filled.SportsEsports,
                                    accentColor = game.accentColor,
                                    contentDescription = game.nameAr,
                                    iconSize = 24.dp,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                            Spacer(modifier = Modifier.width(10.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(game.nameAr, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                Text(
                                    text = "${game.currencyNameAr} • ${game.packages.size} باقة",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.primary
                                )
                            }
                            IconButton(
                                onClick = {
                                    onOpenGameEditor(
                                        GameEditDraft(
                                            id = game.id,
                                            nameAr = game.nameAr,
                                            nameEn = game.nameEn,
                                            currencyNameAr = game.currencyNameAr,
                                            deliveryTimeAr = game.deliveryTimeAr,
                                            idPlaceholderAr = game.idPlaceholderAr,
                                            zonePlaceholderAr = game.zonePlaceholderAr,
                                            requiresServerZone = game.requiresServerZone,
                                            imageData = remoteById[game.id]?.imageData ?: game.imageData.orEmpty(),
                                            fallbackImageRes = game.imageRes,
                                            active = remoteById[game.id]?.active ?: true
                                        )
                                    )
                                }
                            ) {
                                Icon(Icons.Filled.Edit, contentDescription = "تعديل اللعبة")
                            }
                            if (isCustom) {
                                IconButton(onClick = { onDeleteCustomItem(game.id) }) {
                                    Icon(Icons.Filled.DeleteOutline, contentDescription = "حذف اللعبة", tint = CoralError)
                                }
                            }
                        }
                    }
                }
            }

            else -> {
                games.forEach { game ->
                    item(key = "header_${game.id}") {
                        Text(
                            text = "${game.nameAr} (${game.currencyNameAr})",
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.padding(top = 6.dp)
                        )
                    }
                    items(game.packages, key = { "${game.id}_${it.id}" }) { pkg ->
                        val isCustom = pkg.id !in basePkgIds
                        Card(
                            shape = RoundedCornerShape(14.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(12.dp)
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${pkg.label} — ${pkg.amountText}", style = MaterialTheme.typography.titleSmall)
                                    Text(formatEgp(pkg.priceEgp), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                                }
                                IconButton(
                                    onClick = {
                                        onOpenEditor(
                                            CatalogEditDraft(
                                                id = pkg.id,
                                                itemKind = "topup_package",
                                                titleAr = pkg.label,
                                                gameId = game.id,
                                                amountText = pkg.amountText,
                                                priceText = "${pkg.priceEgp.roundToInt()}",
                                                badgeAr = pkg.bonusText.orEmpty(),
                                                featuredDeal = pkg.popular,
                                                active = remoteById[pkg.id]?.active ?: true
                                            )
                                        )
                                    }
                                ) {
                                    Icon(Icons.Filled.Edit, contentDescription = "تعديل الباقة")
                                }
                                if (isCustom) {
                                    IconButton(onClick = { onDeleteCustomItem(pkg.id) }) {
                                        Icon(Icons.Filled.DeleteOutline, contentDescription = "حذف الباقة", tint = CoralError)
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
