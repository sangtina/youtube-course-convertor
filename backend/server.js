require('dotenv').config();
const express = require('express');
const ytdl = require('ytdl-core');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const { GoogleGenerativeAI } = require('@google/generative-ai');
const app = express();
const PORT = 5000; // Your server will live at http://localhost:5000
const cors = require('cors'); // Add this
app.use(cors());              // Add this (before your routes)
app.use(express.json());

// Load Transformers.js lazily
let summarizer = null;
async function getSummarizer() {
    if (!summarizer) {
        console.log("🤖 Loading NLP Model (this takes a moment the first time)...");
        const { pipeline } = await import('@xenova/transformers');
        // distilbart-cnn-12-6 is small, but 6-6 is even smaller and faster
        summarizer = await pipeline('summarization', 'Xenova/distilbart-cnn-6-6');
        console.log("✅ NLP Model Loaded!");
    }
    return summarizer;
}
getSummarizer().catch(console.error);

// This function is your "Logic Engine" from before
async function getChapters(url) {
    const info = await ytdl.getBasicInfo(url);
    return {
        title: info.videoDetails.title,
        chapters: info.videoDetails.chapters || []
    };
}

// This creates a "Route". When a website visits /course?url=... 
// it will trigger this code.
app.get('/course', async (req, res) => {
    const videoUrl = req.query.url;

    if (!videoUrl) {
        return res.status(400).send({ error: "Please provide a YouTube URL" });
    }

    try {
        const data = await getChapters(videoUrl);
        // This sends the data back to the browser as a JSON package
        res.json(data);
    } catch (error) {
        res.status(500).send({ error: "Failed to fetch video data" });
    }
});

app.post('/api/summarize', async (req, res) => {
    const { videoId, startTime, endTime } = req.body;
    if (!videoId || startTime === undefined || endTime === undefined) {
        return res.status(400).send({ error: "Missing required parameters" });
    }
    try {
        let captions = [];
        try {
            // We use Python's youtube-transcript-api via child_process because the JS npm packages 
            // are currently failing due to YouTube API changes, and the python library is rock solid.
            const pyScript = `python -c "from youtube_transcript_api import YouTubeTranscriptApi; import json; print(json.dumps(YouTubeTranscriptApi().fetch('${videoId}').to_raw_data()))"`;
            const { stdout } = await execPromise(pyScript);
            captions = JSON.parse(stdout);
        } catch (err) {
            console.error("Python transcript fetch failed:", err.message);
            return res.json({ summary: ["Error: Transcription unavailable or video is not in English."] });
        }
        
        // Filter captions within chapter time range
        // Note: Python returns 'start' as a number, not a string
        const chapterText = captions
            .filter(c => c.start >= startTime && c.start <= (endTime || Infinity))
            .map(c => c.text)
            .join(' ');

        if (!chapterText.trim()) {
            return res.json({ summary: ["No transcription available for this chapter's timeframe."] });
        }

        const runSummarizer = await getSummarizer();
        
        // chunk the text to avoid token limit (distilbart max is typically 1024)
        const textToSummarize = chapterText.split(' ').slice(0, 800).join(' ');

        const result = await runSummarizer(textToSummarize, {
            max_new_tokens: 150,
            min_new_tokens: 30
        });

        const summaryText = result[0].summary_text;
        
        // Transform summary into bullet points
        const bullets = summaryText
            .split('.')
            .map(s => s.trim())
            .filter(s => s.length > 5);

        res.json({ summary: bullets.length ? bullets : ["Summary could not be generated."] });

    } catch (error) {
        console.error("Summarization error:", error);
        res.status(500).send({ error: "Failed to generate summary or video lacks English captions." });
    }
});

app.post('/api/generate-quiz', async (req, res) => {
    const { videoId, startTime, endTime } = req.body;
    if (!videoId || startTime === undefined || endTime === undefined) {
        return res.status(400).send({ error: "Missing required parameters" });
    }
    try {
        let captions = [];
        try {
            const pyScript = `python -c "from youtube_transcript_api import YouTubeTranscriptApi; import json; print(json.dumps(YouTubeTranscriptApi().fetch('${videoId}').to_raw_data()))"`;
            const { stdout } = await execPromise(pyScript);
            captions = JSON.parse(stdout);
        } catch (err) {
            return res.json({ questions: [] });
        }
        
        const chapterText = captions
            .filter(c => c.start >= startTime && c.start <= (endTime || Infinity))
            .map(c => c.text)
            .join(' ');

        if (!chapterText.trim()) {
            return res.json({ questions: [] });
        }

        // Try Gemini AI first if API Key is configured
        if (process.env.GEMINI_API_KEY) {
            try {
                const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
                const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
                
                const prompt = `You are an expert tutor. Create a highly educational multiple choice quiz based strictly on this video transcript chapter.
The quiz must have between 2 to 5 questions depending on the length of the text.
Output YOUR RESPONSE STRICTLY as a JSON array using this format, and NOTHING ELSE:
[
  { "question": "...", "options": ["...", "...", "..."], "answer": "..." }
]
Each question must have exactly 3 options, and one option must exactly match the "answer" field. Do not include markdown blocks, just raw JSON.

Transcript text:
${chapterText.slice(0, 15000)}`;

                const aiResult = await model.generateContent(prompt);
                const responseText = aiResult.response.text();
                
                // Extract JSON via regex
                const jsonMatch = responseText.match(/\[\s*\{.*\}\s*\]/s);
                if (jsonMatch) {
                     const questions = JSON.parse(jsonMatch[0]);
                     if (Array.isArray(questions) && questions.length > 0) {
                         return res.json({ questions });
                     }
                }
            } catch (aiErr) {
                console.error("Gemini AI failed, falling back to local NLP:", aiErr.message);
            }
        }

        // --- FALLBACK TO LOCAL NLP ENGINE ---
        const runSummarizer = await getSummarizer();
        const textToSummarize = chapterText.split(' ').slice(0, 800).join(' ');

        const result = await runSummarizer(textToSummarize, {
            max_new_tokens: 200,
            min_new_tokens: 30
        });

        const summaryText = result[0].summary_text;
        
        let bullets = summaryText.split('.').map(s => s.trim()).filter(s => s.length > 15);
        if (bullets.length === 0) bullets = [chapterText.slice(0, 150)];
        
        // At least 2, max 5
        const qCount = Math.max(2, Math.min(5, Math.ceil(chapterText.length / 500)));
        const questions = [];
        
        for (let i = 0; i < Math.min(qCount, bullets.length); i++) {
            const sentence = bullets[i];
            const words = sentence.split(" ");
            
            // Find candidate answers (nouns/important words)
            const candidates = words.filter(w => w.length >= 5 && w.length <= 12 && /^[a-zA-Z]+$/.test(w));
            const answer = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : words[words.length - 1];
            
            const questionText = sentence.replace(new RegExp(`\\b${answer}\\b`, 'i'), "_______") + "?";
            
            const allWords = chapterText.split(" ").filter(w => w.length >= 5 && w.length <= 12 && /^[a-zA-Z]+$/.test(w));
            const randomOptions = [];
            while(randomOptions.length < 2 && allWords.length > 0) {
               const randW = allWords[Math.floor(Math.random() * allWords.length)];
               if(randW.toLowerCase() !== answer.toLowerCase() && !randomOptions.includes(randW)) {
                   randomOptions.push(randW);
               }
            }
            
            const options = [answer, ...randomOptions];
            options.sort(() => Math.random() - 0.5);

            questions.push({
                question: questionText,
                options: options,
                answer: answer
            });
        }
        
        // Fallback generator to ensure exactly minimum 2 questions
        while(questions.length < 2 && chapterText.split(" ").length > 20) {
             const allWords = chapterText.split(" ").filter(w => w.length >= 6 && /^[a-zA-Z]+$/.test(w));
             const answer = allWords[Math.floor(Math.random() * allWords.length)] || "module";
             questions.push({
                 question: "In this segment, a key concept discussed heavily is _______?",
                 options: [answer, "nothing", "everything"].sort(() => Math.random() - 0.5),
                 answer: answer
             });
        }

        res.json({ questions });

    } catch (error) {
        console.error("Quiz Error:", error);
        res.status(500).send({ error: "Failed to generate quiz." });
    }
});

app.listen(PORT, () => {
    console.log(`✅ Backend server is running at http://localhost:${PORT}`);
});