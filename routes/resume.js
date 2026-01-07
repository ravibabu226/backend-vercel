const express = require('express');
const router = express.Router();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Resume = require('../models/Resume');
const User = require('../models/User'); // Explicitly load User model if needed ref

// Configure Multer
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post('/analyze', upload.single('resume'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }

        // 1. Extract Text from PDF
        const dataBuffer = req.file.buffer;
        const pdfData = await pdfParse(dataBuffer);
        const resumeText = pdfData.text;

        // 2. Analyze with Gemini
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const prompt = `
            Analyze the following resume text. Extract technical skills, soft skills, and identify missing skills for a "Full Stack Developer" role.
            Provide a score out of 100 based on keyword matching and relevance.
            Give 3 specific suggestions for improvement.
            
            Return the output STRICTLY as a JSON object with this structure:
            {
                "score": number,
                "skills": ["skill1", "skill2"],
                "missingSkills": ["missing1", "missing2"],
                "suggestions": ["suggestion1", "suggestion2"]
            }

            Resume Text:
            ${resumeText.substring(0, 3000)} 
        `; // Truncate to avoid token limits if super long

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Clean up JSON string if necessary (remove markdown backticks)
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '');
        const analysisData = JSON.parse(jsonStr);

        // 3. Save to Database (Optional: requires user ID from auth, hardcoded for now or rely on optional)
        // ideally we get userId from req.user.id via authMiddleware
        // For prototype, we might skip saving if auth isn't fully wired on frontend yet, 
        // OR we try to save if we have a user.

        // let savedResume = null;
        // if (req.body.userId) { ... } 

        res.json({ success: true, data: analysisData });

    } catch (error) {
        console.error('Resume Analysis Error:', error);
        res.status(500).json({ success: false, message: 'Analysis failed', error: error.message });
    }
});

module.exports = router;
