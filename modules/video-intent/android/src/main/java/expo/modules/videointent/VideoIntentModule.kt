package expo.modules.videointent

import android.content.Intent
import android.provider.OpenableColumns
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VideoIntentModule : Module() {

    private var pendingVideo: Map<String, String>? = null

    override fun definition() = ModuleDefinition {

        Name("VideoIntent")

        AsyncFunction("compartilharVideo") { address: String ->

    val activity = appContext.currentActivity
        ?: error("VideoPlayer indisponível.")

val original = android.net.Uri.parse(address)

val uri = when (original.scheme) {
    "content" -> original

    "file" -> {
        val path = original.path
            ?: error("Arquivo inválido.")

        val collection =
            android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI

        activity.contentResolver.query(
            collection,
            arrayOf(android.provider.MediaStore.Video.Media._ID),
            "${android.provider.MediaStore.Video.Media.DATA} = ?",
            arrayOf(path),
            null
        )?.use { cursor ->
            if (cursor.moveToFirst()) {
                android.content.ContentUris.withAppendedId(
                    collection,
                    cursor.getLong(0)
                )
            } else {
                null
            }
        } ?: error("Vídeo não encontrado na biblioteca.")
    }

    else -> error("Endereço de vídeo incompatível.")
}

    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "video/*"

        putExtra(Intent.EXTRA_STREAM, uri)

        clipData = android.content.ClipData.newRawUri(
            "Vídeo", uri
        )

        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }

    activity.startActivity(
        Intent.createChooser(intent, "Compartilhar vídeo")
    )

}.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)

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