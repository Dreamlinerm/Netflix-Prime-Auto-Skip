package dev.krebber.streamingenhanced

import android.content.SharedPreferences
import android.net.Uri
import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import org.json.JSONObject

/**
 * Turns the remote cursor of src/android/tv-navigation.ts into real mouse input, so sites
 * react as to a mouse: hover menus, player controls, and clicks that check `isTrusted`.
 * Messages are `{ action: "move" | "click", x, y }` with x and y as fractions of the window,
 * and `{ action: "leave" }`, which moves the mouse out of the page: sites close what they
 * opened on hover.
 * It also remembers the navigation mode (focus or cursor) across pages: `{ action: "getMode" }`
 * replies `{ mode }`, and `{ action: "setMode", mode }` stores it.
 */
class MousePointer(private val prefs: SharedPreferences, private val target: () -> View) :
    WebViewCompat.WebMessageListener {
    /** Where the mouse is, as the page leaves it there. */
    private var lastX = 0f
    private var lastY = 0f

    override fun onPostMessage(
        view: WebView,
        message: WebMessageCompat,
        sourceOrigin: Uri,
        isMainFrame: Boolean,
        replyProxy: JavaScriptReplyProxy,
    ) {
        if (!isMainFrame) return
        val json = runCatching { JSONObject(message.data ?: return) }.getOrNull() ?: return
        when (json.optString("action")) {
            "getMode" -> {
                replyProxy.postMessage(JSONObject().put("mode", prefs.getString(MODE_KEY, "focus")).toString())
                return
            }
            "setMode" -> {
                val mode = json.optString("mode")
                if (mode == "focus" || mode == "cursor") prefs.edit().putString(MODE_KEY, mode).apply()
                return
            }
            "leave" -> {
                target().dispatchGenericMotionEvent(event(MotionEvent.ACTION_HOVER_EXIT, lastX, lastY, 0))
                return
            }
        }
        val x = json.optDouble("x", Double.NaN)
        val y = json.optDouble("y", Double.NaN)
        if (x !in 0.0..1.0 || y !in 0.0..1.0) return
        val targetView = target()
        val px = (x * targetView.width).toFloat()
        val py = (y * targetView.height).toFloat()
        lastX = px
        lastY = py
        when (json.optString("action")) {
            "move" -> targetView.dispatchGenericMotionEvent(event(MotionEvent.ACTION_HOVER_MOVE, px, py, 0))
            "click" -> click(targetView, px, py)
        }
    }

    private fun click(view: View, x: Float, y: Float) {
        val primary = MotionEvent.BUTTON_PRIMARY
        view.dispatchGenericMotionEvent(event(MotionEvent.ACTION_HOVER_MOVE, x, y, 0))
        val downTime = SystemClock.uptimeMillis()
        view.dispatchTouchEvent(event(MotionEvent.ACTION_DOWN, x, y, primary, downTime))
        view.dispatchGenericMotionEvent(event(MotionEvent.ACTION_BUTTON_PRESS, x, y, primary, downTime, primary))
        view.dispatchGenericMotionEvent(event(MotionEvent.ACTION_BUTTON_RELEASE, x, y, 0, downTime, primary))
        view.dispatchTouchEvent(event(MotionEvent.ACTION_UP, x, y, 0, downTime))
    }

    private fun event(
        action: Int,
        x: Float,
        y: Float,
        buttonState: Int,
        downTime: Long = SystemClock.uptimeMillis(),
        actionButton: Int = 0,
    ): MotionEvent {
        val properties = MotionEvent.PointerProperties().apply {
            id = 0
            toolType = MotionEvent.TOOL_TYPE_MOUSE
        }
        val coords = MotionEvent.PointerCoords().apply {
            this.x = x
            this.y = y
            pressure = if (buttonState != 0) 1f else 0f
            size = 1f
        }
        val event = MotionEvent.obtain(
            downTime, SystemClock.uptimeMillis(), action, 1, arrayOf(properties), arrayOf(coords),
            0, buttonState, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0,
        )
        if (actionButton != 0) setActionButton(event, actionButton)
        return event
    }

    /** MotionEvent.setActionButton is hidden; without it, BUTTON_PRESS has no button. */
    private fun setActionButton(event: MotionEvent, button: Int) {
        runCatching {
            MotionEvent::class.java.getMethod("setActionButton", Int::class.javaPrimitiveType).invoke(event, button)
        }
    }

    companion object {
        const val JS_OBJECT_NAME = "seTv"
        private const val MODE_KEY = "navigation_mode"
    }
}
