package com.example.data.model

import androidx.annotation.Keep
import androidx.compose.ui.graphics.Color
import com.example.config.StoreConfig
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp

enum class StoreCategory(val key: String, val labelAr: String) {
    ALL("all", "الكل"),
    CHARGERS("chargers", "شواحن وكابلات"),
    AUDIO("audio", "سماعات وصوتيات"),
    PROTECTION("protection", "حماية وجرابات"),
    GAMING_GEAR("gaming_gear", "إكسسوارات جيمنج"),
    WARRANTY("warranty", "منتجات بضمان"),
    GAME_TOPUP("game_topup", "شحن ألعاب")
}

enum class CartItemType(val key: String) {
    ACCESSORY("accessory"),
    TOPUP("topup");

    companion object {
        fun fromKey(raw: String): CartItemType =
            entries.firstOrNull { it.key == raw } ?: ACCESSORY
    }
}

enum class OrderStatus(val key: String, val labelAr: String) {
    AWAITING_PAYMENT_REVIEW("awaiting_payment_review", "بانتظار تأكيد الدفع"),
    PENDING("pending", "قيد التجهيز"),
    PROCESSING("processing", "تم تأكيد الدفع • جاري التنفيذ"),
    COMPLETED("completed", "مكتمل"),
    CANCELLED("cancelled", "ملغي");

    companion object {
        fun fromKey(raw: String): OrderStatus =
            entries.firstOrNull { it.key == raw } ?: AWAITING_PAYMENT_REVIEW
    }
}

enum class PaymentMethod(
    val key: String,
    val labelAr: String,
    val subtitleAr: String,
    val targetNumber: String?
) {
    VODAFONE_CASH(
        key = "vodafone_cash",
        labelAr = "فودافون كاش",
        subtitleAr = "حوّل المبلغ إلى ${StoreConfig.VODAFONE_CASH_NUMBER}",
        targetNumber = StoreConfig.VODAFONE_CASH_NUMBER
    ),
    INSTAPAY(
        key = "instapay",
        labelAr = "إنستاباي (InstaPay)",
        subtitleAr = "حوّل المبلغ إلى ${StoreConfig.INSTAPAY_NUMBER}",
        targetNumber = StoreConfig.INSTAPAY_NUMBER
    ),
    CASH(
        key = "cash",
        labelAr = "الدفع عند الاستلام",
        subtitleAr = "متاح لطلبات إكسسوارات الموبايل فقط",
        targetNumber = null
    );

    companion object {
        fun fromKey(raw: String): PaymentMethod =
            entries.firstOrNull { it.key == raw } ?: VODAFONE_CASH

        fun displayLabelForKey(raw: String): String = when (raw) {
            "card" -> "بطاقة بنكية (طلب سابق)"
            else -> entries.firstOrNull { it.key == raw }?.labelAr ?: VODAFONE_CASH.labelAr
        }
    }
}

data class ProductItem(
    val id: String,
    val titleAr: String,
    val subtitleAr: String,
    val descriptionAr: String,
    val category: StoreCategory,
    val categoryKey: String = category.key,
    val priceEgp: Double,
    val originalPriceEgp: Double? = null,
    val rating: Double = 4.8,
    val specs: List<String> = emptyList(),
    val accentColor: Color,
    val badgeAr: String? = null,
    val featuredDeal: Boolean = false,
    val warrantyMonths: Int = 0,
    val imageRes: Int? = null,
    val imageData: String? = null
) {
    val hasOneYearWarranty: Boolean
        get() = warrantyMonths > 0 || categoryKey == StoreCategory.WARRANTY.key
}

data class TopUpPackage(
    val id: String,
    val label: String,
    val amountText: String,
    val bonusText: String? = null,
    val priceEgp: Double,
    val popular: Boolean = false
)

data class GameTopUpTitle(
    val id: String,
    val nameAr: String,
    val nameEn: String,
    val currencyNameAr: String,
    val deliveryTimeAr: String,
    val requiresServerZone: Boolean,
    val idPlaceholderAr: String,
    val zonePlaceholderAr: String = "معرف السيرفر (Zone ID)",
    val accentColor: Color,
    val packages: List<TopUpPackage>,
    val imageRes: Int? = null,
    val imageData: String? = null
)

@Keep
@IgnoreExtraProperties
data class CartItem(
    @DocumentId val id: String = "",
    val userId: String = "",
    val productId: String = "",
    val title: String = "",
    val itemType: String = CartItemType.ACCESSORY.key,
    val unitPrice: Double = 0.0,
    val quantity: Long = 1L,
    val packageLabel: String? = null,
    val playerId: String? = null,
    val serverZone: String? = null,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class StoreOrder(
    @DocumentId val id: String = "",
    val userId: String = "",
    val orderNumber: String = "",
    val status: String = OrderStatus.AWAITING_PAYMENT_REVIEW.key,
    val paymentMethod: String = PaymentMethod.VODAFONE_CASH.key,
    val itemsSummary: String = "",
    val itemsCount: Long = 1L,
    val subtotal: Double = 0.0,
    val discount: Double = 0.0,
    val shippingFee: Double = 0.0,
    val totalAmount: Double = 0.0,
    val hasPhysicalItems: Boolean = false,
    val paymentVerified: Boolean = false,
    val payerPhone: String? = null,
    val transferredAmount: Double? = null,
    val customerEmail: String? = null,
    val recipientName: String? = null,
    val phone: String? = null,
    val shippingAddress: String? = null,
    val topUpDetails: String? = null,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class SavedGameAccount(
    @DocumentId val id: String = "",
    val userId: String = "",
    val gameId: String = "pubg",
    val gameName: String = "",
    val playerId: String = "",
    val serverZone: String? = null,
    val nickname: String? = null,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class FavoriteItem(
    @DocumentId val id: String = "",
    val userId: String = "",
    val productId: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null
)

enum class TicketStatus(val key: String, val labelAr: String) {
    OPEN("open", "مفتوحة • بانتظار الرد"),
    ANSWERED("answered", "تم الرد من المطور"),
    CLOSED("closed", "مغلقة");

    companion object {
        fun fromKey(raw: String): TicketStatus =
            entries.firstOrNull { it.key == raw } ?: OPEN
    }
}

enum class TicketSenderRole(val key: String) {
    CUSTOMER("customer"),
    ADMIN("admin")
}

@Keep
@IgnoreExtraProperties
data class SupportTicket(
    @DocumentId val id: String = "",
    val userId: String = "",
    val orderId: String = "",
    val orderNumber: String = "",
    val orderTotal: Double = 0.0,
    val paymentMethod: String = PaymentMethod.VODAFONE_CASH.key,
    val subject: String = "",
    val status: String = TicketStatus.OPEN.key,
    val lastMessage: String = "",
    val customerEmail: String? = null,
    val customerName: String? = null,
    val unreadForAdmin: Boolean = false,
    val unreadForCustomer: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class TicketMessage(
    @DocumentId val id: String = "",
    val ticketId: String = "",
    val senderId: String = "",
    val senderRole: String = TicketSenderRole.CUSTOMER.key,
    val senderName: String = "",
    val body: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class LiveStoreSettings(
    val shippingFeeEgp: Double = StoreConfig.STANDARD_SHIPPING_FEE_EGP,
    val freeShippingThresholdEgp: Double = StoreConfig.FREE_SHIPPING_THRESHOLD_EGP,
    val vodafoneCashNumber: String = StoreConfig.VODAFONE_CASH_NUMBER,
    val instapayNumber: String = StoreConfig.INSTAPAY_NUMBER,
    val storeNoticeBanner: String? = null,
    val categoryLabels: Map<String, String> = emptyMap(),
    val customCategories: Map<String, String> = emptyMap(),
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun labelForCategory(category: StoreCategory): String =
        categoryLabels[category.key]?.takeIf { it.isNotBlank() } ?: category.labelAr

    fun labelForCategoryKey(key: String): String {
        categoryLabels[key]?.takeIf { it.isNotBlank() }?.let { return it }
        customCategories[key]?.takeIf { it.isNotBlank() }?.let { return it }
        StoreCategory.entries.firstOrNull { it.key == key }?.let { return it.labelAr }
        return key
    }

    fun allAccessoryCategoryEntries(): List<Pair<String, String>> {
        val base = StoreCategory.entries
            .filter { it != StoreCategory.ALL && it != StoreCategory.GAME_TOPUP }
            .map { it.key to labelForCategory(it) }
        val custom = customCategories.entries
            .sortedBy { it.key }
            .mapNotNull { (key, value) ->
                val clean = labelForCategoryKey(key).trim()
                if (key.isBlank() || clean.isBlank() || value.isBlank()) null else (key to clean)
            }
        return base + custom
    }

    fun allStoreFilterEntries(): List<Pair<String, String>> {
        val allEntry = StoreCategory.ALL.key to labelForCategory(StoreCategory.ALL)
        val accessories = allAccessoryCategoryEntries()
        val topUpEntry = StoreCategory.GAME_TOPUP.key to labelForCategory(StoreCategory.GAME_TOPUP)
        return listOf(allEntry) + accessories + listOf(topUpEntry)
    }

    fun targetNumberFor(method: PaymentMethod): String? = when (method) {
        PaymentMethod.VODAFONE_CASH -> vodafoneCashNumber.ifBlank { StoreConfig.VODAFONE_CASH_NUMBER }
        PaymentMethod.INSTAPAY -> instapayNumber.ifBlank { StoreConfig.INSTAPAY_NUMBER }
        PaymentMethod.CASH -> null
    }
}

@Keep
@IgnoreExtraProperties
data class DeveloperAuthRecord(
    val username: String = "",
    val passwordHash: String = "",
    val salt: String = "",
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class RemoteCatalogItem(
    @DocumentId val id: String = "",
    val itemKind: String = "accessory",
    val titleAr: String = "",
    val subtitleAr: String? = null,
    val descriptionAr: String? = null,
    val categoryKey: String? = null,
    val gameId: String? = null,
    val amountText: String? = null,
    val priceEgp: Double = 0.0,
    val originalPriceEgp: Double? = null,
    val badgeAr: String? = null,
    val featuredDeal: Boolean = false,
    val warrantyMonths: Int = 0,
    val active: Boolean = true,
    val imageData: String? = null,
    val nameEn: String? = null,
    val currencyNameAr: String? = null,
    val deliveryTimeAr: String? = null,
    val idPlaceholderAr: String? = null,
    val zonePlaceholderAr: String? = null,
    val requiresServerZone: Boolean = false,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

object StoreUiSlots {
    const val HERO_BANNER = "ui_hero_banner"
    const val ACCESSORIES_BANNER = "ui_accessories_banner"
    const val GAMING_BANNER = "ui_gaming_banner"
    const val STORE_LOGO = "ui_store_logo"
}

@Keep
@IgnoreExtraProperties
data class StorePromoCode(
    @DocumentId val id: String = "",
    val code: String = "",
    val discountType: String = "percent",
    val discountValue: Double = 0.0,
    val minOrderEgp: Double = 0.0,
    val maxDiscountEgp: Double = 300.0,
    val descriptionAr: String = "",
    val active: Boolean = true,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toPromoRule(): StoreConfig.PromoRule {
        val cleanCode = code.trim().uppercase()
        return if (discountType == "fixed") {
            StoreConfig.PromoRule(
                code = cleanCode,
                percentDiscount = 0.0,
                fixedDiscountEgp = discountValue.coerceAtLeast(0.0),
                minOrderEgp = minOrderEgp.coerceAtLeast(0.0),
                maxDiscountEgp = maxDiscountEgp.coerceAtLeast(0.0),
                descriptionAr = descriptionAr.ifBlank { "خصم ${discountValue.toInt()} ج.م" }
            )
        } else {
            StoreConfig.PromoRule(
                code = cleanCode,
                percentDiscount = (discountValue / 100.0).coerceIn(0.01, 0.95),
                fixedDiscountEgp = 0.0,
                minOrderEgp = minOrderEgp.coerceAtLeast(0.0),
                maxDiscountEgp = if (maxDiscountEgp > 0.0) maxDiscountEgp else 500000.0,
                descriptionAr = descriptionAr.ifBlank { "خصم ${discountValue.toInt()}%" }
            )
        }
    }
}

enum class AnnouncementKind(val key: String, val labelAr: String) {
    OFFER("offer", "عرض وخصم"),
    PRODUCT("product", "منتج جديد"),
    ALERT("alert", "تنبيه مهم");

    companion object {
        fun fromKey(raw: String): AnnouncementKind =
            entries.firstOrNull { it.key == raw } ?: OFFER
    }
}

@Keep
@IgnoreExtraProperties
data class StoreAnnouncement(
    @DocumentId val id: String = "",
    val titleAr: String = "",
    val bodyAr: String = "",
    val kind: String = AnnouncementKind.OFFER.key,
    val promoCode: String? = null,
    val targetGameId: String? = null,
    val targetCategoryKey: String? = null,
    val imageData: String? = null,
    val pinned: Boolean = false,
    val active: Boolean = true,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

data class FlashOfferDeal(
    val id: String,
    val titleAr: String,
    val subtitleAr: String,
    val descriptionAr: String,
    val categoryKey: String,
    val priceEgp: Double,
    val originalPriceEgp: Double?,
    val badgeAr: String?,
    val imageData: String?,
    val imageRes: Int? = null,
    val accentColor: Color,
    val isFromFlashCatalog: Boolean = true
) {
    val discountPercent: Int
        get() {
            val orig = originalPriceEgp ?: return 0
            if (orig <= priceEgp || orig <= 0.0) return 0
            return (((orig - priceEgp) / orig) * 100.0).toInt().coerceIn(1, 99)
        }
}

enum class ReplacementStatus(val key: String, val labelAr: String) {
    PENDING("pending", "قيد المراجعة"),
    APPROVED("approved", "تمت الموافقة للاستبدال"),
    COMPLETED("completed", "تم الاستبدال بنجاح"),
    REJECTED("rejected", "مرفوض (مخالف لشروط الضمان)");

    companion object {
        fun fromKey(raw: String): ReplacementStatus =
            entries.firstOrNull { it.key == raw } ?: PENDING
    }
}

@Keep
@IgnoreExtraProperties
data class WarrantyReplacementRequest(
    @DocumentId val id: String = "",
    val userId: String = "",
    val orderId: String? = null,
    val orderNumber: String = "",
    val purchaseTimestampMillis: Long? = null,
    val productId: String = "",
    val productTitle: String = "",
    val customerEmail: String? = null,
    val customerPhone: String = "",
    val issueDescription: String = "",
    val noCutConfirmed: Boolean = false,
    val noBreakConfirmed: Boolean = false,
    val hasOriginalBoxConfirmed: Boolean = false,
    val status: String = ReplacementStatus.PENDING.key,
    val adminNote: String? = null,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)


