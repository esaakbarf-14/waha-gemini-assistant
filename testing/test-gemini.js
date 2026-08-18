require("dotenv").config();

const {
    askGemini
} = require("../src/ai/gemini");


async function test() {

    console.log(
        "=============================="
    );

    console.log(
        "TEST GEMINI + MEMORY"
    );

    console.log(
        "=============================="
    );


    const answer =
        await askGemini(
            "6281905555843",
            "Esa sekarang sedang di mana?"
        );


    console.log("");
    console.log("JAWABAN:");
    console.log(answer);

}


test().catch(
    console.error
);