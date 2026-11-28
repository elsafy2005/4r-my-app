package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.SupportAgent
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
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
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.model.OrderStatus
import com.example.data.model.PaymentMethod
import com.example.data.model.StoreOrder
import com.example.data.model.SupportTicket
import com.example.data.model.TicketMessage
import com.example.data.model.TicketSenderRole
import com.example.data.model.TicketStatus
import com.example.ui.components.ProvideSafeTextToolbar
import com.example.ui.components.formatEgp
import com.example.ui.theme.AmberWarning
import com.example.ui.theme.CoralError
import com.example.ui.theme.EmeraldSuccess
import com.example.ui.viewmodel.UiState
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val CUSTOMER_TICKET_SUBJECTS = listOf(
    "تأكيد تحويل الدفع",
    "استفسار عن موعد التسليم",
    "مشكلة في شحن اللعبة",
    "تعديل بيانات التوصيل"
)

private val DEVELOPER_QUICK_REPLIES = listOf(
    "تم استلام التحويل وجاري تنفيذ طلبك الآن ✅",
    "تم شحن الطلب بنجاح، يرجى التحقق من حسابك 🎉",
    "يرجى التأكد من رقم التحويل أو المبلغ وإرساله هنا"
)

@Composable
fun CreateOrderTicketDialog(
    order: StoreOrder,
    isSubmitting: Boolean,
    onDismiss: () -> Unit,
    onSubmit: (subject: String, message: String) -> Unit
) {
    val focusManager = LocalFocusManager.current
    val textToolbar = LocalTextToolbar.current
    var subject by remember(order.id) { mutableStateOf(CUSTOMER_TICKET_SUBJECTS.first()) }
    var message by remember(order.id) {
        mutableStateOf(
            if (!order.payerPhone.isNullOrBlank()) {
                "مرحباً، أتابع طلب ${order.orderNumber} (تم التحويل من ${order.payerPhone})."
            } else {
                ""
            }
        )
    }

    AlertDialog(
        onDismissRequest = {
            runCatching { textToolbar.hide() }
            focusManager.clearFocus(force = true)
            onDismiss()
        },
        icon = {
            Icon(
                imageVector = Icons.Filled.SupportAgent,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary
            )
        },
        title = {
            Text(
                text = "فتح تذكرة لطلب ${order.orderNumber}",
                style = MaterialTheme.typography.titleLarge
            )
        },
        text = {
            ProvideSafeTextToolbar {
                val dialogFocus = LocalFocusManager.current
                val dialogToolbar = LocalTextToolbar.current
                DisposableEffect(Unit) {
                    onDispose { runCatching { dialogToolbar.hide() } }
                }

                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = "اختر سبب التذكرة:",
                        style = MaterialTheme.typography.labelLarge
                    )
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(CUSTOMER_TICKET_SUBJECTS) { preset ->
                            FilterChip(
                                selected = subject == preset,
                                onClick = {
                                    runCatching { dialogToolbar.hide() }
                                    dialogFocus.clearFocus(force = true)
                                    subject = preset
                                },
                                label = { Text(preset) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = subject,
                        onValueChange = { subject = it },
                        label = { Text("عنوان التذكرة") },
                        singleLine = true,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("ticket_subject_input")
                    )
                    OutlinedTextField(
                        value = message,
                        onValueChange = { message = it },
                        label = { Text("رسالتك للمطور / الدعم") },
                        placeholder = { Text("اكتب تفاصيل مشكلتك أو رقم التحويل...") },
                        minLines = 3,
                        maxLines = 5,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("ticket_message_input")
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    onSubmit(subject, message)
                },
                enabled = !isSubmitting && subject.trim().length >= 2 && message.trim().isNotEmpty(),
                modifier = Modifier.testTag("submit_new_ticket_button")
            ) {
                if (isSubmitting) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(18.dp),
                        color = MaterialTheme.colorScheme.onPrimary,
                        strokeWidth = 2.dp
                    )
                } else {
                    Text("إرسال التذكرة")
                }
            }
        },
        dismissButton = {
            TextButton(
                onClick = {
                    runCatching { textToolbar.hide() }
                    focusManager.clearFocus(force = true)
                    onDismiss()
                }
            ) {
                Text("إلغاء")
            }
        }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TicketChatBottomSheet(
    ticket: SupportTicket,
    linkedOrder: StoreOrder?,
    messagesState: UiState<List<TicketMessage>>,
    isAdminView: Boolean,
    onDismiss: () -> Unit,
    onSendReply: (String) -> Unit,
    onToggleTicketStatus: (TicketStatus) -> Unit,
    onConfirmOrderPayment: ((StoreOrder) -> Unit)? = null
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val ticketStatus = TicketStatus.fromKey(ticket.status)
    var replyText by remember(ticket.id) { mutableStateOf("") }
    val listState = rememberLazyListState()

    val messages = (messagesState as? UiState.Success)?.data.orEmpty()
    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.lastIndex)
        }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        ProvideSafeTextToolbar {
            val focusManager = LocalFocusManager.current
            val textToolbar = LocalTextToolbar.current

            Column(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .padding(bottom = 24.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = ticket.subject,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "طلب ${ticket.orderNumber} • ${formatEgp(ticket.orderTotal)} • ${PaymentMethod.displayLabelForKey(ticket.paymentMethod)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        if (isAdminView && !ticket.customerEmail.isNullOrBlank()) {
                            Text(
                                text = "العميل: ${ticket.customerName ?: "عميل"} (${ticket.customerEmail})",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                    }
                    IconButton(
                        onClick = {
                            runCatching { textToolbar.hide() }
                            focusManager.clearFocus(force = true)
                            onDismiss()
                        }
                    ) {
                        Icon(Icons.Filled.Close, contentDescription = "إغلاق")
                    }
                }

                // Ticket status + developer quick actions
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    val statusColor = when (ticketStatus) {
                        TicketStatus.OPEN -> AmberWarning
                        TicketStatus.ANSWERED -> EmeraldSuccess
                        TicketStatus.CLOSED -> CoralError
                    }
                    Surface(
                        color = statusColor.copy(alpha = 0.14f),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            text = ticketStatus.labelAr,
                            style = MaterialTheme.typography.labelMedium,
                            color = statusColor,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }

                    Spacer(modifier = Modifier.weight(1f))

                    if (isAdminView && linkedOrder != null && !linkedOrder.paymentVerified &&
                        OrderStatus.fromKey(linkedOrder.status) != OrderStatus.CANCELLED
                    ) {
                        Button(
                            onClick = { onConfirmOrderPayment?.invoke(linkedOrder) },
                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldSuccess),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Icon(Icons.Filled.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("تأكيد دفع الطلب", style = MaterialTheme.typography.labelMedium)
                        }
                    }

                    OutlinedButton(
                        onClick = {
                            val next = if (ticketStatus == TicketStatus.CLOSED) TicketStatus.OPEN else TicketStatus.CLOSED
                            onToggleTicketStatus(next)
                        },
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        if (ticketStatus == TicketStatus.CLOSED) {
                            Icon(Icons.Filled.LockOpen, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("إعادة فتح", style = MaterialTheme.typography.labelMedium)
                        } else {
                            Text("إغلاق التذكرة", style = MaterialTheme.typography.labelMedium)
                        }
                    }
                }

                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.2f))

                when (messagesState) {
                    UiState.Loading -> {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(180.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            CircularProgressIndicator()
                        }
                    }

                    is UiState.Error -> {
                        Text(
                            text = messagesState.message,
                            color = MaterialTheme.colorScheme.error,
                            style = MaterialTheme.typography.bodySmall
                        )
                    }

                    is UiState.Success -> {
                        LazyColumn(
                            state = listState,
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 160.dp, max = 300.dp)
                        ) {
                            items(messages, key = { it.id }) { msg ->
                                TicketMessageBubble(
                                    message = msg,
                                    isMine = (isAdminView && msg.senderRole == TicketSenderRole.ADMIN.key) ||
                                        (!isAdminView && msg.senderRole == TicketSenderRole.CUSTOMER.key)
                                )
                            }
                        }
                    }
                }

                if (isAdminView && ticketStatus != TicketStatus.CLOSED) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(DEVELOPER_QUICK_REPLIES) { quick ->
                            AssistChip(
                                onClick = {
                                    runCatching { textToolbar.hide() }
                                    focusManager.clearFocus(force = true)
                                    onSendReply(quick)
                                },
                                label = { Text(quick, style = MaterialTheme.typography.labelSmall) }
                            )
                        }
                    }
                }

                if (ticketStatus != TicketStatus.CLOSED) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        OutlinedTextField(
                            value = replyText,
                            onValueChange = { replyText = it },
                            placeholder = {
                                Text(if (isAdminView) "اكتب رد المطور للعميل..." else "اكتب ردك...")
                            },
                            maxLines = 3,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("ticket_reply_input")
                        )
                        Button(
                            onClick = {
                                val textToSend = replyText.trim()
                                if (textToSend.isNotEmpty()) {
                                    runCatching { textToolbar.hide() }
                                    focusManager.clearFocus(force = true)
                                    onSendReply(textToSend)
                                    replyText = ""
                                }
                            },
                            enabled = replyText.trim().isNotEmpty(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .height(52.dp)
                                .testTag("send_ticket_reply_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "إرسال")
                        }
                    }
                } else {
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "هذه التذكرة مغلقة. اضغط «إعادة فتح» إذا احتجت لإرسال رسالة جديدة.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TicketMessageBubble(
    message: TicketMessage,
    isMine: Boolean
) {
    val isDeveloperMsg = message.senderRole == TicketSenderRole.ADMIN.key
    val timeText = remember(message.createdAt) {
        val d = message.createdAt?.toDate() ?: Date()
        SimpleDateFormat("HH:mm", Locale.getDefault()).format(d)
    }

    Row(
        horizontalArrangement = if (isMine) Arrangement.End else Arrangement.Start,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 280.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(
                    if (isDeveloperMsg) {
                        MaterialTheme.colorScheme.primaryContainer
                    } else {
                        MaterialTheme.colorScheme.surfaceContainerHigh
                    }
                )
                .padding(horizontal = 12.dp, vertical = 8.dp)
        ) {
            Text(
                text = "${message.senderName} • $timeText",
                style = MaterialTheme.typography.labelSmall,
                color = if (isDeveloperMsg) {
                    MaterialTheme.colorScheme.primary
                } else {
                    MaterialTheme.colorScheme.onSurfaceVariant
                },
                fontWeight = FontWeight.SemiBold
            )
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = message.body,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
        }
    }
}
