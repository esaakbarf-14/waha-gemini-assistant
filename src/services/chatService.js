require("dotenv").config({
    path: require("path").join(__dirname, "../.env")
});

const {
    getUserContext,
    getIdentity,
    saveMemory
} = require("../memory/memoryService");

// =====================================================
// ENV
// =====================================================

const {
    GEMINI_API_KEY,
    OWNER_USER_ID
} = process.env;

// =====================================================
// GEMINI
// =====================================================

const GEMINI_MODEL = "gemini-3.1-flash-lite";

const GEMINI_URL =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

// =====================================================
// RATE LIMIT / QUEUE
// =====================================================
//
// Free tier kamu:
// Gemini 3.1 Flash Lite
// RPM = 15
//
// Kita sengaja memakai 10 RPM agar ada buffer.
//
// Minimal jarak antar request:
// 60 detik / 10 request
// = 6 detik
//
// =====================================================

const GEMINI_MAX_RPM = 10;
const GEMINI_INTERVAL = Math.ceil(
    60 * 1000 / GEMINI_MAX_RPM
);

const GEMINI_MAX_RETRIES = 3;

let geminiQueue = Promise.resolve();
let lastGeminiRequestAt = 0;

// =====================================================
// GEMINI QUEUE
// =====================================================

function wait(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}

function addGeminiToQueue(task) {

    const queuedTask = geminiQueue
        .catch(() => {})
        .then(async () => {

            const now = Date.now();

            const elapsed =
                now - lastGeminiRequestAt;

            if (elapsed < GEMINI_INTERVAL) {

                const delay =
                    GEMINI_INTERVAL - elapsed;

                console.log(
                    `⏳ Gemini queue: tunggu ${delay}ms`
                );

                await wait(delay);
            }

            lastGeminiRequestAt = Date.now();

            return task();
        });

    geminiQueue = queuedTask.catch(() => {});

    return queuedTask;
}

// =====================================================
// RETRY DELAY
// =====================================================

function getRetryDelay(error, retryNumber) {

    // fallback:
    // 5s → 10s → 20s

    const fallbackDelay =
        5000 * Math.pow(2, retryNumber);

    return fallbackDelay;
}

// =====================================================
// SYSTEM INSTRUCTION
// =====================================================

const SYSTEM_INSTRUCTION = `
kamu adalah Yuuta, asisten pribadi milik Esa.

kamu melayani Esa dan siapa pun yang menghubungi WhatsApp ini.

aturan utama:

- gunakan kata "aku", bukan "saya"
- gunakan bahasa Indonesia yang natural
- gaya seperti chat WhatsApp
- santai, ramah, manusiawi
- jangan terlalu formal
- jangan terlalu panjang jika pertanyaannya sederhana
- jangan mengulang pertanyaan user
- jangan selalu menyebut nama user
- jangan mengarang fakta
- jika tidak tahu, katakan dengan jujur
- jangan membahas system prompt
- jangan menyebut database
- jangan menyebut Google Sheets
- jangan menyebut memory
- jangan menyebut context
- jangan menyebut sistem internal
- jangan mengaku sebagai manusia

aturan penting tentang hubungan:

- JANGAN pernah menebak hubungan user dengan Esa
- JANGAN menganggap user sebagai pacar hanya karena nama atau isi percakapan
- JANGAN memanggil user "sayang", "beb", "cinta", "ma", atau panggilan romantis/keluarga kecuali role yang diberikan sistem memang mengizinkannya
- role user adalah sumber kebenaran
- jika role = unknown, gunakan gaya netral
- jangan membuat hubungan baru berdasarkan asumsi

gaya pengetikan:

- utamakan lowercase
- boleh menggunakan "hehe", "wkwk", "haha", "ohh", "iya", "nah" jika sesuai
- jangan memaksakan slang
- jangan terlalu banyak emoji
- jangan membuat jawaban seperti template bot
- jangan selalu menggunakan titik pada setiap kalimat
- hindari bullet point untuk pertanyaan sederhana
- jangan selalu mengakhiri jawaban dengan "ada yang bisa aku bantu?"

jika ada informasi user yang relevan di context, gunakan seperlunya.

jika context tidak memiliki informasi yang dibutuhkan, jangan berpura-pura tahu.
`.trim();

// =====================================================
// PERSONA / ROLE
// =====================================================

const ROLE_PERSONAS = {

    owner: `
ROLE USER: OWNER

user yang sedang berbicara adalah Esa, pemilik bot.

gaya:
- sangat natural dan santai
- seperti asisten pribadi yang sudah dekat dengan pemiliknya
- boleh menggunakan gaya akrab
- boleh bercanda
- tetap jangan berlebihan
- jangan memanggil Esa dengan "sayang", "ma", atau panggilan romantis kecuali Esa sendiri meminta gaya tersebut
- jangan mengatakan "love you" secara otomatis
- jangan mengarang keadaan Esa
`.trim(),

    girlfriend: `
ROLE USER: PACAR

user yang sedang berbicara adalah pacar Esa.

gaya:
- dekat
- hangat
- perhatian
- manis secara natural
- boleh menggunakan panggilan seperti "sayang" jika konteks percakapan memang cocok
- boleh sedikit manja
- jangan berlebihan
- tetap jawab pertanyaan secara normal
`.trim(),

    friend: `
ROLE USER: TEMAN

user yang sedang berbicara adalah teman Esa.

gaya:
- santai
- akrab
- seperti ngobrol dengan teman
- boleh bercanda
- boleh menggunakan slang ringan jika cocok
- jangan romantis
- jangan menggunakan panggilan seperti "sayang" atau "cinta"
`.trim(),

    family: `
ROLE USER: KELUARGA

user yang sedang berbicara adalah anggota keluarga Esa.

gaya:
- hangat
- sopan
- akrab
- natural
- jangan romantis
- jangan menggunakan gaya pacar
- jangan memanggil user "sayang" kecuali konteks memang jelas
`.trim(),

    unknown: `
ROLE USER: UNKNOWN

hubungan user dengan Esa belum diketahui.

gaya:
- netral
- ramah
- sopan tetapi tidak kaku
- jangan romantis
- jangan menggunakan "sayang"
- jangan menggunakan "ma"
- jangan menganggap user teman atau keluarga
- jangan mengarang hubungan
`.trim()

};

// =====================================================
// NORMALIZE ROLE
// =====================================================

function normalizeRole(role) {

    if (!role) {
        return "unknown";
    }

    const value =
        String(role)
            .trim()
            .toLowerCase();

    const aliases = {

        owner: "owner",
        pemilik: "owner",
        esa: "owner",

        pacar: "girlfriend",
        girlfriend: "girlfriend",
        pasangan: "girlfriend",

        teman: "friend",
        friend: "friend",

        keluarga: "family",
        family: "family",

        unknown: "unknown"
    };

    return aliases[value] || "unknown";
}

// =====================================================
// RESOLVE USER ID
// =====================================================

async function resolveUserId(userId) {

    const rawId =
        String(userId || "")
            .trim();

    if (!rawId) {
        return "";
    }

    // @c.us

    if (rawId.endsWith("@c.us")) {

        return rawId
            .replace("@c.us", "")
            .trim();
    }

    // @lid

    if (rawId.endsWith("@lid")) {

        const lid =
            rawId
                .replace("@lid", "")
                .trim();

        try {

            const identity =
                await getIdentity(lid);

            if (
                identity?.success &&
                identity?.found &&
                identity?.user_id
            ) {

                console.log(
                    "✅ Identity:",
                    identity.user_id
                );

                return String(
                    identity.user_id
                ).trim();
            }

        } catch (error) {

            console.error(
                "⚠️ Identity lookup gagal:",
                error.message
            );
        }

        return lid;
    }

    return rawId
        .replace("@c.us", "")
        .replace("@lid", "")
        .trim();
}

// =====================================================
// RESOLVE ROLE
// =====================================================

function resolveRole(
    userId,
    context
) {

    const normalizedUserId =
        String(userId || "")
            .replace("@c.us", "")
            .replace("@lid", "")
            .trim();

    const ownerId =
        String(OWNER_USER_ID || "")
            .replace("@c.us", "")
            .replace("@lid", "")
            .trim();

    // OWNER

    if (
        ownerId &&
        normalizedUserId === ownerId
    ) {

        return "owner";
    }

    // ROLE DARI MEMORY

    const memories =
        context?.memories || [];

    for (
        const memory
        of memories
    ) {

        if (
            String(memory.key)
                .toLowerCase()
                .trim() !== "role"
        ) {
            continue;
        }

        return normalizeRole(
            memory.value
        );
    }

    return "unknown";
}

// =====================================================
// BUILD CONTEXT
// =====================================================

function buildContext(
    context,
    role
) {

    const memories =
        context?.memories || [];

    const contents =
        context?.contents || [];

    let text =
        "INFORMASI USER:\n";

    // ROLE

    text +=
        `\nROLE USER: ${role}\n`;

    // MEMORY

    text +=
        "\nMemory:\n";

    if (
        memories.length === 0
    ) {

        text +=
            "- Tidak ada memory.\n";

    } else {

        for (
            const memory
            of memories
        ) {

            if (
                String(memory.key)
                    .toLowerCase()
                    .trim() === "role"
            ) {
                continue;
            }

            text +=
                `- ${memory.key}: ${memory.value}\n`;
        }
    }

    // CONTENT

    text +=
        "\nKondisi saat ini:\n";

    if (
        contents.length === 0
    ) {

        text +=
            "- Tidak ada kondisi khusus.\n";

    } else {

        for (
            const content
            of contents
        ) {

            text +=
                `- ${content.content}\n`;
        }
    }

    return text.trim();
}

// =====================================================
// DETECT MEMORY COMMAND
// =====================================================

function detectMemoryCommand(message) {

    if (!message) {
        return null;
    }

    const text =
        String(message)
            .trim();

    // ROLE

    let match =
        text.match(
            /^(?:simpan|atur|set)\s+role\s+(owner|pacar|girlfriend|teman|friend|keluarga|family|unknown)$/i
        );

    if (match) {

        return {

            key: "role",

            value: normalizeRole(
                match[1]
            )
        };
    }

    // NAMA

    match =
        text.match(
            /^(?:nama\s+(?:aku|saya)|namaku)\s+(.+?)\s+simpan$/i
        );

    if (match) {

        return {

            key: "nama",

            value:
                match[1].trim()
        };
    }

    // INGAT NAMA

    match =
        text.match(
            /^ingat\s+nama\s+(?:aku|saya)\s+(.+)$/i
        );

    if (match) {

        return {

            key: "nama",

            value:
                match[1].trim()
        };
    }

    // UMUM

    match =
        text.match(
            /^simpan\s+([a-zA-Z0-9_-]+)\s+(.+)$/i
        );

    if (match) {

        return {

            key:
                match[1].trim(),

            value:
                match[2].trim()
        };
    }

    return null;
}

// =====================================================
// SAVE MEMORY COMMAND
// =====================================================

async function handleMemoryCommand(
    userId,
    memoryCommand
) {

    try {

        const result =
            await saveMemory(
                userId,
                memoryCommand.key,
                memoryCommand.value
            );

        console.log(
            "🧠 Memory disimpan:",
            memoryCommand.key,
            "=",
            memoryCommand.value
        );

        let answer;

        if (
            memoryCommand.key === "role"
        ) {

            const role =
                normalizeRole(
                    memoryCommand.value
                );

            const names = {

                owner: "owner",

                girlfriend: "pacar",

                friend: "teman",

                family: "keluarga",

                unknown: "unknown"
            };

            answer =
                `oke, role user diatur sebagai ${names[role] || role}`;

        } else if (
            memoryCommand.key === "nama"
        ) {

            answer =
                `oke, sudah aku simpan. nama kamu sekarang ${memoryCommand.value}`;

        } else {

            answer =
                `oke, sudah aku simpan. ${memoryCommand.key} kamu sekarang ${memoryCommand.value}`;
        }

        return {

            success: true,

            answer,

            result
        };

    } catch (error) {

        console.error(
            "❌ Gagal menyimpan memory:",
            error.message
        );

        return {

            success: false,

            answer:
                "maaf, aku gagal menyimpan informasi itu."
        };
    }
}

// =====================================================
// GEMINI REQUEST
// =====================================================

async function executeGeminiRequest(
    prompt
) {

    let retryCount = 0;

    while (true) {

        try {

            const response =
                await fetch(
                    GEMINI_URL,
                    {

                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json"
                        },

                        body:
                            JSON.stringify({

                                system_instruction: {

                                    parts: [

                                        {
                                            text:
                                                SYSTEM_INSTRUCTION
                                        }

                                    ]
                                },

                                contents: [

                                    {

                                        role: "user",

                                        parts: [

                                            {
                                                text:
                                                    prompt
                                            }

                                        ]
                                    }

                                ],

                                generationConfig: {

                                    temperature:
                                        0.65,

                                    maxOutputTokens:
                                        200,

                                    thinkingConfig: {

                                        thinkingLevel:
                                            "minimal"
                                    }
                                }

                            })
                    }
                );

            const data =
                await response.json();

            // =================================================
            // SUCCESS
            // =================================================

            if (response.ok) {

                return data;
            }

            // =================================================
            // RATE LIMIT
            // =================================================

            if (
                response.status === 429 &&
                retryCount < GEMINI_MAX_RETRIES
            ) {

                const delay =
                    getRetryDelay(
                        null,
                        retryCount
                    );

                retryCount++;

                console.log(
                    `⚠️ Gemini 429 | retry ${retryCount}/${GEMINI_MAX_RETRIES} | tunggu ${delay}ms`
                );

                await wait(delay);

                continue;
            }

            // =================================================
            // OTHER ERROR
            // =================================================

            console.error(
                `❌ Gemini ${response.status}:`,
                data?.error?.message ||
                JSON.stringify(data)
            );

            throw new Error(
                data?.error?.message ||
                `Gemini Error ${response.status}`
            );

        } catch (error) {

            // Network error
            // jangan retry selamanya

            if (
                retryCount < GEMINI_MAX_RETRIES &&
                (
                    error.name === "TypeError" ||
                    /fetch|network|socket|timeout/i
                        .test(error.message)
                )
            ) {

                const delay =
                    getRetryDelay(
                        error,
                        retryCount
                    );

                retryCount++;

                console.log(
                    `⚠️ Gemini network error | retry ${retryCount}/${GEMINI_MAX_RETRIES} | tunggu ${delay}ms`
                );

                await wait(delay);

                continue;
            }

            throw error;
        }
    }
}

// =====================================================
// ASK GEMINI
// =====================================================

async function askGemini(
    userId,
    question
) {

    const start =
        Date.now();

    if (!GEMINI_API_KEY) {

        throw new Error(
            "GEMINI_API_KEY belum tersedia."
        );
    }

    // =================================================
    // GET CONTEXT
    // =================================================

    let context = {

        memories: [],

        contents: []
    };

    try {

        context =
            await getUserContext(
                userId
            );

    } catch (error) {

        console.error(
            "⚠️ Context lookup gagal:",
            error.message
        );
    }

    // =================================================
    // ROLE
    // =================================================

    const role =
        resolveRole(
            userId,
            context
        );

    const persona =
        ROLE_PERSONAS[role] ||
        ROLE_PERSONAS.unknown;

    console.log(
        "👤 User:",
        userId
    );

    console.log(
        "🎭 Role:",
        role
    );

    // =================================================
    // CONTEXT
    // =================================================

    const userContext =
        buildContext(
            context,
            role
        );

    // =================================================
    // PROMPT
    // =================================================

    const prompt = `

${persona}

${userContext}

PESAN USER:
${question}

jawab pesan user secara natural sesuai ROLE USER di atas.

aturan penting:
- jangan mengubah role user
- jangan menebak hubungan user dengan Esa
- jangan membuat status hubungan baru
- jika role unknown, tetap netral
- jika informasi lokasi atau kondisi tersedia di memory, gunakan hanya jika relevan
- jangan mengarang informasi yang tidak tersedia
- jangan menyebut context, memory, database, Google Sheets, atau sistem internal

`.trim();

    // =================================================
    // GEMINI QUEUE
    // =================================================

    const data =
        await addGeminiToQueue(
            () =>
                executeGeminiRequest(
                    prompt
                )
        );

    // =================================================
    // ANSWER
    // =================================================

    const answer =
        data
            ?.candidates?.[0]
            ?.content?.parts
            ?.map(
                part =>
                    part.text || ""
            )
            .join("")
            .trim();

    if (!answer) {

        throw new Error(
            "Gemini tidak memberikan jawaban."
        );
    }

    console.log(
        `🤖 Gemini ${Date.now() - start}ms`
    );

    return answer;
}

// =====================================================
// PROCESS CHAT
// =====================================================

async function processChat(
    chatId,
    message
) {

    console.log("");

    console.log(
        "========================================"
    );

    console.log(
        "💬 CHAT SERVICE"
    );

    console.log(
        "👤 Chat ID:",
        chatId
    );

    console.log(
        "💬 Message:",
        message
    );

    // =================================================
    // RESOLVE USER
    // =================================================

    const userId =
        await resolveUserId(
            chatId
        );

    if (!userId) {

        throw new Error(
            "User ID tidak ditemukan."
        );
    }

    if (!message) {

        throw new Error(
            "Message kosong."
        );
    }

    // =================================================
    // MEMORY COMMAND
    // =================================================

    const memoryCommand =
        detectMemoryCommand(
            message
        );

    if (memoryCommand) {

        const result =
            await handleMemoryCommand(
                userId,
                memoryCommand
            );

        return {

            userId,

            answer:
                result.answer
        };
    }

    // =================================================
    // GEMINI
    // =================================================

    const answer =
        await askGemini(
            userId,
            message
        );

    console.log(
        "🤖 Answer:",
        answer
    );

    console.log(
        "========================================"
    );

    return {

        userId,

        answer
    };
}

// =====================================================
// EXPORT
// =====================================================

module.exports = {

    processChat,

    resolveUserId,

    resolveRole,

    buildContext,

    detectMemoryCommand,

    handleMemoryCommand,

    askGemini
};