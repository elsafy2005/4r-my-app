package com.example.data.local

import android.content.Context
import com.example.data.model.CartItem
import com.example.data.model.CartItemType
import org.json.JSONArray
import org.json.JSONObject

class StoreLocalPrefs(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun loadSeenAnnouncementIds(userKey: String): Set<String> {
        val cleanKey = userKey.ifBlank { "guest" }
        return prefs.getStringSet("${KEY_SEEN_PREFIX}$cleanKey", emptySet())?.toSet() ?: emptySet()
    }

    fun saveSeenAnnouncementIds(userKey: String, ids: Set<String>) {
        val cleanKey = userKey.ifBlank { "guest" }
        prefs.edit().putStringSet("${KEY_SEEN_PREFIX}$cleanKey", ids).apply()
    }

    fun loadGuestCartItems(): List<CartItem> {
        val raw = prefs.getString(KEY_GUEST_CART, null).orEmpty()
        if (raw.isBlank()) return emptyList()
        return runCatching {
            val array = JSONArray(raw)
            buildList {
                for (i in 0 until array.length()) {
                    val obj = array.optJSONObject(i) ?: continue
                    val productId = obj.optString("productId").takeIf { it.isNotBlank() } ?: continue
                    val title = obj.optString("title").takeIf { it.isNotBlank() } ?: continue
                    val unitPrice = obj.optDouble("unitPrice", 0.0)
                    if (unitPrice <= 0.0) continue
                    add(
                        CartItem(
                            id = obj.optString("id").ifBlank { "guest_${productId}_$i" },
                            userId = "guest",
                            productId = productId,
                            title = title,
                            itemType = obj.optString("itemType", CartItemType.ACCESSORY.key),
                            unitPrice = unitPrice,
                            quantity = obj.optLong("quantity", 1L).coerceIn(1L, 20L),
                            packageLabel = obj.optString("packageLabel").takeIf { it.isNotBlank() },
                            playerId = obj.optString("playerId").takeIf { it.isNotBlank() },
                            serverZone = obj.optString("serverZone").takeIf { it.isNotBlank() }
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    fun saveGuestCartItems(items: List<CartItem>) {
        val array = JSONArray()
        items.forEach { item ->
            val obj = JSONObject().apply {
                put("id", item.id)
                put("productId", item.productId)
                put("title", item.title)
                put("itemType", item.itemType)
                put("unitPrice", item.unitPrice)
                put("quantity", item.quantity)
                item.packageLabel?.let { put("packageLabel", it) }
                item.playerId?.let { put("playerId", it) }
                item.serverZone?.let { put("serverZone", it) }
            }
            array.put(obj)
        }
        prefs.edit().putString(KEY_GUEST_CART, array.toString()).apply()
    }

    fun clearGuestCartItems() {
        prefs.edit().remove(KEY_GUEST_CART).apply()
    }

    fun loadNotifiedAnnouncementIds(): Set<String> {
        return prefs.getStringSet(KEY_NOTIFIED_ANNOUNCEMENTS, emptySet())?.toSet() ?: emptySet()
    }

    fun markAnnouncementsNotified(ids: Collection<String>) {
        if (ids.isEmpty()) return
        val updated = loadNotifiedAnnouncementIds() + ids
        prefs.edit().putStringSet(KEY_NOTIFIED_ANNOUNCEMENTS, updated).apply()
    }

    fun hasPromptedNotificationPermission(): Boolean {
        return prefs.getBoolean(KEY_PROMPTED_NOTIF_PERM, false)
    }

    fun setPromptedNotificationPermission() {
        prefs.edit().putBoolean(KEY_PROMPTED_NOTIF_PERM, true).apply()
    }

    private companion object {
        const val PREFS_NAME = "store_4r_local_prefs"
        const val KEY_SEEN_PREFIX = "seen_announcements_"
        const val KEY_GUEST_CART = "guest_cart_items_json"
        const val KEY_NOTIFIED_ANNOUNCEMENTS = "notified_announcement_ids"
        const val KEY_PROMPTED_NOTIF_PERM = "prompted_notification_permission"
    }
}
