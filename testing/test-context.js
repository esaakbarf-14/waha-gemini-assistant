require("dotenv").config();

const {
    getUserContext
} = require("../src/memory/memoryService");


const USER_ID = "6281905555843";


async function test() {

    const context = await getUserContext(USER_ID);

    console.log(
        JSON.stringify(context, null, 2)
    );

}


test().catch((error) => {

    console.error(
        error.response?.data ||
        error.message
    );

});