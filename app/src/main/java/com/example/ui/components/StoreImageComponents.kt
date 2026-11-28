package com.example.ui.components

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.roundToInt

@Composable
fun StoreCatalogImage(
    imageData: String?,
    imageRes: Int?,
    fallbackIcon: ImageVector,
    accentColor: Color,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    iconSize: Dp = 44.dp
) {
    val cleanData = imageData?.trim()?.takeIf { it.isNotEmpty() }
    val decodedBitmap = remember(cleanData) {
        decodeDataUriBitmap(cleanData)
    }

    Box(
        modifier = modifier.background(
            Brush.linearGradient(
                colors = listOf(
                    accentColor.copy(alpha = 0.28f),
                    accentColor.copy(alpha = 0.08f)
                )
            )
        ),
        contentAlignment = Alignment.Center
    ) {
        when {
            decodedBitmap != null -> {
                Image(
                    bitmap = decodedBitmap,
                    contentDescription = contentDescription,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }

            cleanData != null && (cleanData.startsWith("https://", ignoreCase = true) ||
                cleanData.startsWith("http://", ignoreCase = true) ||
                cleanData.startsWith("content://", ignoreCase = true)) -> {
                AsyncImage(
                    model = cleanData,
                    contentDescription = contentDescription,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }

            imageRes != null -> {
                Image(
                    painter = painterResource(id = imageRes),
                    contentDescription = contentDescription,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }

            else -> {
                Icon(
                    imageVector = fallbackIcon,
                    contentDescription = contentDescription,
                    tint = accentColor,
                    modifier = Modifier.size(iconSize)
                )
            }
        }
    }
}

private fun decodeDataUriBitmap(dataUri: String?): ImageBitmap? {
    if (dataUri == null || !dataUri.startsWith("data:image", ignoreCase = true)) return null
    val commaIdx = dataUri.indexOf(',')
    if (commaIdx <= 0 || commaIdx >= dataUri.length - 1) return null
    return runCatching {
        val base64Part = dataUri.substring(commaIdx + 1)
        val bytes = Base64.decode(base64Part, Base64.DEFAULT)
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()
    }.getOrNull()
}

fun encodePickedImageToDataUri(context: Context, uri: Uri): String? = runCatching {
    val resolver = context.contentResolver
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    resolver.openInputStream(uri)?.use { stream ->
        BitmapFactory.decodeStream(stream, null, bounds)
    }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

    var inSample = 1
    val maxOriginal = max(bounds.outWidth, bounds.outHeight)
    while (maxOriginal / inSample > 900) {
        inSample *= 2
    }

    val decodeOpts = BitmapFactory.Options().apply { inSampleSize = inSample }
    val sampled = resolver.openInputStream(uri)?.use { stream ->
        BitmapFactory.decodeStream(stream, null, decodeOpts)
    } ?: return null

    var currentBitmap = resizeBitmapToMaxEdge(sampled, 512)
    if (currentBitmap !== sampled) sampled.recycle()

    val qualitySteps = intArrayOf(78, 62, 46, 32)
    for (edgeLimit in intArrayOf(512, 360)) {
        if (max(currentBitmap.width, currentBitmap.height) > edgeLimit) {
            val resized = resizeBitmapToMaxEdge(currentBitmap, edgeLimit)
            if (resized !== currentBitmap) currentBitmap.recycle()
            currentBitmap = resized
        }
        for (q in qualitySteps) {
            val baos = ByteArrayOutputStream()
            currentBitmap.compress(Bitmap.CompressFormat.JPEG, q, baos)
            val bytes = baos.toByteArray()
            val encoded = "data:image/jpeg;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
            if (encoded.length <= 320_000) {
                currentBitmap.recycle()
                return encoded
            }
        }
    }
    currentBitmap.recycle()
    null
}.getOrNull()

private fun resizeBitmapToMaxEdge(source: Bitmap, maxEdge: Int): Bitmap {
    val w = source.width
    val h = source.height
    val longest = max(w, h)
    if (longest <= maxEdge || longest <= 0) return source
    val scale = maxEdge.toFloat() / longest.toFloat()
    val targetW = (w * scale).roundToInt().coerceAtLeast(1)
    val targetH = (h * scale).roundToInt().coerceAtLeast(1)
    return Bitmap.createScaledBitmap(source, targetW, targetH, true)
}
