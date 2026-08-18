// =====================================================
// ENV
// =====================================================

require("dotenv").config({
    path: require("path").join(__dirname, "../.env")
});


// =====================================================
// MODULE
// =====================================================

const express = require("express");

const {
    processChat
} = require("./services/chatService");

const {
    sendText
} = require("./whatsapp/waha");


// =====================================================
// APP
// =====================================================

const app = express();

app.use(express.json());


// =====================================================
// ENV
// =====================================================

const {
    PORT = 3001,
    WAHA_SESSION = "default"
} = process.env;


// =====================================================
// BOT START TIME
// =====================================================
//
// Waktu ketika app.js mulai dijalankan.
//
// Semua pesan yang timestamp-nya lebih lama dari
// waktu ini dianggap sebagai HISTORY / pesan lama.
//
// Pesan tersebut tidak akan diproses.
//

const BOT_STARTED_AT = Date.now();


// =====================================================
// MESSAGE DEDUPLICATION
// =====================================================
//
// Menyimpan message ID yang sudah pernah diproses.
//
// Berguna jika WAHA mengirim event yang sama lebih
// dari satu kali.
//

const processedMessages = new Map();


// =====================================================
// CLEANUP PROCESSED MESSAGE
// =====================================================
//
// Bersihkan cache setiap 1 menit.
//
// Message ID disimpan maksimal 10 menit.
//

setInterval(() => {

    const now = Date.now();

    for (
        const [
            messageId,
            timestamp
        ] of processedMessages.entries()
    ) {

        if (
            now - timestamp >
            10 * 60 * 1000
        ) {

            processedMessages.delete(
                messageId
            );

        }

    }

}, 60 * 1000);


// =====================================================
// RESOLVE MESSAGE ID
// =====================================================

function resolveMessageId(payload) {

    const candidates = [

        payload?.id,

        payload?.messageId,

        payload?._id,

        payload?.key?.id,

        payload?.message?.id,

        payload?.message?.key?.id

    ];


    for (
        const candidate of candidates
    ) {

        if (
            typeof candidate === "string" &&
            candidate.trim()
        ) {

            return candidate.trim();

        }

    }


    return "";

}


// =====================================================
// CHECK DUPLICATE MESSAGE
// =====================================================

function isDuplicateMessage(messageId) {

    if (!messageId) {

        return false;

    }


    if (
        processedMessages.has(
            messageId
        )
    ) {

        return true;

    }


    processedMessages.set(
        messageId,
        Date.now()
    );


    return false;

}


// =====================================================
// RESOLVE MESSAGE TIMESTAMP
// =====================================================
//
// WAHA / WhatsApp dapat menggunakan:
//
// UNIX timestamp seconds
// atau
// UNIX timestamp milliseconds
//

function resolveMessageTimestamp(payload) {

    const candidates = [

        payload?.timestamp,

        payload?.t,

        payload?.messageTimestamp,

        payload?.message?.timestamp

    ];


    for (
        const candidate of candidates
    ) {

        if (
            typeof candidate !== "number" ||
            candidate <= 0
        ) {

            continue;

        }


        // UNIX seconds
        if (
            candidate < 10000000000
        ) {

            return candidate * 1000;

        }


        // UNIX milliseconds
        return candidate;

    }


    return 0;

}


// =====================================================
// CHECK OLD MESSAGE
// =====================================================
//
// Jika pesan dibuat sebelum app.js hidup,
// pesan dianggap HISTORY.
//
// Contoh:
//
// 19:00 pesan dikirim
// 20:00 app.js dijalankan
//
// Pesan 19:00 tidak akan diproses.
//

function isOldMessage(payload) {

    const timestamp =
        resolveMessageTimestamp(
            payload
        );


    // Kalau timestamp tidak tersedia,
    // jangan menebak bahwa pesan lama.

    if (!timestamp) {

        return false;

    }


    return timestamp < BOT_STARTED_AT;

}


// =====================================================
// RESOLVE USER ID
// =====================================================
//
// WAHA dapat memberikan:
//
// 628xxx@c.us
// 437xxx@lid
//
// Prioritas:
//
// @c.us
// ↓
// @lid
// ↓
// fallback
//
// Tidak melakukan tebakan LID → nomor HP.
//

function resolveUserId(payload) {

    const candidates = [

        // sender
        payload?.from,

        // chat
        payload?.chatId,

        // participant
        payload?.participant,

        // sender object
        payload?.sender,

        // sender id
        payload?.sender?.id,

        // from object
        payload?.from?.id,

        // chat object
        payload?.chat?.id,

        // serialized chat
        payload?.chat?.id?._serialized

    ];


    // =================================================
    // PRIORITAS @c.us
    // =================================================

    for (
        const candidate of candidates
    ) {

        if (
            typeof candidate !== "string"
        ) {

            continue;

        }


        if (
            candidate.endsWith("@c.us")
        ) {

            return candidate
                .replace("@c.us", "")
                .trim();

        }

    }


    // =================================================
    // @lid
    // =================================================

    for (
        const candidate of candidates
    ) {

        if (
            typeof candidate !== "string"
        ) {

            continue;

        }


        if (
            candidate.endsWith("@lid")
        ) {

            return candidate
                .replace("@lid", "")
                .trim();

        }

    }


    // =================================================
    // FALLBACK
    // =================================================

    for (
        const candidate of candidates
    ) {

        if (
            typeof candidate === "string" &&
            candidate.trim()
        ) {

            return candidate
                .replace("@c.us", "")
                .replace("@lid", "")
                .trim();

        }

    }


    return "";

}


// =====================================================
// RESOLVE CHAT ID
// =====================================================

function resolveChatId(payload) {

    const candidates = [

        payload?.from,

        payload?.chatId,

        payload?.chat?.id,

        payload?.chat?.id?._serialized

    ];


    for (
        const candidate of candidates
    ) {

        if (
            typeof candidate === "string" &&
            candidate.trim()
        ) {

            return candidate.trim();

        }

    }


    return "";

}


// =====================================================
// RESOLVE MESSAGE
// =====================================================

function resolveMessage(payload) {

    // -------------------------------------------------
    // body
    // -------------------------------------------------

    if (
        typeof payload?.body === "string"
    ) {

        return payload.body.trim();

    }


    // -------------------------------------------------
    // text.body
    // -------------------------------------------------

    if (
        typeof payload?.text?.body === "string"
    ) {

        return payload.text.body.trim();

    }


    // -------------------------------------------------
    // message.body
    // -------------------------------------------------

    if (
        typeof payload?.message?.body === "string"
    ) {

        return payload.message.body.trim();

    }


    return "";

}


// =====================================================
// CHECK GROUP
// =====================================================

function isGroupChat(chatId) {

    if (
        typeof chatId !== "string"
    ) {

        return false;

    }


    return chatId.endsWith("@g.us");

}


// =====================================================
// CHECK BROADCAST / STATUS
// =====================================================

function isBroadcast(chatId) {

    if (
        typeof chatId !== "string"
    ) {

        return false;

    }


    return (

        chatId === "status@broadcast" ||

        chatId.endsWith("@broadcast")

    );

}


// =====================================================
// CHECK FROM ME
// =====================================================
//
// WAHA bisa memiliki beberapa struktur payload.
//

function isFromMe(payload) {

    return (

        payload?.fromMe === true ||

        payload?.from_me === true ||

        payload?.isFromMe === true ||

        payload?.message?.fromMe === true ||

        payload?.message?.from_me === true ||

        payload?.message?.key?.fromMe === true

    );

}


// =====================================================
// WEBHOOK WAHA
// =====================================================

app.post(
    "/webhook",
    async (req, res) => {

        // =================================================
        // LANGSUNG BALAS 200
        // =================================================

        res.sendStatus(200);


        try {

            const event =
                req.body;


            // =================================================
            // DEBUG EVENT
            // =================================================

            if (
                process.env.DEBUG === "true"
            ) {

                console.log(
                    "📡 WAHA EVENT:",
                    JSON.stringify(
                        event,
                        null,
                        2
                    )
                );

            }


            // =================================================
            // VALIDASI EVENT
            // =================================================

            if (
                !event ||
                event.event !== "message"
            ) {

                return;

            }


            const payload =
                event.payload;


            if (!payload) {

                return;

            }


            // =================================================
            // CHAT ID
            // =================================================

            const chatId =
                resolveChatId(
                    payload
                );


            if (!chatId) {

                console.log(
                    "⚠️ Chat ID tidak ditemukan."
                );

                return;

            }


            // =================================================
            // FILTER STATUS / BROADCAST
            // =================================================

            if (
                isBroadcast(chatId)
            ) {

                console.log(
                    "⏭️ Status/Broadcast diabaikan:",
                    chatId
                );

                return;

            }


            // =================================================
            // FILTER GROUP
            // =================================================

            if (
                isGroupChat(chatId)
            ) {

                console.log(
                    "⏭️ Pesan grup diabaikan:",
                    chatId
                );

                return;

            }


            // =================================================
            // FILTER PESAN SENDIRI
            // =================================================

            if (
                isFromMe(payload)
            ) {

                console.log(
                    "⏭️ Pesan sendiri diabaikan."
                );

                return;

            }


            // =================================================
            // MESSAGE ID
            // =================================================

            const messageId =
                resolveMessageId(
                    payload
                );


            // =================================================
            // FILTER DUPLICATE
            // =================================================

            if (
                messageId &&
                isDuplicateMessage(
                    messageId
                )
            ) {

                console.log(
                    "⏭️ Duplicate message diabaikan:",
                    messageId
                );

                return;

            }


            // =================================================
            // FILTER PESAN LAMA
            // =================================================

            if (
                isOldMessage(payload)
            ) {

                console.log(
                    "⏭️ Pesan lama diabaikan."
                );

                console.log(
                    "🕒 Message ID:",
                    messageId || "-"
                );

                console.log(
                    "🕒 Bot Start:",
                    new Date(
                        BOT_STARTED_AT
                    ).toISOString()
                );

                const timestamp =
                    resolveMessageTimestamp(
                        payload
                    );

                console.log(
                    "🕒 Message Time:",
                    timestamp
                        ? new Date(
                            timestamp
                        ).toISOString()
                        : "-"
                );

                return;

            }


            // =================================================
            // USER ID
            // =================================================

            const userId =
                resolveUserId(
                    payload
                );


            if (!userId) {

                console.log(
                    "⚠️ User ID tidak ditemukan."
                );

                return;

            }


            // =================================================
            // MESSAGE
            // =================================================

            const message =
                resolveMessage(
                    payload
                );


            if (!message) {

                console.log(
                    "⏭️ Pesan tidak memiliki text."
                );

                return;

            }


            // =================================================
            // LOG PESAN
            // =================================================

            console.log("");

            console.log(
                "========================================"
            );

            console.log(
                "📩 PESAN MASUK"
            );

            console.log(
                "👤 Chat ID :",
                chatId
            );

            console.log(
                "🆔 User ID :",
                userId
            );

            console.log(
                "🆔 Message ID :",
                messageId || "-"
            );

            console.log(
                "💬 Message :",
                message
            );


            // =================================================
            // PROCESS USER ID
            // =================================================
            //
            // @c.us tetap @c.us
            // @lid tetap @lid
            //
            // Tidak menebak LID.

            let processUserId;


            if (
                chatId.endsWith("@c.us")
            ) {

                processUserId =
                    userId + "@c.us";

            } else if (
                chatId.endsWith("@lid")
            ) {

                processUserId =
                    userId + "@lid";

            } else {

                processUserId =
                    userId;

            }


            // =================================================
            // PROCESS CHAT
            // =================================================

            const result =
                await processChat(
                    processUserId,
                    message
                );


            // =================================================
            // VALIDASI ANSWER
            // =================================================

            if (
                !result ||
                !result.answer
            ) {

                console.log(
                    "⚠️ Chat service tidak menghasilkan jawaban."
                );

                return;

            }


            // =================================================
            // DOUBLE CHECK SEBELUM SEND
            // =================================================

            if (
                isGroupChat(chatId) ||
                isBroadcast(chatId)
            ) {

                console.log(
                    "🛑 SEND BLOCKED:",
                    chatId
                );

                return;

            }


            // =================================================
            // SEND ANSWER
            // =================================================

            await sendText(
                chatId,
                result.answer
            );


            // =================================================
            // DONE
            // =================================================

            console.log(
                "📤 WAHA SEND"
            );

            console.log(
                "👤 To:",
                chatId
            );

            console.log(
                "💬:",
                result.answer
            );

            console.log(
                "✅ Dibalas",
                chatId
            );

            console.log(
                "========================================"
            );

            console.log("");


        } catch (error) {

            console.error("");

            console.error(
                "❌ WEBHOOK ERROR"
            );

            console.error(
                error.message
            );


            if (
                process.env.DEBUG === "true"
            ) {

                console.error(
                    error.stack
                );

            }

        }

    }
);


// =====================================================
// HOME
// =====================================================

app.get(
    "/",
    (req, res) => {

        res.json({

            success: true,

            message:
                "Yuuta WhatsApp Assistant aktif",

            session:
                WAHA_SESSION,

            port:
                String(PORT)

        });

    }
);


// =====================================================
// HEALTH
// =====================================================

app.get(
    "/health",
    (req, res) => {

        res.json({

            success: true,

            server: "online",

            session:
                WAHA_SESSION

        });

    }
);


// =====================================================
// 404
// =====================================================

app.use(
    (req, res) => {

        res.status(404).json({

            success: false,

            message:
                "Endpoint tidak ditemukan."

        });

    }
);


// =====================================================
// ERROR HANDLER
// =====================================================

app.use(
    (
        error,
        req,
        res,
        next
    ) => {

        console.error(
            "❌ EXPRESS ERROR:",
            error.message
        );


        if (
            res.headersSent
        ) {

            return next(error);

        }


        res.status(500).json({

            success: false,

            message:
                "Internal server error."

        });

    }
);


// =====================================================
// START SERVER
// =====================================================

app.listen(
    PORT,
    () => {

        console.log("");

        console.log(
            "========================================"
        );

        console.log(
            "🤖 YUUTA WHATSAPP ASSISTANT"
        );

        console.log(
            "========================================"
        );

        console.log(
            `🚀 Server  : http://localhost:${PORT}`
        );

        console.log(
            `📱 Session : ${WAHA_SESSION}`
        );

        console.log(
            "🧠 Memory  : Google Sheets"
        );

        console.log(
            "🤖 AI      : Gemini"
        );

        console.log(
            "⚡ Mode    : ULTRA FAST"
        );

        console.log(
            "🚫 Group   : IGNORED"
        );

        console.log(
            "🚫 Status  : IGNORED"
        );

        console.log(
            "🚫 History : IGNORED"
        );

        console.log(
            "🚫 Duplicate: IGNORED"
        );

        console.log(
            `🕒 Started : ${new Date(BOT_STARTED_AT).toLocaleString("id-ID")}`
        );

        console.log(
            "========================================"
        );

        console.log("");

        console.log(
            "📡 Menunggu webhook WAHA..."
        );

        console.log("");

    }
);