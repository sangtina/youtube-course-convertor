const { getSubtitles } = require('youtube-captions-scraper');

async function test() {
    const videoId = 'M7lc1UVf-VE'; // Test video
    try {
        const captions = await getSubtitles({ videoID: videoId, lang: 'en' });
        console.log(`Total captions fetched: ${captions.length}`);
        if(captions.length > 0) {
            console.log("First caption:", captions[0]);
        }
    } catch(err) {
        console.error("Error:", err.message);
    }
}
test();
