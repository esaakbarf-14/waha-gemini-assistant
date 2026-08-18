require("dotenv").config();

const {
    getMemory,
    saveMemory,
    getTextContent,
    saveTextContent
} = require("../src/memory/memoryService");


// GANTI DENGAN USER ID YANG ADA DI GOOGLE SHEETS
const USER_ID = "6281905555843";


async function test() {

    // ========================================
    // 1. CEK MEMORY
    // ========================================

    console.log("\n==============================");
    console.log("1. MEMORY LAMA");
    console.log("==============================");

    const memory = await getMemory(USER_ID);

    console.log(JSON.stringify(memory, null, 2));


    // ========================================
    // 2. SIMPAN MEMORY
    // ========================================

    console.log("\n==============================");
    console.log("2. SIMPAN MEMORY");
    console.log("==============================");

    const saveMemoryResult = await saveMemory(
        USER_ID,
        "project",
        "Yuuta"
    );

    console.log(JSON.stringify(saveMemoryResult, null, 2));


    // ========================================
    // 3. CEK MEMORY LAGI
    // ========================================

    console.log("\n==============================");
    console.log("3. MEMORY SETELAH DISIMPAN");
    console.log("==============================");

    const updatedMemory = await getMemory(USER_ID);

    console.log(JSON.stringify(updatedMemory, null, 2));


    // ========================================
    // 4. SIMPAN TEXT CONTENT
    // ========================================

    console.log("\n==============================");
    console.log("4. SIMPAN TEXT CONTENT");
    console.log("==============================");

    const saveContentResult = await saveTextContent(
        USER_ID,
        "Hari ini Esa sedang berada di Bandung.",
        "2026-08-17",
        "2026-08-17"
    );

    console.log(JSON.stringify(saveContentResult, null, 2));


    // ========================================
    // 5. AMBIL TEXT CONTENT
    // ========================================

    console.log("\n==============================");
    console.log("5. TEXT CONTENT AKTIF");
    console.log("==============================");

    const content = await getTextContent(USER_ID);

    console.log(JSON.stringify(content, null, 2));
}


// ========================================
// JALANKAN TEST
// ========================================

test().catch((error) => {

    console.error("\n==============================");
    console.error("ERROR");
    console.error("==============================");

    if (error.response) {
        console.error(
            "Response:",
            error.response.data
        );
    } else {
        console.error(
            error.message
        );
    }

});