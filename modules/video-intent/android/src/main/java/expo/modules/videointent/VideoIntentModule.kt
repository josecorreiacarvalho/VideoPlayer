package expo.modules.videointent

import android.app.Activity
import android.app.RecoverableSecurityException
import android.content.Intent
import android.content.ClipData
import android.content.ContentUris
import android.content.ContentValues
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Queues

class VideoIntentModule : Module() {

    private var pendingVideo: Map<String, String>? = null

    private val REQUEST_RENAME = 7841

    private data class RenameRequest(
        val uri: Uri,
        val nome: String,
        val promise: Promise
    )

    private var pendingRename: RenameRequest? = null

    override fun definition() = ModuleDefinition {

        Name("VideoIntent")

        Events("onVideoReceived")

        AsyncFunction("compartilharVideo") { address: String ->
            compartilharMidia(address, "video")
        }.runOnQueue(Queues.MAIN)

        AsyncFunction("compartilharAudio") { address: String ->
            compartilharMidia(address, "audio")
        }.runOnQueue(Queues.MAIN)

        AsyncFunction("renomearMidia") {
            address: String,
            novoNome: String,
            tipo: String,
            promise: Promise ->

            solicitarRenomeacao(
                address,
                novoNome,
                tipo,
                promise
            )

        }.runOnQueue(Queues.MAIN)

        OnActivityResult { _, payload ->

            if (payload.requestCode == REQUEST_RENAME) {

                val request = pendingRename
                pendingRename = null

                if (request != null) {

                    if (payload.resultCode == Activity.RESULT_OK) {

                        try {

                            val nome = executarRenomeacao(
                                request.uri,
                                request.nome
                            )

                            request.promise.resolve(nome)

                        } catch (e: Exception) {

                            request.promise.reject(
                                "RENAME_ERROR",
                                e.message
                                    ?: "Não foi possível renomear.",
                                e
                            )
                        }

                    } else {

                        request.promise.reject(
                            "RENAME_CANCELLED",
                            "Renomeação cancelada.",
                            null
                        )
                    }
                }
            }
        }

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

    private fun obterUriMidia(
        address: String,
        tipo: String
    ): Uri {

        val activity = appContext.currentActivity
            ?: error("MediaPlayer indisponível.")

        val resolver = activity.contentResolver
        val original = Uri.parse(address)

        val collection = if (tipo == "audio") {
            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        } else {
            MediaStore.Video.Media.EXTERNAL_CONTENT_URI
        }

        return when (original.scheme) {

            "content" -> original

            "file" -> {

                val path = original.path
                    ?: error("Arquivo inválido.")

                val projection = if (
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                ) {
                    arrayOf("_id", "volume_name")
                } else {
                    arrayOf("_id")
                }

                resolver.query(
                    collection,
                    projection,
                    "_data = ?",
                    arrayOf(path),
                    null
                )?.use { cursor ->

                    if (cursor.moveToFirst()) {

                        val id = cursor.getLong(0)

                        val destino = if (
                            Build.VERSION.SDK_INT >=
                            Build.VERSION_CODES.Q
                        ) {

                            val volume = cursor.getString(1)
                                ?: "external_primary"

                            if (tipo == "audio") {
                                MediaStore.Audio.Media
                                    .getContentUri(volume)
                            } else {
                                MediaStore.Video.Media
                                    .getContentUri(volume)
                            }

                        } else {
                            collection
                        }

                        ContentUris.withAppendedId(
                            destino,
                            id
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
    }

    private fun obterNomeAtual(uri: Uri): String {

        val activity = appContext.currentActivity
            ?: error("MediaPlayer indisponível.")

        return activity.contentResolver.query(
            uri,
            arrayOf(OpenableColumns.DISPLAY_NAME),
            null,
            null,
            null
        )?.use { cursor ->

            if (cursor.moveToFirst()) {
                cursor.getString(0)
            } else {
                null
            }

        } ?: error("Nome do arquivo indisponível.")
    }

    private fun verificarNomeDuplicado(
        uri: Uri,
        nome: String
    ) {

        val activity = appContext.currentActivity
            ?: error("MediaPlayer indisponível.")

        val resolver = activity.contentResolver

        val caminho = resolver.query(
            uri,
            arrayOf("_data"),
            null,
            null,
            null
        )?.use { cursor ->

            if (cursor.moveToFirst()) {
                cursor.getString(0)
            } else {
                null
            }

        } ?: error("Pasta do arquivo indisponível.")

        val arquivo = java.io.File(caminho)

        val pasta = arquivo.parentFile
            ?: error("Pasta do arquivo indisponível.")

        val destino = java.io.File(pasta, nome)

        if (
            destino.absolutePath != arquivo.absolutePath &&
            destino.exists()
        ) {
            error("Já existe um arquivo com esse nome nesta pasta.")
        }

        val volume = if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
        ) {
            MediaStore.getVolumeName(uri)
        } else {
            "external"
        }

        val collection = MediaStore.Files.getContentUri(volume)

        val duplicado = resolver.query(
            collection,
            arrayOf("_id"),
            "_data = ? COLLATE NOCASE AND _id != ?",
            arrayOf(
                destino.absolutePath,
                ContentUris.parseId(uri).toString()
            ),
            null
        )?.use { cursor ->

            cursor.moveToFirst()

        } ?: false

        if (duplicado) {
            error("Já existe um arquivo com esse nome nesta pasta.")
        }
    }

    private fun solicitarRenomeacao(
        address: String,
        novoNome: String,
        tipo: String,
        promise: Promise
    ) {

        if (pendingRename != null) {

            promise.reject(
                "RENAME_PENDING",
                "Já existe uma renomeação em andamento.",
                null
            )

            return
        }

        try {

            val activity = appContext.currentActivity
                ?: error("MediaPlayer indisponível.")

            val uri = obterUriMidia(address, tipo)

            require(uri.authority == MediaStore.AUTHORITY) {
                "Este arquivo não pertence à biblioteca de mídia."
            }

            val nomeAtual = obterNomeAtual(uri)

            val extensao = nomeAtual.substringAfterLast(".", "")

            val nomeLimpo = novoNome.trim()

            require(
                nomeLimpo.isNotEmpty() &&
                nomeLimpo != "." &&
                nomeLimpo != ".."
            ) {
                "Informe um nome válido."
            }

            require(nomeLimpo.none {
                it in "/\\:*?\"<>|" || it.isISOControl()
            }) {
                "O nome contém caracteres inválidos."
            }

            val nomeFinal = if (
                extensao.isNotEmpty() &&
                nomeAtual.contains(".")
            ) {

                if (nomeLimpo.endsWith(".$extensao", true)) {

                    nomeLimpo.dropLast(extensao.length) + extensao

                } else {

                    "$nomeLimpo.$extensao"
                }

            } else {

                nomeLimpo
            }

            require(
                nomeFinal.toByteArray(Charsets.UTF_8).size <= 255
            ) {
                "O nome do arquivo é muito longo."
            }

            if (nomeFinal == nomeAtual) {

                promise.resolve(nomeAtual)

                return
            }

            verificarNomeDuplicado(uri, nomeFinal)

            try {

                val nome = executarRenomeacao(
                    uri,
                    nomeFinal
                )

                promise.resolve(nome)

            } catch (e: SecurityException) {

                val autorizacao = when {

                    Build.VERSION.SDK_INT >=
                        Build.VERSION_CODES.R -> {

                        MediaStore.createWriteRequest(
                            activity.contentResolver,
                            listOf(uri)
                        )
                    }

                    Build.VERSION.SDK_INT ==
                        Build.VERSION_CODES.Q &&
                        e is RecoverableSecurityException -> {

                        e.userAction.actionIntent
                    }

                    else -> throw e
                }

                pendingRename = RenameRequest(
                    uri,
                    nomeFinal,
                    promise
                )

                try {

                    activity.startIntentSenderForResult(
                        autorizacao.intentSender,
                        REQUEST_RENAME,
                        null,
                        0,
                        0,
                        0
                    )

                } catch (erro: Exception) {

                    pendingRename = null

                    throw erro
                }
            }

        } catch (e: Exception) {

            promise.reject(
                "RENAME_ERROR",
                e.message ?: "Não foi possível renomear.",
                e
            )
        }
    }

    private fun executarRenomeacao(
        uri: Uri,
        nomeFinal: String
    ): String {

        val activity = appContext.currentActivity
            ?: error("MediaPlayer indisponível.")

        val resolver = activity.contentResolver

        if (obterNomeAtual(uri) == nomeFinal) {
            return nomeFinal
        }

        verificarNomeDuplicado(uri, nomeFinal)

        val valores = ContentValues().apply {

            put(
                MediaStore.MediaColumns.DISPLAY_NAME,
                nomeFinal
            )
        }

        val alterados = resolver.update(
            uri,
            valores,
            null,
            null
        )

        if (alterados <= 0) {
            error("Não foi possível renomear o arquivo.")
        }

        return obterNomeAtual(uri)
    }

    private fun compartilharMidia(
        address: String,
        tipo: String
    ) {

        val activity = appContext.currentActivity
            ?: error("MediaPlayer indisponível.")

        val uri = obterUriMidia(address, tipo)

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