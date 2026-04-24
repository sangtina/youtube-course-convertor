const { exec } = require('child_process');

exec(`python -c "from youtube_transcript_api import YouTubeTranscriptApi; import json; print(json.dumps(YouTubeTranscriptApi.get_transcript('rfscVS0vtbw')))"`, (error, stdout, stderr) => {
    if (error) {
        console.error("EXEC ERROR:", error.message);
        return;
    }
    if (stderr) {
        console.error("STDERR:", stderr);
        return;
    }
    console.log("SUCCESS:", stdout.slice(0, 100));
});
