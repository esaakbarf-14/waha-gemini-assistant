require("dotenv").config();

const {
    getIdentity,
    saveIdentity
} = require("../src/memory/memoryService");


const USER_ID = "6281905555843";
const LID = "43757210714220";


async function test() {

    console.log("");
    console.log("==============================");
    console.log("TEST USER IDENTITY");
    console.log("==============================");


    // =================================================
    // 1. CEK IDENTITY LAMA
    // =================================================

    console.log("");
    console.log("1. CEK IDENTITY LAMA");
    console.log("==============================");

    const oldIdentity =
        await getIdentity(LID);

    console.log(
        JSON.stringify(
            oldIdentity,
            null,
            2
        )
    );


    // =================================================
    // 2. SIMPAN IDENTITY
    // =================================================

    console.log("");
    console.log("2. SIMPAN IDENTITY");
    console.log("==============================");

    const saved =
        await saveIdentity(
            USER_ID,
            LID
        );

    console.log(
        JSON.stringify(
            saved,
            null,
            2
        )
    );


    // =================================================
    // 3. CEK LAGI
    // =================================================

    console.log("");
    console.log("3. CEK IDENTITY SETELAH DISIMPAN");
    console.log("==============================");

    const updated =
        await getIdentity(LID);

    console.log(
        JSON.stringify(
            updated,
            null,
            2
        )
    );


    console.log("");
    console.log("==============================");
    console.log("SELESAI");
    console.log("==============================");

}


test().catch(
    (error) => {

        console.error("");

        console.error(
            "❌ TEST IDENTITY GAGAL"
        );

        console.error(
            error
        );

    }
);