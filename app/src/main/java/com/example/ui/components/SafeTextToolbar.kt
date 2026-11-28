package com.example.ui.components

import android.graphics.Rect as AndroidRect
import android.view.ActionMode
import android.view.Menu
import android.view.MenuItem
import android.view.View
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.TextToolbar
import androidx.compose.ui.platform.TextToolbarStatus
import kotlin.math.roundToInt

/**
 * Custom [TextToolbar] wrapper that prevents double-finishing or detaching-after-destroy
 * of AOSP [ActionMode.TYPE_FLOATING] (which logs "Destroying unexpected ActionMode instance
 * of TYPE_FLOATING ... Expected null" when Compose invokes hide() inside action callbacks
 * or while a ModalBottomSheet/Dialog DecorView detaches).
 */
class SafeAndroidTextToolbar(private val view: View) : TextToolbar {

    private var actionMode: ActionMode? = null
    private var menuRect: Rect = Rect.Zero
    private var onCopyRequested: (() -> Unit)? = null
    private var onPasteRequested: (() -> Unit)? = null
    private var onCutRequested: (() -> Unit)? = null
    private var onSelectAllRequested: (() -> Unit)? = null

    override var status: TextToolbarStatus = TextToolbarStatus.Hidden
        private set

    private val callback = object : ActionMode.Callback2() {
        override fun onCreateActionMode(mode: ActionMode?, menu: Menu?): Boolean {
            if (menu == null || mode == null) return false
            populateMenu(menu)
            return menu.size() > 0
        }

        override fun onPrepareActionMode(mode: ActionMode?, menu: Menu?): Boolean {
            if (menu == null || mode == null) return false
            menu.clear()
            populateMenu(menu)
            return true
        }

        override fun onActionItemClicked(mode: ActionMode?, item: MenuItem?): Boolean {
            when (item?.itemId) {
                MENU_ITEM_COPY -> onCopyRequested?.invoke()
                MENU_ITEM_PASTE -> onPasteRequested?.invoke()
                MENU_ITEM_CUT -> onCutRequested?.invoke()
                MENU_ITEM_SELECT_ALL -> onSelectAllRequested?.invoke()
                else -> return false
            }
            if (actionMode === mode) {
                hide()
            }
            return true
        }

        override fun onDestroyActionMode(mode: ActionMode?) {
            if (actionMode === mode) {
                actionMode = null
                status = TextToolbarStatus.Hidden
            }
        }

        override fun onGetContentRect(mode: ActionMode?, view: View?, outRect: AndroidRect?) {
            outRect?.set(
                menuRect.left.roundToInt(),
                menuRect.top.roundToInt(),
                menuRect.right.roundToInt(),
                menuRect.bottom.roundToInt()
            )
        }
    }

    private fun populateMenu(menu: Menu) {
        onCopyRequested?.let {
            menu.add(Menu.NONE, MENU_ITEM_COPY, MENU_ITEM_COPY, android.R.string.copy)
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_IF_ROOM)
        }
        onPasteRequested?.let {
            menu.add(Menu.NONE, MENU_ITEM_PASTE, MENU_ITEM_PASTE, android.R.string.paste)
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_IF_ROOM)
        }
        onCutRequested?.let {
            menu.add(Menu.NONE, MENU_ITEM_CUT, MENU_ITEM_CUT, android.R.string.cut)
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_IF_ROOM)
        }
        onSelectAllRequested?.let {
            menu.add(Menu.NONE, MENU_ITEM_SELECT_ALL, MENU_ITEM_SELECT_ALL, android.R.string.selectAll)
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_IF_ROOM)
        }
    }

    override fun showMenu(
        rect: Rect,
        onCopyRequested: (() -> Unit)?,
        onPasteRequested: (() -> Unit)?,
        onCutRequested: (() -> Unit)?,
        onSelectAllRequested: (() -> Unit)?
    ) {
        if (!view.isAttachedToWindow) return

        this.menuRect = rect
        this.onCopyRequested = onCopyRequested
        this.onPasteRequested = onPasteRequested
        this.onCutRequested = onCutRequested
        this.onSelectAllRequested = onSelectAllRequested

        val current = actionMode
        if (current == null) {
            val started = view.startActionMode(callback, ActionMode.TYPE_FLOATING)
            actionMode = started
            status = if (started != null) TextToolbarStatus.Shown else TextToolbarStatus.Hidden
        } else {
            status = TextToolbarStatus.Shown
            current.invalidate()
        }
    }

    override fun hide() {
        val current = actionMode
        actionMode = null
        status = TextToolbarStatus.Hidden
        if (current != null && view.isAttachedToWindow) {
            current.finish()
        }
    }

    private companion object {
        const val MENU_ITEM_COPY = 0
        const val MENU_ITEM_PASTE = 1
        const val MENU_ITEM_CUT = 2
        const val MENU_ITEM_SELECT_ALL = 3
    }
}

@Composable
fun ProvideSafeTextToolbar(content: @Composable () -> Unit) {
    val view = LocalView.current
    val safeToolbar = remember(view) { SafeAndroidTextToolbar(view) }
    DisposableEffect(safeToolbar) {
        onDispose { safeToolbar.hide() }
    }
    CompositionLocalProvider(LocalTextToolbar provides safeToolbar, content = content)
}
