package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddShoppingCart
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.BookmarkAdded
import androidx.compose.material.icons.filled.Diamond
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.model.GameTopUpTitle
import com.example.data.model.SavedGameAccount
import com.example.data.model.TopUpPackage
import com.example.ui.components.StoreCatalogImage
import com.example.ui.components.formatEgp
import com.example.util.ArabicBidi

@Composable
fun GameTopUpScreen(
    games: List<GameTopUpTitle>,
    selectedGameId: String,
    savedAccounts: List<SavedGameAccount>,
    onSelectGame: (String) -> Unit,
    onAddTopUpToCart: (
        game: GameTopUpTitle,
        pkg: TopUpPackage,
        playerId: String,
        serverZone: String?,
        saveAccount: Boolean
    ) -> Unit,
    onGoToCart: () -> Unit
) {
    if (games.isEmpty()) return
    val selectedGame = games.firstOrNull { it.id == selectedGameId } ?: games.first()
    val textToolbar = LocalTextToolbar.current

    DisposableEffect(selectedGame.id) {
        onDispose {
            runCatching { textToolbar.hide() }
        }
    }

    var playerId by remember(selectedGame.id) { mutableStateOf("") }
    var serverZone by remember(selectedGame.id) { mutableStateOf("") }
    var selectedPkgId by remember(selectedGame.id) {
        mutableStateOf(
            selectedGame.packages.firstOrNull { it.popular }?.id
                ?: selectedGame.packages.firstOrNull()?.id.orEmpty()
        )
    }
    var saveAccountChecked by remember(selectedGame.id) { mutableStateOf(true) }

    val matchingSavedAccounts = remember(savedAccounts, selectedGame.id) {
        savedAccounts.filter { it.gameId == selectedGame.id }
    }

    LaunchedEffect(matchingSavedAccounts) {
        if (playerId.isBlank() && matchingSavedAccounts.isNotEmpty()) {
            val first = matchingSavedAccounts.first()
            playerId = first.playerId
            serverZone = first.serverZone.orEmpty()
        }
    }

    val selectedPackage = selectedGame.packages.firstOrNull { it.id == selectedPkgId }
        ?: selectedGame.packages.firstOrNull()

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val packageCols = if (maxWidth >= 600.dp) 3 else 2

        LazyColumn(
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
            modifier = Modifier.fillMaxSize()
        ) {
            item {
                Card(
                    shape = RoundedCornerShape(22.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Box(modifier = Modifier.height(148.dp)) {
                        StoreCatalogImage(
                            imageData = selectedGame.imageData,
                            imageRes = selectedGame.imageRes ?: R.drawable.img_gaming_topup,
                            fallbackIcon = Icons.Filled.SportsEsports,
                            accentColor = selectedGame.accentColor,
                            contentDescription = selectedGame.nameAr,
                            iconSize = 54.dp,
                            modifier = Modifier.fillMaxSize()
                        )
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(
                                    Brush.horizontalGradient(
                                        colors = listOf(Color(0x440B1120), Color(0x990B1120), Color(0xEB0B1120))
                                    )
                                )
                        )
                        Column(
                            verticalArrangement = Arrangement.Center,
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(18.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = Icons.Filled.Bolt,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.secondary,
                                    modifier = Modifier.size(20.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = ArabicBidi.formatMixed("شحن ${ArabicBidi.autoIsolate(selectedGame.nameAr)}"),
                                    style = MaterialTheme.typography.titleLarge,
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = ArabicBidi.formatMixed("${selectedGame.currencyNameAr} • ${selectedGame.deliveryTimeAr}"),
                                style = MaterialTheme.typography.bodySmall,
                                color = Color.White.copy(alpha = 0.88f)
                            )
                        }
                    }
                }
            }

            item {
                Text(
                    text = "1. اختر اللعبة",
                    style = MaterialTheme.typography.titleMedium
                )
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(games, key = { it.id }) { game ->
                        val isSelected = game.id == selectedGame.id
                        FilterChip(
                            selected = isSelected,
                            onClick = { onSelectGame(game.id) },
                            label = {
                                Text(
                                    text = ArabicBidi.formatMixed(game.nameAr),
                                    style = MaterialTheme.typography.labelLarge
                                )
                            },
                            leadingIcon = {
                                Icon(
                                    imageVector = Icons.Filled.SportsEsports,
                                    contentDescription = null,
                                    tint = if (isSelected) MaterialTheme.colorScheme.onPrimary else game.accentColor,
                                    modifier = Modifier.size(18.dp)
                                )
                            },
                            modifier = Modifier.testTag("select_game_${game.id}")
                        )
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
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.padding(16.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = ArabicBidi.formatMixed("2. بيانات حساب ${ArabicBidi.autoIsolate(selectedGame.nameAr)}"),
                                style = MaterialTheme.typography.titleMedium
                            )
                            Text(
                                text = ArabicBidi.formatMixed(selectedGame.deliveryTimeAr),
                                style = MaterialTheme.typography.labelSmall,
                                color = selectedGame.accentColor
                            )
                        }

                        if (matchingSavedAccounts.isNotEmpty()) {
                            Text(
                                text = "حساباتك المحفوظة:",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(matchingSavedAccounts, key = { it.id }) { account ->
                                    Surface(
                                        color = if (playerId == account.playerId) {
                                            MaterialTheme.colorScheme.primaryContainer
                                        } else {
                                            MaterialTheme.colorScheme.surface
                                        },
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(12.dp))
                                            .clickable {
                                                playerId = account.playerId
                                                serverZone = account.serverZone.orEmpty()
                                            }
                                            .testTag("saved_id_chip_${account.id}")
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                                        ) {
                                            Icon(
                                                imageVector = Icons.Filled.BookmarkAdded,
                                                contentDescription = null,
                                                tint = MaterialTheme.colorScheme.primary,
                                                modifier = Modifier.size(16.dp)
                                            )
                                            Spacer(modifier = Modifier.width(6.dp))
                                            Text(
                                                text = account.nickname?.let { "$it (${account.playerId})" }
                                                    ?: account.playerId,
                                                style = MaterialTheme.typography.labelMedium
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        OutlinedTextField(
                            value = playerId,
                            onValueChange = { playerId = it },
                            label = { Text(ArabicBidi.formatMixed(selectedGame.idPlaceholderAr)) },
                            leadingIcon = {
                                Icon(Icons.Filled.Person, contentDescription = null)
                            },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("player_id_input")
                        )

                        if (selectedGame.requiresServerZone) {
                            OutlinedTextField(
                                value = serverZone,
                                onValueChange = { serverZone = it },
                                label = { Text(ArabicBidi.formatMixed(selectedGame.zonePlaceholderAr)) },
                                singleLine = true,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("server_zone_input")
                            )
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .clickable { saveAccountChecked = !saveAccountChecked }
                        ) {
                            Checkbox(
                                checked = saveAccountChecked,
                                onCheckedChange = { saveAccountChecked = it }
                            )
                            Text(
                                text = "حفظ المعرّف في حسابي لتسهيل الشحن لاحقاً",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            item {
                Text(
                    text = ArabicBidi.formatMixed("3. اختر الباقة (${selectedGame.currencyNameAr})"),
                    style = MaterialTheme.typography.titleMedium
                )
            }

            if (selectedGame.packages.isEmpty()) {
                item {
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "لم تتم إضافة باقات شحن لهذه اللعبة بعد.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(18.dp)
                        )
                    }
                }
            } else {
                val pkgRows = selectedGame.packages.chunked(packageCols)
                items(pkgRows) { rowPkgs ->
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        rowPkgs.forEach { pkg ->
                            val isChosen = pkg.id == selectedPackage?.id
                            TopUpPackageCard(
                                pkg = pkg,
                                accentColor = selectedGame.accentColor,
                                selected = isChosen,
                                onClick = { selectedPkgId = pkg.id },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        repeat(packageCols - rowPkgs.size) {
                            Spacer(modifier = Modifier.weight(1f))
                        }
                    }
                }
            }

            if (selectedPackage != null) {
                item {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Button(
                            onClick = {
                                onAddTopUpToCart(
                                    selectedGame,
                                    selectedPackage,
                                    playerId,
                                    serverZone.takeIf { selectedGame.requiresServerZone },
                                    saveAccountChecked
                                )
                            },
                            shape = RoundedCornerShape(16.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary
                            ),
                            modifier = Modifier
                                .weight(1f)
                                .height(54.dp)
                                .testTag("add_topup_to_cart_button")
                        ) {
                            Icon(
                                imageVector = Icons.Filled.AddShoppingCart,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "أضف للسلة (${formatEgp(selectedPackage.priceEgp)})",
                                style = MaterialTheme.typography.titleSmall
                            )
                        }

                        Surface(
                            color = MaterialTheme.colorScheme.secondaryContainer,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier
                                .height(54.dp)
                                .clip(RoundedCornerShape(16.dp))
                                .clickable(onClick = onGoToCart)
                                .testTag("topup_go_to_cart_button")
                        ) {
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier.padding(horizontal = 16.dp)
                            ) {
                                Text(
                                    text = "للسلة",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onSecondaryContainer
                                )
                            }
                        }
                    }
                }
            }

            item { Spacer(modifier = Modifier.height(16.dp)) }
        }
    }
}

@Composable
private fun TopUpPackageCard(
    pkg: TopUpPackage,
    accentColor: Color,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(
            containerColor = if (selected) {
                accentColor.copy(alpha = 0.14f)
            } else {
                MaterialTheme.colorScheme.surfaceContainer
            }
        ),
        border = BorderStroke(
            width = if (selected) 2.dp else 1.dp,
            color = if (selected) accentColor else MaterialTheme.colorScheme.outline.copy(alpha = 0.25f)
        ),
        modifier = modifier
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
            .testTag("topup_pkg_${pkg.id}")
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
                Icon(
                    imageVector = Icons.Filled.Diamond,
                    contentDescription = null,
                    tint = accentColor,
                    modifier = Modifier.size(20.dp)
                )
                if (pkg.bonusText != null) {
                    Surface(
                        color = accentColor,
                        shape = RoundedCornerShape(50.dp)
                    ) {
                        Text(
                            text = ArabicBidi.formatMixed(pkg.bonusText),
                            style = MaterialTheme.typography.labelSmall,
                            color = Color.White,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                        )
                    }
                }
            }
            Text(
                text = ArabicBidi.formatMixed(pkg.label),
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = ArabicBidi.formatMixed(pkg.amountText),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = formatEgp(pkg.priceEgp),
                style = MaterialTheme.typography.titleMedium,
                color = if (selected) accentColor else MaterialTheme.colorScheme.primary,
                fontWeight = FontWeight.Bold
            )
        }
    }
}
