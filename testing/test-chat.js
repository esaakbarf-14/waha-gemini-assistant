require("dotenv").config();

const {
    processChat
} = require("../src/services/chatService");


async function test() {

    const result =
        await processChat(
            "6281905555843@c.us",
            "Esa sekarang di mana?"
        );


    console.log("");

    console.log(
        "=============================="
    );

    console.log(
        "HASIL CHAT"
    );

    console.log(
        "=============================="
    );

    console.log(result);
}


test().catch(
    console.error
);