package com.example.config

/**
 * ============================================================
 * إعدادات متجر 4R — ملف مخصص لسهولة تعديل الأرقام والأسعار والأكواد
 * ============================================================
 * - لتعديل المنتجات وباقات الألعاب والأسعار: افتح StoreCatalog.kt
 * - لتعديل أرقام التحويل أو رسوم الشحن أو أكواد الخصم: عدّل القيم هنا فقط.
 */
object StoreConfig {

    // اسم المتجر
    const val STORE_NAME = "4R"

    // أرقام التحويل الرسمية
    const val VODAFONE_CASH_NUMBER = "01060842931"
    const val INSTAPAY_NUMBER = "01014796589"

    // بريد المدير المخوّل بمراجعة الطلبات وتأكيد الدفع من داخل التطبيق
    val ADMIN_EMAILS: Set<String> = setOf("zezosoly015@gmail.com")

    // إعدادات الشحن للإكسسوارات (بالجنيه المصري)
    const val FREE_SHIPPING_THRESHOLD_EGP = 1000.0
    const val STANDARD_SHIPPING_FEE_EGP = 50.0

    // أكواد الخصم الفعالة (الكود -> نسبة الخصم أو المبلغ الثابت)
    data class PromoRule(
        val code: String,
        val percentDiscount: Double = 0.0,
        val fixedDiscountEgp: Double = 0.0,
        val minOrderEgp: Double = 0.0,
        val maxDiscountEgp: Double = 300.0,
        val descriptionAr: String
    )

    val PROMO_RULES: List<PromoRule> = listOf(
        PromoRule(
            code = "4R10",
            percentDiscount = 0.10,
            maxDiscountEgp = 300.0,
            descriptionAr = "خصم 10% (حد أقصى 300 ج.م)"
        ),
        PromoRule(
            code = "TECH10",
            percentDiscount = 0.10,
            maxDiscountEgp = 300.0,
            descriptionAr = "خصم 10% (حد أقصى 300 ج.م)"
        ),
        PromoRule(
            code = "GAMER50",
            fixedDiscountEgp = 50.0,
            minOrderEgp = 400.0,
            descriptionAr = "خصم فوري 50 ج.م للطلبات من 400 ج.م"
        )
    )

    private val EGYPT_MOBILE_REGEX = Regex("^01[0125][0-9]{8}$")

    fun normalizeDigits(raw: String): String {
        val sb = StringBuilder(raw.length)
        for (ch in raw.trim()) {
            when (ch) {
                in '٠'..'٩' -> sb.append(('0'.code + (ch.code - '٠'.code)).toChar())
                in '۰'..'۹' -> sb.append(('0'.code + (ch.code - '۰'.code)).toChar())
                else -> sb.append(ch)
            }
        }
        return sb.toString()
    }

    fun normalizeEgyptianPhone(raw: String): String {
        var cleaned = normalizeDigits(raw)
            .replace(" ", "")
            .replace("-", "")
            .replace("(", "")
            .replace(")", "")
        if (cleaned.startsWith("+20")) {
            cleaned = "0" + cleaned.removePrefix("+20")
        } else if (cleaned.startsWith("0020")) {
            cleaned = "0" + cleaned.removePrefix("0020")
        } else if (cleaned.startsWith("20") && cleaned.length == 12) {
            cleaned = "0" + cleaned.removePrefix("20")
        }
        return cleaned
    }

    fun isValidEgyptianMobile(raw: String): Boolean {
        return EGYPT_MOBILE_REGEX.matches(normalizeEgyptianPhone(raw))
    }

    fun isValidInstaPaySender(raw: String): Boolean {
        val cleaned = normalizeDigits(raw).trim()
        return isValidEgyptianMobile(cleaned) ||
            (cleaned.length >= 4 && !cleaned.contains(" "))
    }
}
