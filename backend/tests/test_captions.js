const { getSubtitles } = require('youtube-captions-scraper');

getSubtitles({
  videoID: 'rfscVS0vtbw', // youtube video id
  lang: 'en' // default: `en`
}).then(function(captions) {
  console.log(captions.slice(0, 3));
}).catch(console.error);
