import * as yt from 'youtube-transcript';
console.log("Keys:", Object.keys(yt));
if (yt.YoutubeTranscript) {
    yt.YoutubeTranscript.fetchTranscript('rfscVS0vtbw')
      .then(res => console.log('success', res.length))
      .catch(err => console.log('error', err));
}
