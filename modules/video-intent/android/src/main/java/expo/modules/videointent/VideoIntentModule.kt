package expo.modules.videointent

import android.content.Intent
import android.provider.OpenableColumns
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VideoIntentModule : Module() {

    private var pendingVideo: Map<String, String>? = null

    override fun definition() = ModuleDefinition {

        Name("VideoIntent")

        Events("onVideoReceived")

        OnNewIntent { intent ->
            val video = readVideo(intent)

            if (video != null) {
                pendingVideo = video
                sendEvent("onVideoReceived", video)
            }
        }

        AsyncFunction("getInitialVideo") {
            val video = pendingVideo
                ?: readVideo(appContext.currentActivity?.intent)

            pendingVideo = null

            if (video != null) {
                appContext.currentActivity?.intent?.data = null
            }

            video
        }
    }

    private fun readVideo(
        intent: Intent?
    ): Map<String, String>? {

        if (intent?.action != Intent.ACTION_VIEW) {
            return null
        }

        val uri = intent.data ?: return null

        val context = appContext.reactContext
            ?: return null

        val resolver = context.contentResolver

        var nome = uri.lastPathSegment ?: "Vídeo"

        try {
            resolver.query(
                uri,
                arrayOf(OpenableColumns.DISPLAY_NAME),
                null,
                null,
                null
            )?.use { cursor ->

                if (cursor.moveToFirst()) {
                    val index = cursor.getColumnIndex(
                        OpenableColumns.DISPLAY_NAME
                    )

                    if (index >= 0) {
                        nome = cursor.getString(index) ?: nome
                    }
                }
            }
        } catch (_: Exception) {
        }

        return mapOf(
            "id" to uri.toString(),
            "nome" to nome,
            "uri" to uri.toString(),
            "duracao" to "0"
        )
    }
}