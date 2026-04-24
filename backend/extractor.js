const ytdl = require('ytdl-core');

async function getVideoDetails(videoURL) {
    // CHECKPOINT 1
    console.log("1. Starting the extractor for:", videoURL);

    try {
        // CHECKPOINT 2
        console.log("2. Requesting data from YouTube...");
        const info = await ytdl.getBasicInfo(videoURL);
        
        // CHECKPOINT 3
        console.log("3. Data received! Processing...");
        const title = info.videoDetails.title;
        const chapters = info.videoDetails.chapters || [];

        console.log("\n==============================");
        console.log("COURSE TITLE:", title);
        console.log("==============================\n");

        if (chapters.length > 0) {
            chapters.forEach((chapter, index) => {
                console.log(`[Chapter ${index + 1}] ${chapter.title} @ ${chapter.start_time}s`);
            });
        } else {
            console.log("⚠️ No official chapters found in this video's metadata.");
        }

    } catch (error) {
        // CHECKPOINT 4: If something goes wrong, this MUST print.
        console.error("❌ ERROR DETECTED:", error.message);
    }
}

// THE CALLER: This line actually triggers the function.
const testURL = 'https://www.youtube.com/watch?v=rfscVS0vtbw'; 
getVideoDetails(testURL);