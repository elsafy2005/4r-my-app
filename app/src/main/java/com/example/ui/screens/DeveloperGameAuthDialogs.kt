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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddPhotoAlternate
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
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
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.data.model.RemoteCatalogItem
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.StoreCatalogImage
import com.example.ui.components.encodePickedImageToDataUri
import com.example.ui.theme.CoralError
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class GameEditDraft(
    val id: String?,
    val nameAr: String = "",
    val nameEn: String = "",
    val currencyNameAr: String = "",
    val deliveryTimeAr: String = "شحن فوري عبر ID",
    val idPlaceholderAr: String = "أدخل معرّف اللاعب (Player ID)",
    val zonePlaceholderAr: String = "معرف السيرفر (Zone ID)",
    val requiresServerZone: Boolean = false,
    val imageData: String = "",
    val fallbackImageRes: Int? = null,
    val active: Boolean = true
)

@Composable
fun GameTitleEditorDialog(
    draft: GameEditDraft,
    onDismiss: () -> Unit,
    onSave: (gameId: String, item: RemoteCatalogItem) -> Unit
) {
    var nameAr by remember(draft) { mutableStateOf(draft.nameAr) }
    var nameEn by remember(draft) { mutableStateOf(draft.nameEn) }
    var currencyNameAr by remember(draft) { mutableStateOf(draft.currencyNameAr) }
    var deliveryTimeAr by remember(draft) { mutableStateOf(draft.deliveryTimeAr) }
    var idPlaceholderAr by remember(draft) { mutableStateOf(draft.idPlaceholderAr) }
    var zonePlaceholderAr by remember(draft) { mutableStateOf(draft.zonePlaceholderAr) }
    var requiresServerZone by remember(draft) { mutableStateOf(draft.requiresServerZone) }
    var imageData by remember(draft) { mutableStateOf(draft.imageData) }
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
            Text(
                text = if (draft.id == null) "إضافة لعبة شحن جديدة" else "تعديل بيانات اللعبة وصورتها",
                style = MaterialTheme.typography.titleLarge
            )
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
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(110.dp)
                            .clip(RoundedCornerShape(14.dp))
                    ) {
                        StoreCatalogImage(
                            imageData = imageData.ifBlank { null },
                            imageRes = draft.fallbackImageRes,
                            fallbackIcon = Icons.Filled.SportsEsports,
                            accentColor = MaterialTheme.colorScheme.primary,
                            contentDescription = nameAr,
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
                                .testTag("dev_game_pick_image_btn")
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

                    OutlinedTextField(
                        value = nameAr,
                        onValueChange = {
                            nameAr = it
                            errorMsg = null
                        },
                        label = { Text("اسم اللعبة بالعربي (مثال: كول أوف ديوتي)") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("dev_game_name_ar_input")
                    )

                    OutlinedTextField(
                        value = nameEn,
                        onValueChange = { nameEn = it },
                        label = { Text("الاسم بالإنجليزية (اختياري)") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = currencyNameAr,
                        onValueChange = { currencyNameAr = it },
                        label = { Text("عملة الشحن (مثال: نقاط CP)") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = deliveryTimeAr,
                        onValueChange = { deliveryTimeAr = it },
                        label = { Text("سرعة التسليم") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = idPlaceholderAr,
                        onValueChange = { idPlaceholderAr = it },
                        label = { Text("وصف خانة Player ID للعميل") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = requiresServerZone, onCheckedChange = { requiresServerZone = it })
                        Text("اللعبة تتطلب رقم السيرفر (Zone ID)", style = MaterialTheme.typography.bodyMedium)
                    }

                    if (requiresServerZone) {
                        OutlinedTextField(
                            value = zonePlaceholderAr,
                            onValueChange = { zonePlaceholderAr = it },
                            label = { Text("وصف خانة السيرفر") },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = active, onCheckedChange = { active = it })
                        Text("متاحة للعرض في المتجر", style = MaterialTheme.typography.bodyMedium)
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
                    val cleanName = nameAr.trim()
                    if (cleanName.length < 2) {
                        errorMsg = "أدخل اسم اللعبة بالعربي"
                        return@Button
                    }
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    val targetId = draft.id ?: "game_${System.currentTimeMillis()}"
                    onSave(
                        targetId,
                        RemoteCatalogItem(
                            id = targetId,
                            itemKind = "game_title",
                            titleAr = cleanName,
                            nameEn = nameEn.trim().ifBlank { cleanName },
                            currencyNameAr = currencyNameAr.trim().ifBlank { "شحن مباشر" },
                            deliveryTimeAr = deliveryTimeAr.trim().ifBlank { "شحن فوري عبر ID" },
                            idPlaceholderAr = idPlaceholderAr.trim().ifBlank { "أدخل معرّف اللاعب (Player ID)" },
                            zonePlaceholderAr = zonePlaceholderAr.trim().ifBlank { "معرف السيرفر (Zone ID)" },
                            requiresServerZone = requiresServerZone,
                            imageData = imageData.trim().takeIf { it.isNotEmpty() },
                            priceEgp = 0.0,
                            active = active
                        )
                    )
                },
                enabled = !isProcessingImage,
                modifier = Modifier.testTag("dev_save_game_button")
            ) {
                Text("حفظ اللعبة")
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
fun ChangeDeveloperAuthDialog(
    currentUsername: String,
    onDismiss: () -> Unit,
    onConfirm: (username: String, password: String, onError: (String) -> Unit) -> Unit
) {
    var username by remember(currentUsername) { mutableStateOf(currentUsername) }
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current

    fun closeCleanly() {
        runCatching { textToolbar.hide() }
        focusManager.clearFocus(force = true)
        onDismiss()
    }

    AlertDialog(
        onDismissRequest = ::closeCleanly,
        title = { Text("تحديث يوزر وباسورد المطور", style = MaterialTheme.typography.titleLarge) },
        text = {
            ProvideSafeTextToolbar {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = username,
                        onValueChange = {
                            username = it
                            errorMsg = null
                        },
                        label = { Text("اسم المستخدم الجديد") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = {
                            password = it
                            errorMsg = null
                        },
                        label = { Text("كلمة المرور الجديدة") },
                        visualTransformation = PasswordVisualTransformation(),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = confirmPassword,
                        onValueChange = {
                            confirmPassword = it
                            errorMsg = null
                        },
                        label = { Text("تأكيد كلمة المرور") },
                        visualTransformation = PasswordVisualTransformation(),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (!errorMsg.isNullOrBlank()) {
                        Text(errorMsg.orEmpty(), color = CoralError, style = MaterialTheme.typography.bodySmall)
                    }
                    Spacer(modifier = Modifier.height(2.dp))
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (password != confirmPassword) {
                        errorMsg = "كلمتا المرور غير متطابقتين"
                        return@Button
                    }
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    onConfirm(username, password) { err -> errorMsg = err }
                }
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
