// =====================================================
// ENV
// =====================================================

const {
    WAHA_URL = "http://localhost:3000",
    WAHA_API_KEY,
    WAHA_SESSION = "default"
} = process.env;


// =====================================================
// HEADERS
// =====================================================

function getWahaHeaders() {

    const headers = {
        "Content-Type": "application/json"
    };

    if (WAHA_API_KEY?.trim()) {

        headers["X-Api-Key"] =
            WAHA_API_KEY.trim();
    }

    return headers;
}


// =====================================================
// SEND TEXT
// =====================================================

async function sendText(
    chatId,
    text
) {

    if (!chatId) {
        throw new Error(
            "chatId tidak ditemukan."
        );
    }

    if (!text) {
        throw new Error(
            "Text kosong."
        );
    }


    console.log("");
    console.log("📤 WAHA SEND");
    console.log("👤 To:", chatId);
    console.log("💬:", text);


    const response =
        await fetch(
            `${WAHA_URL}/api/sendText`,
            {
                method: "POST",

                headers:
                    getWahaHeaders(),

                body: JSON.stringify({

                    session:
                        WAHA_SESSION,

                    chatId,

                    text

                })
            }
        );


    const raw =
        await response.text();


    let data = {};

    try {

        data =
            raw
                ? JSON.parse(raw)
                : {};

    } catch {

        data = {
            raw
        };
    }


    if (!response.ok) {

        console.error(
            "❌ WAHA ERROR"
        );

        console.error(
            "HTTP:",
            response.status
        );

        console.error(
            data
        );


        throw new Error(
            data?.message ||
            data?.error ||
            `WAHA Error ${response.status}`
        );
    }


    console.log(
        "✅ WAHA berhasil mengirim pesan"
    );


    return data;
}


// =====================================================
// EXPORT
// =====================================================

module.exports = {
    sendText
};