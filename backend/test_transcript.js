const { YoutubeTranscript } = require('youtube-transcript');

YoutubeTranscript.fetchTranscript('rfscVS0vtbw')
  .then(res => {
    console.log(res.slice(0, 3));
  })
  .catch(console.error);
