const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Roadmap = require('../models/Roadmap');

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post('/generate', async (req, res) => {
    try {
        const { goal, currentSkills } = req.body; // expecting goal like "Full Stack Developer"

        if (!goal) {
            return res.status(400).json({ success: false, message: 'Goal is required' });
        }

        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const prompt = `
            Create a 4-week learning roadmap for a student wanting to become a "${goal}".
            They already know: ${currentSkills || "Basic Computer knowledge"}.
            
            Return the output STRICTLY as a JSON object with this structure:
            {
                "career": "${goal}",
                "steps": [
                    { "week": 1, "topic": "Focus Area", "status": "pending" },
                    { "week": 2, "topic": "Focus Area", "status": "pending" }
                    ...
                ]
            }
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '');
        const roadmapData = JSON.parse(jsonStr);

        res.json({ success: true, roadmap: roadmapData });

    } catch (error) {
        console.error('Roadmap Generation Error:', error);
        res.status(500).json({ success: false, message: 'Generation failed', error: error.message });
    }
});

module.exports = router;
