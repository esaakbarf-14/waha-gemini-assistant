const axios = require("axios");


// =====================================================
// GOOGLE SCRIPT URL
// =====================================================

const GOOGLE_SCRIPT_URL =
    process.env.GOOGLE_SCRIPT_URL;


// =====================================================
// VALIDATE URL
// =====================================================

function validateUrl() {

    if (!GOOGLE_SCRIPT_URL) {

        throw new Error(
            "GOOGLE_SCRIPT_URL belum tersedia di .env"
        );

    }

}


// =====================================================
// GET MEMORY
// =====================================================

async function getMemory(userId) {

    validateUrl();

    const response =
        await axios.get(
            GOOGLE_SCRIPT_URL,
            {

                params: {

                    action:
                        "getMemory",

                    user_id:
                        userId

                },

                timeout: 5000

            }
        );


    return response.data;
}


// =====================================================
// SAVE MEMORY
// =====================================================

async function saveMemory(
    userId,
    key,
    value
) {

    validateUrl();

    const response =
        await axios.post(
            GOOGLE_SCRIPT_URL,
            {

                action:
                    "saveMemory",

                user_id:
                    userId,

                key,

                value

            },

            {

                timeout: 5000

            }
        );


    return response.data;
}


// =====================================================
// GET TEXT CONTENT
// =====================================================

async function getTextContent(userId) {

    validateUrl();

    const response =
        await axios.get(
            GOOGLE_SCRIPT_URL,
            {

                params: {

                    action:
                        "getContent",

                    user_id:
                        userId

                },

                timeout: 5000

            }
        );


    return response.data;
}


// =====================================================
// SAVE TEXT CONTENT
// =====================================================

async function saveTextContent(
    userId,
    content,
    startDate,
    endDate
) {

    validateUrl();

    const response =
        await axios.post(
            GOOGLE_SCRIPT_URL,
            {

                action:
                    "saveContent",

                user_id:
                    userId,

                content,

                start_date:
                    startDate,

                end_date:
                    endDate

            },

            {

                timeout: 5000

            }
        );


    return response.data;
}


// =====================================================
// GET USER CONTEXT
// =====================================================

async function getUserContext(userId) {

    validateUrl();


    const [
        memoryData,
        contentData
    ] = await Promise.all([

        getMemory(userId),

        getTextContent(userId)

    ]);


    return {

        memories:
            memoryData?.memories || [],

        contents:
            contentData?.contents || []

    };
}


// =====================================================
// FORMAT USER CONTEXT
// =====================================================

function formatUserContext(context) {

    let text =
        "INFORMASI USER:\n\n";


    // =================================================
    // MEMORY
    // =================================================

    text +=
        "Memory:\n";


    if (
        !context?.memories ||
        context.memories.length === 0
    ) {

        text +=
            "- Tidak ada memory.\n";

    } else {

        for (
            const memory
            of context.memories
        ) {

            text +=
                `- ${memory.key}: ${memory.value}\n`;

        }

    }


    // =================================================
    // CONTENT
    // =================================================

    text +=
        "\nKondisi saat ini:\n";


    if (
        !context?.contents ||
        context.contents.length === 0
    ) {

        text +=
            "- Tidak ada kondisi khusus.\n";

    } else {

        for (
            const content
            of context.contents
        ) {

            text +=
                `- ${content.content}\n`;

        }

    }


    return text.trim();
}


// =====================================================
// GET IDENTITY
// =====================================================

async function getIdentity(lid) {

    validateUrl();


    const response =
        await axios.get(
            GOOGLE_SCRIPT_URL,
            {

                params: {

                    action:
                        "getIdentity",

                    lid

                },

                timeout: 5000

            }
        );


    return response.data;
}


// =====================================================
// SAVE IDENTITY
// =====================================================

async function saveIdentity(
    userId,
    lid
) {

    validateUrl();


    const response =
        await axios.post(
            GOOGLE_SCRIPT_URL,
            {

                action:
                    "saveIdentity",

                user_id:
                    userId,

                lid

            },

            {

                timeout: 5000

            }
        );


    return response.data;
}


// =====================================================
// EXPORT
// =====================================================

module.exports = {

    getMemory,

    saveMemory,

    getTextContent,

    saveTextContent,

    getUserContext,

    formatUserContext,

    getIdentity,

    saveIdentity

};