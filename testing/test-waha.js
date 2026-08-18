require("dotenv").config();

const {
    sendText
} = require("../src/whatsapp/waha");


async function test() {

    const chatId =
        "6281905555843@c.us";


    const result =
        await sendText(
            chatId,
            "🧪 Test WAHA dari Node.js berhasil."
        );


    console.log("");
    console.log(
        "HASIL:"
    );

    console.log(result);
}


test().catch(
    console.error
);