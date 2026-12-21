package expo.modules.videointent

import android.content.Intent
import android.content.ClipData
import android.content.ContentUris
import android.net.Uri
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Queues

class VideoIntentModule : Module() {

    private var pendingVideo: Map<String, String>? = null

    override fun definition() = ModuleDefinition {

        Name("VideoIntent")

        Events("onVideoReceived")

        AsyncFunction("compartilharVideo") { address: String ->
            compartilharMidia(address, "video")
        }.runOnQueue(Queues.MAIN)

        AsyncFunction("compartilharAudio") { address: String ->
            compartilharMidia(address, "audio")
        }.runOnQueue(Queues.MAIN)

        OnNewIntent { intent ->

            val midia = readMedia(intent)

            if (midia != null) {
                pendingVideo = midia

                sendEvent("onVideoReceived", midia)
            }
        }

        AsyncFunction("getInitialVideo") {

            val midia = pendingVideo
                ?: readMedia(appContext.currentActivity?.intent)

            pendingVideo = null

            if (midia != null) {
                appContext.currentActivity?.intent?.data = null
            }

            midia
        }
    }

    private fun compartilharMidia(
        address: String,
        tipo: String
    ) {

        val activity = appContext.currentActivity
            ?: error("MediaPlayer indisponível.")

        val original = Uri.parse(address)

        val collection = if (tipo == "audio") {
            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        } else {
            MediaStore.Video.Media.EXTERNAL_CONTENT_URI
        }

        val uri = when (original.scheme) {

            "content" -> original

            "file" -> {

                val path = original.path
                    ?: error("Arquivo inválido.")

                activity.contentResolver.query(
                    collection,
                    arrayOf("_id"),
                    "_data = ?",
                    arrayOf(path),
                    null
                )?.use { cursor ->

                    if (cursor.moveToFirst()) {
                        ContentUris.withAppendedId(
                            collection,
                            cursor.getLong(0)
                        )
                    } else {
                        null
                    }

                } ?: error(
                    "Arquivo não encontrado na biblioteca."
                )
            }

            else -> error("Endereço de mídia incompatível.")
        }

        val titulo = if (tipo == "audio") {
            "Compartilhar áudio"
        } else {
            "Compartilhar vídeo"
        }

        val intent = Intent(Intent.ACTION_SEND).apply {

            type = if (tipo == "audio") {
                "audio/*"
            } else {
                "video/*"
            }

            putExtra(Intent.EXTRA_STREAM, uri)

            clipData = ClipData.newRawUri(
                titulo,
                uri
            )

            addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        }

        activity.startActivity(
            Intent.createChooser(intent, titulo)
        )
    }

    private fun readMedia(
        intent: Intent?
    ): Map<String, String>? {

        if (intent?.action != Intent.ACTION_VIEW) {
            return null
        }

        val uri = intent.data ?: return null

        val context = appContext.reactContext
            ?: return null

        val resolver = context.contentResolver

        var nome = uri.lastPathSegment ?: "Arquivo"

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

        val extensao = nome
            .substringAfterLast(".", "")
            .lowercase()

        val mimeResolver = try {
            resolver.getType(uri)
        } catch (_: Exception) {
            null
        }

        val mimeExtensao = MimeTypeMap
            .getSingleton()
            .getMimeTypeFromExtension(extensao)

        val mime = listOfNotNull(
            intent.type,
            mimeResolver,
            mimeExtensao
        ).firstOrNull {
            it.startsWith("audio/") ||
            it.startsWith("video/")
        } ?: ""

        val tipo = when {

            mime.startsWith("audio/") -> "audio"

            mime.startsWith("video/") -> "video"

            extensao in listOf(
                "mp3",
                "wav",
                "aac",
                "m4a",
                "flac",
                "ogg",
                "opus",
                "wma",
                "amr",
                "aiff"
            ) -> "audio"

            extensao in listOf(
                "mp4",
                "mkv",
                "avi",
                "mov",
                "webm",
                "3gp",
                "m4v",
                "wmv",
                "mpeg",
                "mpg",
                "ts"
            ) -> "video"

            else -> return null
        }

        return mapOf(
            "id" to uri.toString(),
            "nome" to nome,
            "uri" to uri.toString(),
            "duracao" to "0",
            "tipo" to tipo
        )
    }
}