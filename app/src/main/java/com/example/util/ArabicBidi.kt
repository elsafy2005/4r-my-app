package com.example.util

/**
 * Helpers for Unicode Bidirectional (BiDi) isolation so mixed Arabic (RTL)
 * and English/code/brand tokens (LTR, such as "4R", "4R10", "4R-123456",
 * "Player ID", "Google", "InstaPay", "65W", "USB-C") always stay grouped
 * cleanly and consistently in both Compose UI and OS Notifications/Snackbars.
 */
object ArabicBidi {
    const val LRI = "\u2066"
    const val RLI = "\u2067"
    const val FSI = "\u2068"
    const val PDI = "\u2069"

    private val HAS_ARABIC_REGEX = Regex("[\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF]")
    private val HAS_LATIN_REGEX = Regex("[A-Za-z]")

    // Matches LTR tokens or multi-word English phrases (e.g. "4R", "4R10", "4R-123456",
    // "Player ID", "PUBG Mobile", "10%", "65W", "zezosoly@gmail.com", "01060842931").
    private val LTR_RUN_REGEX = Regex(
        """(?<![\u2066\u2067\u2068])[+\-]?(?:[A-Za-z0-9]+(?:[@._+\-/&:][A-Za-z0-9]+)*%?)(?:\s+[A-Za-z0-9]+(?:[@._+\-/&:][A-Za-z0-9]+)*%?)*(?![\u2069])"""
    )

    fun ltr(text: String): String {
        if (text.isEmpty()) return text
        if (text.startsWith(LRI) && text.endsWith(PDI)) return text
        return "$LRI$text$PDI"
    }

    fun autoIsolate(text: String): String {
        if (text.isEmpty()) return text
        if ((text.startsWith(LRI) || text.startsWith(RLI) || text.startsWith(FSI)) && text.endsWith(PDI)) {
            return text
        }
        return if (!HAS_ARABIC_REGEX.containsMatchIn(text)) {
            "$LRI$text$PDI"
        } else {
            "$FSI$text$PDI"
        }
    }

    fun formatMixed(text: String): String {
        if (text.isBlank()) return text
        if (!HAS_ARABIC_REGEX.containsMatchIn(text)) return text
        if (text.startsWith(RLI) && text.endsWith(PDI)) return text

        val isolatedTokens = LTR_RUN_REGEX.replace(text) { match ->
            val token = match.value
            val shouldIsolate = HAS_LATIN_REGEX.containsMatchIn(token) ||
                token.contains('%') ||
                token.contains('-') ||
                token.contains('/') ||
                token.contains('@') ||
                token.contains('.') ||
                token.contains('+') ||
                token.length >= 4
            if (shouldIsolate) "$LRI$token$PDI" else token
        }

        return "$RLI$isolatedTokens$PDI"
    }
}
