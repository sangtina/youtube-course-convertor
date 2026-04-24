const fetch = require('node-fetch'); // we can just use native global fetch in Node >18

async function test() {
    const response = await fetch("https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputs: "Write a multiple choice question about gravity:" })
    });
    console.log("Status:", response.status);
    const result = await response.json();
    console.log(result);
}
test().catch(console.error);
