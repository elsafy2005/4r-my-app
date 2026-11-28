package com.example.data.repository

import android.content.Context
import com.example.R
import com.example.data.firebase.OperationType
import com.example.data.firebase.handleFirestoreError
import com.example.data.model.CartItem
import com.example.data.model.CartItemType
import com.example.data.model.DeveloperAuthRecord
import com.example.data.model.FavoriteItem
import com.example.data.model.LiveStoreSettings
import com.example.data.model.OrderStatus
import com.example.data.model.PaymentMethod
import com.example.data.model.RemoteCatalogItem
import com.example.data.model.ReplacementStatus
import com.example.data.model.SavedGameAccount
import com.example.data.model.StoreAnnouncement
import com.example.data.model.StoreOrder
import com.example.data.model.StorePromoCode
import com.example.data.model.SupportTicket
import com.example.data.model.TicketMessage
import com.example.data.model.TicketSenderRole
import com.example.data.model.TicketStatus
import com.example.data.model.WarrantyReplacementRequest
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.Source
import com.google.firebase.firestore.snapshots
import java.security.MessageDigest
import java.security.SecureRandom
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import kotlin.random.Random

class StoreRepository(
    private val db: FirebaseFirestore,
    private val auth: FirebaseAuth = Firebase.auth
) {
    constructor(context: Context) : this(
        FirebaseFirestore.getInstance(
            context.applicationContext.getString(R.string.firestore_database_id)
        )
    )

    private fun requireUserId(): String {
        val uid = auth.currentUser?.uid
        check(!uid.isNullOrBlank()) { "User must be signed in with Google before accessing Firestore." }
        return uid
    }

    fun observeCartItems(userId: String): Flow<List<CartItem>> = flow {
        if (userId.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "users/$userId/cart_items"
        emitAll(
            db.collection("users").document(userId).collection("cart_items")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        CartItem::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.createdAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    logStreamErrorIfActive(error, userId, OperationType.LIST, path)
                    throw error
                }
        )
    }

    fun observeOrders(userId: String): Flow<List<StoreOrder>> = flow {
        if (userId.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "users/$userId/orders"
        emitAll(
            db.collection("users").document(userId).collection("orders")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        StoreOrder::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.createdAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    logStreamErrorIfActive(error, userId, OperationType.LIST, path)
                    throw error
                }
        )
    }

    fun observeAllOrdersForAdmin(adminUid: String): Flow<List<StoreOrder>> = flow {
        if (adminUid.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "collectionGroup/orders"
        emitAll(
            db.collectionGroup("orders")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        StoreOrder::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.createdAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    logStreamErrorIfActive(error, adminUid, OperationType.LIST, path)
                    throw error
                }
        )
    }

    fun observeSavedAccounts(userId: String): Flow<List<SavedGameAccount>> = flow {
        if (userId.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "users/$userId/saved_accounts"
        emitAll(
            db.collection("users").document(userId).collection("saved_accounts")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        SavedGameAccount::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.updatedAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    logStreamErrorIfActive(error, userId, OperationType.LIST, path)
                    throw error
                }
        )
    }

    fun observeFavorites(userId: String): Flow<List<FavoriteItem>> = flow {
        if (userId.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "users/$userId/favorites"
        emitAll(
            db.collection("users").document(userId).collection("favorites")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        FavoriteItem::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    )
                }
                .catch { error ->
                    logStreamErrorIfActive(error, userId, OperationType.LIST, path)
                    throw error
                }
        )
    }

    private fun logStreamErrorIfActive(
        error: Throwable,
        expectedUid: String,
        opType: OperationType,
        path: String
    ) {
        val firestoreError = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
        if (firestoreError == null && error is CancellationException) throw error
        val exceptionToLog = firestoreError ?: (error as? Exception)
        if (exceptionToLog != null && auth.currentUser?.uid == expectedUid) {
            handleFirestoreError(exceptionToLog, opType, path)
        }
    }

    suspend fun addToCart(
        productId: String,
        title: String,
        itemType: CartItemType,
        unitPrice: Double,
        quantity: Int = 1,
        packageLabel: String? = null,
        playerId: String? = null,
        serverZone: String? = null
    ): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/cart_items"
        return try {
            val uid = requireUserId()
            require(productId.isNotBlank() && productId.length <= 64) { "Invalid productId" }
            require(title.isNotBlank() && title.length <= 120) { "Invalid title" }
            require(unitPrice > 0.0 && unitPrice <= 100000.0) { "Invalid unit price" }
            require(quantity in 1..20) { "Quantity must be between 1 and 20" }

            val cleanPlayerId = playerId?.trim()?.takeIf { it.isNotEmpty() }?.take(40)
            val cleanServerZone = serverZone?.trim()?.takeIf { it.isNotEmpty() }?.take(40)
            val cleanPackageLabel = packageLabel?.trim()?.takeIf { it.isNotEmpty() }?.take(60)

            val cartCollection = db.collection("users").document(uid).collection("cart_items")
            val existingDocs = cartCollection
                .whereEqualTo("productId", productId)
                .get()
                .await()

            val matchingDoc = existingDocs.documents.firstOrNull { doc ->
                doc.getString("playerId") == cleanPlayerId &&
                    doc.getString("serverZone") == cleanServerZone
            }

            if (matchingDoc != null) {
                docPath = matchingDoc.reference.path
                val currentQty = (matchingDoc.getLong("quantity") ?: 1L).toInt()
                val updatedQty = (currentQty + quantity).coerceAtMost(20)
                matchingDoc.reference.update(
                    mapOf(
                        "quantity" to updatedQty,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            } else {
                val docRef = cartCollection.document()
                docPath = docRef.path
                val payload = mapOf(
                    "userId" to uid,
                    "productId" to productId,
                    "title" to title.take(120),
                    "itemType" to itemType.key,
                    "unitPrice" to unitPrice,
                    "quantity" to quantity,
                    "packageLabel" to cleanPackageLabel,
                    "playerId" to cleanPlayerId,
                    "serverZone" to cleanServerZone,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                ).filterValues { it != null }
                docRef.set(payload).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    suspend fun updateCartQuantity(cartItemId: String, newQuantity: Int): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/cart_items/$cartItemId"
        return try {
            val uid = requireUserId()
            require(cartItemId.isNotBlank()) { "Cart item ID is blank" }
            val docRef = db.collection("users").document(uid)
                .collection("cart_items").document(cartItemId)
            docPath = docRef.path
            if (newQuantity <= 0) {
                docRef.delete().await()
            } else {
                val clamped = newQuantity.coerceIn(1, 20)
                docRef.update(
                    mapOf(
                        "quantity" to clamped,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docPath)
            Result.failure(e)
        }
    }

    suspend fun removeCartItem(cartItemId: String): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/cart_items/$cartItemId"
        return try {
            val uid = requireUserId()
            require(cartItemId.isNotBlank()) { "Cart item ID is blank" }
            val docRef = db.collection("users").document(uid)
                .collection("cart_items").document(cartItemId)
            docPath = docRef.path
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docPath)
            Result.failure(e)
        }
    }

    suspend fun placeOrderAndClearCart(
        cartItems: List<CartItem>,
        paymentMethod: PaymentMethod,
        payerPhone: String?,
        transferredAmount: Double?,
        subtotal: Double,
        discount: Double,
        shippingFee: Double,
        totalAmount: Double,
        recipientName: String?,
        phone: String?,
        shippingAddress: String?
    ): Result<String> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/orders"
        return try {
            val uid = requireUserId()
            require(cartItems.isNotEmpty()) { "Cart is empty" }
            require(totalAmount > 0.0 && totalAmount <= 500000.0) { "Invalid order total" }

            val hasPhysicalItems = cartItems.any {
                CartItemType.fromKey(it.itemType) == CartItemType.ACCESSORY
            }
            val initialStatus = if (paymentMethod == PaymentMethod.CASH) {
                OrderStatus.PENDING.key
            } else {
                OrderStatus.AWAITING_PAYMENT_REVIEW.key
            }

            if (paymentMethod != PaymentMethod.CASH) {
                val sender = payerPhone?.trim().orEmpty()
                require(sender.length in 6..40) { "Invalid sender payment phone" }
                require((transferredAmount ?: 0.0) >= totalAmount) { "Transferred amount is less than total" }
            }

            val summary = cartItems.joinToString(" • ") { item ->
                val pkg = item.packageLabel?.let { " ($it)" } ?: ""
                "${item.title}$pkg ×${item.quantity}"
            }.take(500)

            val topUpInfo = cartItems
                .filter { CartItemType.fromKey(it.itemType) == CartItemType.TOPUP && !it.playerId.isNullOrBlank() }
                .joinToString(" | ") { item ->
                    val zone = item.serverZone?.let { " ($it)" } ?: ""
                    "${item.packageLabel ?: item.title}: ID ${item.playerId}$zone"
                }
                .takeIf { it.isNotBlank() }
                ?.take(200)

            val itemsCount = cartItems.sumOf { it.quantity }.toInt().coerceIn(1, 100)
            val orderNumber = "4R-${Random.nextInt(100000, 999999)}"
            val orderRef = db.collection("users").document(uid).collection("orders").document()
            docPath = orderRef.path

            val cleanPayerPhone = payerPhone?.trim()?.takeIf { it.isNotEmpty() }?.take(40)
            val cleanCustomerEmail = auth.currentUser?.email?.trim()?.takeIf { it.isNotEmpty() }?.take(120)
            val cleanName = recipientName?.trim()?.takeIf { it.isNotEmpty() }?.take(80)
            val cleanPhone = phone?.trim()?.takeIf { it.isNotEmpty() }?.take(25)
            val cleanAddress = shippingAddress?.trim()?.takeIf { it.isNotEmpty() }?.take(250)

            val orderPayload = mapOf(
                "userId" to uid,
                "orderNumber" to orderNumber,
                "status" to initialStatus,
                "paymentMethod" to paymentMethod.key,
                "itemsSummary" to summary,
                "itemsCount" to itemsCount,
                "subtotal" to subtotal.coerceAtLeast(0.0),
                "discount" to discount.coerceAtLeast(0.0),
                "shippingFee" to shippingFee.coerceAtLeast(0.0),
                "totalAmount" to totalAmount,
                "hasPhysicalItems" to hasPhysicalItems,
                "paymentVerified" to false,
                "payerPhone" to cleanPayerPhone,
                "transferredAmount" to transferredAmount,
                "customerEmail" to cleanCustomerEmail,
                "recipientName" to cleanName,
                "phone" to cleanPhone,
                "shippingAddress" to cleanAddress,
                "topUpDetails" to topUpInfo,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            val batch = db.batch()
            batch.set(orderRef, orderPayload)
            cartItems.forEach { cartItem ->
                if (cartItem.id.isNotBlank()) {
                    val itemRef = db.collection("users").document(uid)
                        .collection("cart_items").document(cartItem.id)
                    batch.delete(itemRef)
                }
            }
            batch.commit().await()
            Result.success(orderNumber)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docPath)
            Result.failure(e)
        }
    }

    suspend fun cancelOrder(orderId: String): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/orders/$orderId"
        return try {
            val uid = requireUserId()
            require(orderId.isNotBlank()) { "Order ID is blank" }
            val docRef = db.collection("users").document(uid)
                .collection("orders").document(orderId)
            docPath = docRef.path
            docRef.update(
                mapOf(
                    "status" to OrderStatus.CANCELLED.key,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docPath)
            Result.failure(e)
        }
    }

    suspend fun adminUpdateOrderStatus(
        targetUserId: String,
        orderId: String,
        newStatus: OrderStatus,
        paymentVerified: Boolean
    ): Result<Unit> {
        var docPath = "users/$targetUserId/orders/$orderId"
        return try {
            requireUserId()
            require(targetUserId.isNotBlank() && orderId.isNotBlank()) { "Target IDs must not be blank" }
            val docRef = db.collection("users").document(targetUserId)
                .collection("orders").document(orderId)
            docPath = docRef.path
            docRef.update(
                mapOf(
                    "status" to newStatus.key,
                    "paymentVerified" to paymentVerified,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docPath)
            Result.failure(e)
        }
    }

    suspend fun saveGameAccount(
        gameId: String,
        gameName: String,
        playerId: String,
        serverZone: String? = null,
        nickname: String? = null
    ): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/saved_accounts"
        return try {
            val uid = requireUserId()
            val cleanPlayerId = playerId.trim().take(40)
            val cleanGameId = gameId.trim()
            require(cleanPlayerId.length >= 2) { "Player ID must be at least 2 characters" }
            require(cleanGameId.matches(Regex("^[a-zA-Z0-9_\\-]{2,64}$"))) {
                "Unsupported game ID"
            }

            val cleanZone = serverZone?.trim()?.takeIf { it.isNotEmpty() }?.take(40)
            val cleanNickname = nickname?.trim()?.takeIf { it.isNotEmpty() }?.take(50)

            val docRef = db.collection("users").document(uid)
                .collection("saved_accounts").document()
            docPath = docRef.path
            val payload = mapOf(
                "userId" to uid,
                "gameId" to gameId,
                "gameName" to gameName.take(60),
                "playerId" to cleanPlayerId,
                "serverZone" to cleanZone,
                "nickname" to cleanNickname,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }
            docRef.set(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docPath)
            Result.failure(e)
        }
    }

    suspend fun deleteGameAccount(accountId: String): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/saved_accounts/$accountId"
        return try {
            val uid = requireUserId()
            require(accountId.isNotBlank()) { "Account ID is blank" }
            val docRef = db.collection("users").document(uid)
                .collection("saved_accounts").document(accountId)
            docPath = docRef.path
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docPath)
            Result.failure(e)
        }
    }

    suspend fun toggleFavorite(productId: String, currentlyFavorite: Boolean): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/favorites/$productId"
        return try {
            val uid = requireUserId()
            require(productId.isNotBlank() && productId.length <= 64) { "Invalid productId" }
            val docRef = db.collection("users").document(uid)
                .collection("favorites").document(productId)
            docPath = docRef.path
            if (currentlyFavorite) {
                docRef.delete().await()
            } else {
                docRef.set(
                    mapOf(
                        "userId" to uid,
                        "productId" to productId,
                        "createdAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    fun observeUserTickets(userId: String): Flow<List<SupportTicket>> = flow {
        if (userId.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "users/$userId/tickets"
        emitAll(
            db.collection("users").document(userId).collection("tickets")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        SupportTicket::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.updatedAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    logStreamErrorIfActive(error, userId, OperationType.LIST, path)
                    throw error
                }
        )
    }

    fun observeAllTicketsForAdmin(adminUid: String): Flow<List<SupportTicket>> = flow {
        if (adminUid.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "collectionGroup/tickets"
        emitAll(
            db.collectionGroup("tickets")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        SupportTicket::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.updatedAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    logStreamErrorIfActive(error, adminUid, OperationType.LIST, path)
                    throw error
                }
        )
    }

    fun observeTicketMessages(ticketOwnerUid: String, ticketId: String): Flow<List<TicketMessage>> = flow {
        if (ticketOwnerUid.isBlank() || ticketId.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "users/$ticketOwnerUid/tickets/$ticketId/messages"
        emitAll(
            db.collection("users").document(ticketOwnerUid)
                .collection("tickets").document(ticketId)
                .collection("messages")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        TicketMessage::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedBy { it.createdAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    val currentUid = auth.currentUser?.uid
                    if (currentUid != null) {
                        logStreamErrorIfActive(error, currentUid, OperationType.LIST, path)
                    }
                    throw error
                }
        )
    }

    suspend fun createOrderTicket(
        order: StoreOrder,
        subject: String,
        initialMessage: String,
        customerName: String?
    ): Result<SupportTicket> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/tickets"
        return try {
            val uid = requireUserId()
            val cleanSubject = subject.trim().take(120)
            val cleanMessage = initialMessage.trim().take(1000)
            require(cleanSubject.length >= 2) { "Subject is too short" }
            require(cleanMessage.isNotEmpty()) { "Message must not be empty" }
            require(order.id.isNotBlank()) { "Order ID is blank" }

            val ticketRef = db.collection("users").document(uid).collection("tickets").document()
            val messageRef = ticketRef.collection("messages").document()
            docPath = ticketRef.path

            val cleanEmail = auth.currentUser?.email?.trim()?.takeIf { it.isNotEmpty() }?.take(120)
            val cleanName = (customerName?.trim()?.takeIf { it.isNotEmpty() }
                ?: auth.currentUser?.displayName?.trim()?.takeIf { it.isNotEmpty() }
                ?: "عميل 4R").take(80)
            val summaryPreview = cleanMessage.take(500)

            val ticketPayload = mapOf(
                "userId" to uid,
                "orderId" to order.id,
                "orderNumber" to order.orderNumber.ifBlank { order.id.take(8) },
                "orderTotal" to order.totalAmount.coerceAtLeast(1.0),
                "paymentMethod" to order.paymentMethod.ifBlank { PaymentMethod.VODAFONE_CASH.key },
                "subject" to cleanSubject,
                "status" to TicketStatus.OPEN.key,
                "lastMessage" to summaryPreview,
                "customerEmail" to cleanEmail,
                "customerName" to cleanName,
                "unreadForAdmin" to true,
                "unreadForCustomer" to false,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            val messagePayload = mapOf(
                "ticketId" to ticketRef.id,
                "senderId" to uid,
                "senderRole" to TicketSenderRole.CUSTOMER.key,
                "senderName" to cleanName,
                "body" to cleanMessage,
                "createdAt" to FieldValue.serverTimestamp()
            )

            val batch = db.batch()
            batch.set(ticketRef, ticketPayload)
            batch.set(messageRef, messagePayload)
            batch.commit().await()

            Result.success(
                SupportTicket(
                    id = ticketRef.id,
                    userId = uid,
                    orderId = order.id,
                    orderNumber = order.orderNumber.ifBlank { order.id.take(8) },
                    orderTotal = order.totalAmount.coerceAtLeast(1.0),
                    paymentMethod = order.paymentMethod.ifBlank { PaymentMethod.VODAFONE_CASH.key },
                    subject = cleanSubject,
                    status = TicketStatus.OPEN.key,
                    lastMessage = summaryPreview,
                    customerEmail = cleanEmail,
                    customerName = cleanName,
                    unreadForAdmin = true,
                    unreadForCustomer = false
                )
            )
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docPath)
            Result.failure(e)
        }
    }

    suspend fun sendTicketMessage(
        ticketOwnerUid: String,
        ticketId: String,
        senderRole: TicketSenderRole,
        senderName: String,
        body: String
    ): Result<Unit> {
        var docPath = "users/$ticketOwnerUid/tickets/$ticketId/messages"
        return try {
            val uid = requireUserId()
            val cleanBody = body.trim().take(1000)
            require(cleanBody.isNotEmpty()) { "Message cannot be empty" }
            require(ticketOwnerUid.isNotBlank() && ticketId.isNotBlank()) { "Ticket reference invalid" }

            val ticketRef = db.collection("users").document(ticketOwnerUid)
                .collection("tickets").document(ticketId)
            val messageRef = ticketRef.collection("messages").document()
            docPath = messageRef.path

            val cleanSender = senderName.trim().ifBlank {
                if (senderRole == TicketSenderRole.ADMIN) "مطور 4R" else "عميل 4R"
            }.take(80)

            val messagePayload = mapOf(
                "ticketId" to ticketId,
                "senderId" to uid,
                "senderRole" to senderRole.key,
                "senderName" to cleanSender,
                "body" to cleanBody,
                "createdAt" to FieldValue.serverTimestamp()
            )

            val ticketUpdate = mapOf(
                "status" to if (senderRole == TicketSenderRole.ADMIN) TicketStatus.ANSWERED.key else TicketStatus.OPEN.key,
                "lastMessage" to cleanBody.take(500),
                "unreadForAdmin" to (senderRole == TicketSenderRole.CUSTOMER),
                "unreadForCustomer" to (senderRole == TicketSenderRole.ADMIN),
                "updatedAt" to FieldValue.serverTimestamp()
            )

            val batch = db.batch()
            batch.set(messageRef, messagePayload)
            batch.update(ticketRef, ticketUpdate)
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    suspend fun updateTicketStatus(
        ticketOwnerUid: String,
        ticketId: String,
        newStatus: TicketStatus,
        lastMessage: String,
        asAdmin: Boolean
    ): Result<Unit> {
        val docPath = "users/$ticketOwnerUid/tickets/$ticketId"
        return try {
            requireUserId()
            val ticketRef = db.collection("users").document(ticketOwnerUid)
                .collection("tickets").document(ticketId)
            ticketRef.update(
                mapOf(
                    "status" to newStatus.key,
                    "lastMessage" to lastMessage.ifBlank { newStatus.labelAr }.take(500),
                    "unreadForAdmin" to if (asAdmin) false else (newStatus == TicketStatus.OPEN),
                    "unreadForCustomer" to if (asAdmin) true else false,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docPath)
            Result.failure(e)
        }
    }

    suspend fun markTicketRead(
        ticket: SupportTicket,
        asAdmin: Boolean
    ) {
        val needsReadUpdate = (asAdmin && ticket.unreadForAdmin) || (!asAdmin && ticket.unreadForCustomer)
        if (!needsReadUpdate || ticket.userId.isBlank() || ticket.id.isBlank()) return
        val docPath = "users/${ticket.userId}/tickets/${ticket.id}"
        try {
            requireUserId()
            db.collection("users").document(ticket.userId)
                .collection("tickets").document(ticket.id)
                .update(
                    mapOf(
                        "status" to ticket.status,
                        "lastMessage" to ticket.lastMessage.ifBlank { ticket.subject }.take(500),
                        "unreadForAdmin" to if (asAdmin) false else ticket.unreadForAdmin,
                        "unreadForCustomer" to if (!asAdmin) false else ticket.unreadForCustomer,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docPath)
        }
    }

    fun observeStoreSettings(): Flow<LiveStoreSettings> = flow {
        val path = "store_settings/main"
        emitAll(
            db.collection("store_settings").document("main")
                .snapshots()
                .map { snapshot ->
                    if (snapshot.exists()) {
                        snapshot.toObject(LiveStoreSettings::class.java) ?: LiveStoreSettings()
                    } else {
                        LiveStoreSettings()
                    }
                }
                .catch { error ->
                    val uid = auth.currentUser?.uid.orEmpty()
                    if (uid.isNotBlank()) logStreamErrorIfActive(error, uid, OperationType.GET, path)
                    emit(LiveStoreSettings())
                }
        )
    }

    fun observeRemoteCatalog(): Flow<List<RemoteCatalogItem>> = flow {
        val path = "store_catalog_items"
        emitAll(
            db.collection("store_catalog_items")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        RemoteCatalogItem::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    )
                }
                .catch { error ->
                    val uid = auth.currentUser?.uid.orEmpty()
                    if (uid.isNotBlank()) logStreamErrorIfActive(error, uid, OperationType.LIST, path)
                    emit(emptyList())
                }
        )
    }

    fun observeDeveloperAuth(adminUid: String): Flow<DeveloperAuthRecord?> = flow {
        if (adminUid.isBlank()) {
            emit(null)
            return@flow
        }
        val path = "store_settings/developer_auth"
        emitAll(
            db.collection("store_settings").document("developer_auth")
                .snapshots()
                .map { snapshot ->
                    if (snapshot.exists()) snapshot.toObject(DeveloperAuthRecord::class.java) else null
                }
                .catch { error ->
                    logStreamErrorIfActive(error, adminUid, OperationType.GET, path)
                    throw error
                }
        )
    }

    suspend fun saveDeveloperAuth(username: String, password: String): Result<Unit> {
        val docPath = "store_settings/developer_auth"
        return try {
            requireUserId()
            val cleanUser = username.trim().take(50)
            require(cleanUser.length >= 2) { "اسم المستخدم يجب أن يكون حرفين على الأقل" }
            require(password.length >= 4) { "كلمة المرور يجب أن تكون 4 أحرف على الأقل" }
            val saltBytes = ByteArray(16).also { SecureRandom().nextBytes(it) }
            val saltHex = saltBytes.joinToString("") { "%02x".format(it) }
            val hashHex = sha256Hex("$saltHex:$password")
            db.collection("store_settings").document("developer_auth")
                .set(
                    mapOf(
                        "username" to cleanUser,
                        "passwordHash" to hashHex,
                        "salt" to saltHex,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    fun verifyDeveloperCredentials(
        record: DeveloperAuthRecord,
        username: String,
        password: String
    ): Boolean {
        if (record.username.isBlank() || record.passwordHash.isBlank() || record.salt.isBlank()) {
            return false
        }
        val matchesUser = record.username.equals(username.trim(), ignoreCase = true)
        val computedHash = sha256Hex("${record.salt}:$password")
        return matchesUser && computedHash.equals(record.passwordHash, ignoreCase = true)
    }

    suspend fun saveStoreSettings(settings: LiveStoreSettings): Result<Unit> {
        val docPath = "store_settings/main"
        return try {
            requireUserId()
            require(settings.shippingFeeEgp in 0.0..5000.0) { "رسوم الشحن غير صالحة" }
            require(settings.freeShippingThresholdEgp in 0.0..500000.0) { "حد الشحن المجاني غير صالح" }
            require(settings.vodafoneCashNumber.trim().length in 8..30) { "رقم فودافون كاش غير صالح" }
            require(settings.instapayNumber.trim().length in 4..50) { "رقم/حساب إنستاباي غير صالح" }
            val cleanLabels = settings.categoryLabels
                .mapKeys { it.key.trim().take(40) }
                .mapValues { it.value.trim().take(50) }
                .filter { it.key.isNotBlank() && it.value.isNotBlank() }
            val cleanCustomCategories = settings.customCategories
                .mapKeys { it.key.trim().replace(Regex("[^a-zA-Z0-9_\\-]"), "_").take(40) }
                .mapValues { it.value.trim().take(50) }
                .filter { it.key.length >= 2 && it.value.isNotBlank() }

            val cleanNoticeBanner = settings.storeNoticeBanner?.trim()?.takeIf { it.isNotEmpty() }?.take(180)
            val payload = mapOf(
                "shippingFeeEgp" to settings.shippingFeeEgp,
                "freeShippingThresholdEgp" to settings.freeShippingThresholdEgp,
                "vodafoneCashNumber" to settings.vodafoneCashNumber.trim(),
                "instapayNumber" to settings.instapayNumber.trim(),
                "storeNoticeBanner" to cleanNoticeBanner,
                "categoryLabels" to cleanLabels,
                "customCategories" to cleanCustomCategories,
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            db.collection("store_settings").document("main")
                .set(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    suspend fun upsertCatalogItem(itemId: String, item: RemoteCatalogItem): Result<Unit> {
        val safeId = itemId.trim().replace(Regex("[^a-zA-Z0-9_\\-]"), "_")
            .ifBlank { "custom_${System.currentTimeMillis()}" }
            .take(64)
        val docPath = "store_catalog_items/$safeId"
        return try {
            requireUserId()
            val cleanTitle = item.titleAr.trim().take(120)
            val isGameTitle = item.itemKind == "game_title"
            val allowsZeroPrice = isGameTitle || item.itemKind == "ui_banner"
            require(cleanTitle.length >= 2) { "اسم العنصر قصير جداً" }
            if (allowsZeroPrice) {
                require(item.priceEgp in 0.0..500000.0) { "السعر غير صالح" }
            } else {
                require(item.priceEgp > 0.0 && item.priceEgp <= 500000.0) { "السعر غير صالح" }
            }

            val cleanImageData = item.imageData?.trim()?.takeIf { it.isNotEmpty() }?.take(345000)
            val payload = mapOf(
                "itemKind" to item.itemKind,
                "titleAr" to cleanTitle,
                "subtitleAr" to item.subtitleAr?.trim()?.takeIf { it.isNotEmpty() }?.take(180),
                "descriptionAr" to item.descriptionAr?.trim()?.takeIf { it.isNotEmpty() }?.take(500),
                "categoryKey" to item.categoryKey?.trim()?.takeIf { it.isNotEmpty() }?.take(64),
                "gameId" to item.gameId?.trim()?.takeIf { it.isNotEmpty() }?.take(64),
                "amountText" to item.amountText?.trim()?.takeIf { it.isNotEmpty() }?.take(80),
                "priceEgp" to if (allowsZeroPrice) 0.0 else item.priceEgp,
                "originalPriceEgp" to item.originalPriceEgp?.takeIf { it > item.priceEgp && !allowsZeroPrice },
                "badgeAr" to item.badgeAr?.trim()?.takeIf { it.isNotEmpty() }?.take(40),
                "featuredDeal" to item.featuredDeal,
                "warrantyMonths" to if (item.itemKind == "accessory") item.warrantyMonths.coerceIn(0, 60) else null,
                "active" to item.active,
                "imageData" to cleanImageData,
                "nameEn" to if (isGameTitle) item.nameEn?.trim()?.takeIf { it.isNotEmpty() }?.take(80) else null,
                "currencyNameAr" to if (isGameTitle) item.currencyNameAr?.trim()?.takeIf { it.isNotEmpty() }?.take(60) else null,
                "deliveryTimeAr" to if (isGameTitle) item.deliveryTimeAr?.trim()?.takeIf { it.isNotEmpty() }?.take(100) else null,
                "idPlaceholderAr" to if (isGameTitle) item.idPlaceholderAr?.trim()?.takeIf { it.isNotEmpty() }?.take(120) else null,
                "zonePlaceholderAr" to if (isGameTitle) item.zonePlaceholderAr?.trim()?.takeIf { it.isNotEmpty() }?.take(120) else null,
                "requiresServerZone" to if (isGameTitle) item.requiresServerZone else null,
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            db.collection("store_catalog_items").document(safeId).set(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    suspend fun deleteCatalogItem(itemId: String): Result<Unit> {
        val docPath = "store_catalog_items/$itemId"
        return try {
            requireUserId()
            require(itemId.isNotBlank()) { "معرّف المنتج فارغ" }
            db.collection("store_catalog_items").document(itemId).delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docPath)
            Result.failure(e)
        }
    }

    fun observeStorePromos(): Flow<List<StorePromoCode>> = flow {
        val path = "store_promos"
        emitAll(
            db.collection("store_promos")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        StorePromoCode::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.updatedAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    val uid = auth.currentUser?.uid.orEmpty()
                    if (uid.isNotBlank()) logStreamErrorIfActive(error, uid, OperationType.LIST, path)
                    emit(emptyList())
                }
        )
    }

    suspend fun upsertStorePromo(promoId: String, promo: StorePromoCode): Result<Unit> {
        val cleanCode = promo.code.trim().uppercase()
        val safeId = promoId.trim()
            .ifBlank { cleanCode }
            .replace(Regex("[^a-zA-Z0-9_\\-]"), "_")
            .take(64)
        val docPath = "store_promos/$safeId"
        return try {
            requireUserId()
            require(cleanCode.length in 2..24) { "كود الخصم يجب أن يكون بين ٢ و ٢٤ حرف" }
            require(promo.discountType in listOf("percent", "fixed")) { "نوع الخصم غير صالح" }
            require(promo.discountValue > 0.0 && promo.discountValue <= 500000.0) { "قيمة الخصم غير صالحة" }
            if (promo.discountType == "percent") {
                require(promo.discountValue <= 95.0) { "نسبة الخصم لا تتجاوز 95%" }
            }
            val cleanDesc = promo.descriptionAr.trim().ifBlank {
                if (promo.discountType == "percent") "خصم ${promo.discountValue.toInt()}%"
                else "خصم فوري ${promo.discountValue.toInt()} ج.م"
            }.take(160)

            val payload = mapOf(
                "code" to cleanCode,
                "discountType" to promo.discountType,
                "discountValue" to promo.discountValue,
                "minOrderEgp" to promo.minOrderEgp.coerceIn(0.0, 500000.0),
                "maxDiscountEgp" to promo.maxDiscountEgp.coerceIn(0.0, 500000.0),
                "descriptionAr" to cleanDesc,
                "active" to promo.active,
                "updatedAt" to FieldValue.serverTimestamp()
            )
            db.collection("store_promos").document(safeId).set(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    suspend fun deleteStorePromo(promoId: String): Result<Unit> {
        val docPath = "store_promos/$promoId"
        return try {
            requireUserId()
            require(promoId.isNotBlank()) { "معرّف البرومو كود فارغ" }
            db.collection("store_promos").document(promoId).delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docPath)
            Result.failure(e)
        }
    }

    fun observeStoreAnnouncements(): Flow<List<StoreAnnouncement>> = flow {
        val path = "store_announcements"
        emitAll(
            db.collection("store_announcements")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        StoreAnnouncement::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.createdAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    val uid = auth.currentUser?.uid.orEmpty()
                    if (uid.isNotBlank()) logStreamErrorIfActive(error, uid, OperationType.LIST, path)
                    emit(emptyList())
                }
        )
    }

    suspend fun fetchActiveAnnouncementsOnce(): List<StoreAnnouncement> {
        return try {
            val snapshot = db.collection("store_announcements")
                .get(Source.SERVER)
                .await()
            snapshot.toObjects(StoreAnnouncement::class.java)
                .filter { it.active && it.id.isNotBlank() }
                .sortedByDescending { it.createdAt?.seconds ?: 0L }
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            emptyList()
        }
    }

    suspend fun upsertStoreAnnouncement(
        announcementId: String,
        announcement: StoreAnnouncement,
        isEdit: Boolean
    ): Result<Unit> {
        val safeId = announcementId.trim()
            .replace(Regex("[^a-zA-Z0-9_\\-]"), "_")
            .ifBlank { "ann_${System.currentTimeMillis()}" }
            .take(64)
        val docPath = "store_announcements/$safeId"
        return try {
            requireUserId()
            val cleanTitle = announcement.titleAr.trim().take(120)
            val cleanBody = announcement.bodyAr.trim().take(1000)
            require(cleanTitle.length >= 2) { "عنوان الرسالة قصير جداً" }
            require(cleanBody.length >= 2) { "نص الرسالة قصير جداً" }
            val validKind = announcement.kind.takeIf { it in listOf("offer", "product", "alert") } ?: "offer"

            val basePayload = mutableMapOf<String, Any?>(
                "titleAr" to cleanTitle,
                "bodyAr" to cleanBody,
                "kind" to validKind,
                "promoCode" to announcement.promoCode?.trim()?.uppercase()?.takeIf { it.isNotEmpty() }?.take(24),
                "targetGameId" to announcement.targetGameId?.trim()?.takeIf { it.isNotEmpty() }?.take(64),
                "targetCategoryKey" to announcement.targetCategoryKey?.trim()?.takeIf { it.isNotEmpty() }?.take(64),
                "imageData" to announcement.imageData?.trim()?.takeIf { it.isNotEmpty() }?.take(345000),
                "pinned" to announcement.pinned,
                "active" to announcement.active,
                "updatedAt" to FieldValue.serverTimestamp()
            )

            val docRef = db.collection("store_announcements").document(safeId)
            if (isEdit && announcement.createdAt != null) {
                basePayload["createdAt"] = announcement.createdAt
                docRef.set(basePayload.filterValues { it != null }).await()
            } else if (isEdit) {
                docRef.update(basePayload.filterValues { it != null }).await()
            } else {
                basePayload["createdAt"] = FieldValue.serverTimestamp()
                docRef.set(basePayload.filterValues { it != null }).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    suspend fun deleteStoreAnnouncement(announcementId: String): Result<Unit> {
        val docPath = "store_announcements/$announcementId"
        return try {
            requireUserId()
            require(announcementId.isNotBlank()) { "معرّف الرسالة فارغ" }
            db.collection("store_announcements").document(announcementId).delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docPath)
            Result.failure(e)
        }
    }

    suspend fun adminDeleteOrder(targetUserId: String, orderId: String): Result<Unit> {
        val docPath = "users/$targetUserId/orders/$orderId"
        return try {
            requireUserId()
            require(targetUserId.isNotBlank() && orderId.isNotBlank()) { "بيانات الطلب غير مكتملة" }
            db.collection("users").document(targetUserId)
                .collection("orders").document(orderId)
                .delete()
                .await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docPath)
            Result.failure(e)
        }
    }

    suspend fun adminDeleteAllOrders(orders: List<StoreOrder>): Result<Int> {
        val path = "collectionGroup/orders"
        return try {
            requireUserId()
            val validOrders = orders.filter { it.userId.isNotBlank() && it.id.isNotBlank() }
            if (validOrders.isEmpty()) return Result.success(0)
            var deletedCount = 0
            validOrders.chunked(450).forEach { chunk ->
                val batch = db.batch()
                chunk.forEach { order ->
                    val ref = db.collection("users").document(order.userId)
                        .collection("orders").document(order.id)
                    batch.delete(ref)
                }
                batch.commit().await()
                deletedCount += chunk.size
            }
            Result.success(deletedCount)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, path)
            Result.failure(e)
        }
    }

    fun observeUserWarrantyRequests(userId: String): Flow<List<WarrantyReplacementRequest>> = flow {
        if (userId.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "users/$userId/warranty_requests"
        emitAll(
            db.collection("users").document(userId).collection("warranty_requests")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        WarrantyReplacementRequest::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.updatedAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    logStreamErrorIfActive(error, userId, OperationType.LIST, path)
                    throw error
                }
        )
    }

    fun observeAllWarrantyRequestsForAdmin(adminUid: String): Flow<List<WarrantyReplacementRequest>> = flow {
        if (adminUid.isBlank()) {
            emit(emptyList())
            return@flow
        }
        val path = "collectionGroup/warranty_requests"
        emitAll(
            db.collectionGroup("warranty_requests")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        WarrantyReplacementRequest::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.updatedAt?.seconds ?: Long.MAX_VALUE }
                }
                .catch { error ->
                    logStreamErrorIfActive(error, adminUid, OperationType.LIST, path)
                    throw error
                }
        )
    }

    suspend fun createWarrantyReplacementRequest(
        orderId: String?,
        orderNumber: String,
        purchaseTimestampMillis: Long?,
        productId: String,
        productTitle: String,
        customerPhone: String,
        issueDescription: String,
        noCutConfirmed: Boolean,
        noBreakConfirmed: Boolean,
        hasOriginalBoxConfirmed: Boolean
    ): Result<WarrantyReplacementRequest> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/warranty_requests"
        return try {
            val uid = requireUserId()
            val cleanOrderNumber = orderNumber.trim().uppercase().take(32)
            val cleanProductId = productId.trim().take(64)
            val cleanProductTitle = productTitle.trim().take(120)
            val cleanPhone = customerPhone.trim().take(25)
            val cleanIssue = issueDescription.trim().take(500)

            require(cleanOrderNumber.length >= 3) { "رقم الطلب يجب أن يكون 3 أحرف على الأقل" }
            require(cleanProductId.isNotEmpty() && cleanProductTitle.length >= 2) { "اختر المنتج المشمول بالضمان" }
            require(cleanPhone.length >= 6) { "يرجى إدخال رقم موبايل للتواصل صحيح" }
            require(cleanIssue.length >= 5) { "اشرح العطل أو سبب الاستبدال (5 أحرف على الأقل)" }
            require(noCutConfirmed && noBreakConfirmed && hasOriginalBoxConfirmed) {
                "يشترط التأكيد على عدم وجود قطع أو كسر والاحتفاظ بالعلبة الأصلية"
            }
            if (purchaseTimestampMillis != null && purchaseTimestampMillis > 0L) {
                val ageMs = System.currentTimeMillis() - purchaseTimestampMillis
                val oneYearMs = 365L * 24L * 60L * 60L * 1000L
                require(ageMs <= oneYearMs) {
                    "انتهت مدة ضمان الاستبدال (الحد الأقصى سنة واحدة من تاريخ الشراء)"
                }
            }

            val reqRef = db.collection("users").document(uid)
                .collection("warranty_requests").document()
            docPath = reqRef.path

            val email = auth.currentUser?.email?.trim()?.takeIf { it.isNotEmpty() }?.take(120)
            val cleanOrderId = orderId?.trim()?.takeIf { it.isNotEmpty() }?.take(128)
            val validPurchaseMillis = purchaseTimestampMillis?.takeIf { it > 0L }

            val payload = mutableMapOf<String, Any>(
                "userId" to uid,
                "orderNumber" to cleanOrderNumber,
                "productId" to cleanProductId,
                "productTitle" to cleanProductTitle,
                "customerPhone" to cleanPhone,
                "issueDescription" to cleanIssue,
                "noCutConfirmed" to true,
                "noBreakConfirmed" to true,
                "hasOriginalBoxConfirmed" to true,
                "status" to ReplacementStatus.PENDING.key,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
            if (cleanOrderId != null) payload["orderId"] = cleanOrderId
            if (validPurchaseMillis != null) payload["purchaseTimestampMillis"] = validPurchaseMillis
            if (email != null) payload["customerEmail"] = email

            reqRef.set(payload).await()

            Result.success(
                WarrantyReplacementRequest(
                    id = reqRef.id,
                    userId = uid,
                    orderId = cleanOrderId,
                    orderNumber = cleanOrderNumber,
                    purchaseTimestampMillis = validPurchaseMillis,
                    productId = cleanProductId,
                    productTitle = cleanProductTitle,
                    customerEmail = email,
                    customerPhone = cleanPhone,
                    issueDescription = cleanIssue,
                    noCutConfirmed = true,
                    noBreakConfirmed = true,
                    hasOriginalBoxConfirmed = true,
                    status = ReplacementStatus.PENDING.key
                )
            )
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docPath)
            Result.failure(e)
        }
    }

    suspend fun adminUpdateWarrantyStatus(
        targetUserId: String,
        requestId: String,
        newStatus: ReplacementStatus,
        adminNote: String? = null
    ): Result<Unit> {
        val docPath = "users/$targetUserId/warranty_requests/$requestId"
        return try {
            requireUserId()
            require(targetUserId.isNotBlank() && requestId.isNotBlank()) { "بيانات طلب الاستبدال غير صالحة" }
            val cleanNote = adminNote?.trim()?.takeIf { it.isNotEmpty() }?.take(300)
            val updates = mutableMapOf<String, Any>(
                "status" to newStatus.key,
                "updatedAt" to FieldValue.serverTimestamp()
            )
            if (cleanNote != null) {
                updates["adminNote"] = cleanNote
            } else {
                updates["adminNote"] = FieldValue.delete()
            }
            db.collection("users").document(targetUserId)
                .collection("warranty_requests").document(requestId)
                .update(updates)
                .await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docPath)
            Result.failure(e)
        }
    }

    private fun sha256Hex(input: String): String {
        val bytes = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
        return bytes.joinToString("") { "%02x".format(it) }
    }
}
