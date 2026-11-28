package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.config.StoreConfig
import com.example.data.model.LiveStoreSettings
import com.example.data.model.StoreCategory
import com.example.ui.theme.CoralError
import kotlin.math.roundToInt

@Composable
fun DeveloperSettingsTab(
    storeSettings: LiveStoreSettings,
    currentUsername: String,
    onSaveSettings: (LiveStoreSettings) -> Unit,
    onOpenChangeAuth: () -> Unit,
    onLock: () -> Unit
) {
    var shippingFeeText by remember(storeSettings.shippingFeeEgp) {
        mutableStateOf("${storeSettings.shippingFeeEgp.roundToInt()}")
    }
    var freeThresholdText by remember(storeSettings.freeShippingThresholdEgp) {
        mutableStateOf("${storeSettings.freeShippingThresholdEgp.roundToInt()}")
    }
    var vodafoneText by remember(storeSettings.vodafoneCashNumber) {
        mutableStateOf(storeSettings.vodafoneCashNumber)
    }
    var instapayText by remember(storeSettings.instapayNumber) {
        mutableStateOf(storeSettings.instapayNumber)
    }
    var storeNoticeText by remember(storeSettings.storeNoticeBanner) {
        mutableStateOf(storeSettings.storeNoticeBanner.orEmpty())
    }
    var newCategoryName by remember { mutableStateOf("") }

    val categoryDrafts = remember(storeSettings.categoryLabels) {
        mutableStateMapOf<String, String>().apply {
            StoreCategory.entries.forEach { cat ->
                put(cat.key, storeSettings.labelForCategory(cat))
            }
        }
    }

    val customCategoryDrafts = remember(storeSettings.customCategories) {
        mutableStateMapOf<String, String>().apply {
            putAll(storeSettings.customCategories)
        }
    }

    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(16.dp)
                ) {
                    Text("إعدادات الشحن وأرقام التحويل", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = shippingFeeText,
                            onValueChange = { shippingFeeText = it },
                            label = { Text("رسوم الشحن (ج.م)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f).testTag("dev_shipping_fee_input")
                        )
                        OutlinedTextField(
                            value = freeThresholdText,
                            onValueChange = { freeThresholdText = it },
                            label = { Text("شحن مجاني فوق (ج.م)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f).testTag("dev_free_threshold_input")
                        )
                    }
                    OutlinedTextField(
                        value = vodafoneText,
                        onValueChange = { vodafoneText = it },
                        label = { Text("رقم فودافون كاش") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = instapayText,
                        onValueChange = { instapayText = it },
                        label = { Text("رقم / حساب إنستاباي") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = storeNoticeText,
                        onValueChange = { storeNoticeText = it },
                        label = { Text("شريط تنبيه أعلى المتجر (اختياري، مثال: شحن فوري متاح الآن ⚡)") },
                        singleLine = true,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("dev_store_notice_input")
                    )
                }
            }
        }

        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(16.dp)
                ) {
                    Text("إضافة وتعديل أصناف المتجر", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        OutlinedTextField(
                            value = newCategoryName,
                            onValueChange = { newCategoryName = it },
                            label = { Text("اسم صنف جديد (مثال: ساعات ذكية)") },
                            singleLine = true,
                            modifier = Modifier
                                .weight(1f)
                                .testTag("dev_new_category_input")
                        )
                        Button(
                            onClick = {
                                val clean = newCategoryName.trim()
                                if (clean.length >= 2) {
                                    val newKey = "cat_${System.currentTimeMillis()}"
                                    customCategoryDrafts[newKey] = clean
                                    newCategoryName = ""
                                }
                            },
                            enabled = newCategoryName.trim().length >= 2,
                            modifier = Modifier.testTag("dev_add_category_button")
                        ) {
                            Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("إضافة")
                        }
                    }

                    if (customCategoryDrafts.isNotEmpty()) {
                        Text(
                            text = "الأصناف المضافة:",
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.primary
                        )
                        customCategoryDrafts.entries.sortedBy { it.key }.forEach { (key, value) ->
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                OutlinedTextField(
                                    value = value,
                                    onValueChange = { customCategoryDrafts[key] = it },
                                    label = { Text("اسم الصنف المضاف") },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                                IconButton(onClick = { customCategoryDrafts.remove(key) }) {
                                    Icon(Icons.Filled.DeleteOutline, contentDescription = "حذف الصنف", tint = CoralError)
                                }
                            }
                        }
                    }

                    HorizontalDivider(
                        color = MaterialTheme.colorScheme.outline.copy(alpha = 0.2f),
                        modifier = Modifier.padding(vertical = 4.dp)
                    )

                    StoreCategory.entries.filter { it != StoreCategory.ALL }.forEach { category ->
                        OutlinedTextField(
                            value = categoryDrafts[category.key].orEmpty(),
                            onValueChange = { categoryDrafts[category.key] = it },
                            label = { Text("اسم صنف (${category.labelAr})") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }
        }

        item {
            Button(
                onClick = {
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    val parsedFee = StoreConfig.normalizeDigits(shippingFeeText).toDoubleOrNull()
                        ?: storeSettings.shippingFeeEgp
                    val parsedThreshold = StoreConfig.normalizeDigits(freeThresholdText).toDoubleOrNull()
                        ?: storeSettings.freeShippingThresholdEgp
                    val labelsMap = categoryDrafts.entries
                        .filter { it.value.trim().isNotEmpty() }
                        .associate { it.key to it.value.trim() }
                    val customCatsMap = customCategoryDrafts.entries
                        .filter { it.value.trim().isNotEmpty() }
                        .associate { it.key to it.value.trim() }

                    onSaveSettings(
                        LiveStoreSettings(
                            shippingFeeEgp = parsedFee.coerceAtLeast(0.0),
                            freeShippingThresholdEgp = parsedThreshold.coerceAtLeast(0.0),
                            vodafoneCashNumber = vodafoneText.trim().ifBlank { StoreConfig.VODAFONE_CASH_NUMBER },
                            instapayNumber = instapayText.trim().ifBlank { StoreConfig.INSTAPAY_NUMBER },
                            storeNoticeBanner = storeNoticeText.trim().takeIf { it.isNotEmpty() },
                            categoryLabels = labelsMap,
                            customCategories = customCatsMap
                        )
                    )
                },
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
                    .testTag("dev_save_settings_button")
            ) {
                Text("حفظ تعديلات الشحن والأصناف")
            }
        }

        item {
            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.25f))
            Spacer(modifier = Modifier.height(4.dp))
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(16.dp)
                ) {
                    Text(
                        text = "أمان برنامج المطور (${currentUsername.ifBlank { "مفعل" }})",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = onOpenChangeAuth,
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("تغيير اليوزر/الباسورد")
                        }
                        OutlinedButton(
                            onClick = onLock,
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("قفل الآن", color = CoralError)
                        }
                    }
                }
            }
        }
    }
}
