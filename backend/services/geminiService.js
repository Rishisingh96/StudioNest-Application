const genAI = require("../config/geminiConfig");

const generateChatResponse = async (message) => {
    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash",
        });

        // Custom prompt (StudioNest specific)
        const prompt = `
        You are an AI assistant for StudioNest, a multi-service studio platform.
        StudioNest offers: document printing (notes printing, photocopy, lamination),
        photo printing, photo album creation (Karizma, Canvera, Flush Mount, Matte, Glossy albums),
        event printing (banners, posters, invitations), custom gift printing,
        and an online shop for products.
        Help users with service pricing, ordering, album types, printing options,
        order tracking, and general questions about the platform.
        Keep answers short, friendly, and helpful.

        User: ${message}
        `;

        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (error) {
        console.error("Gemini Service Error:", error);
        throw new Error("AI response failed");
    }
};

module.exports = {
    generateChatResponse
};
