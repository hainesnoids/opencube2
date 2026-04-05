type TrackBufferTarget = "last" | "now" | "next";

interface TrackBuffer {
    last: TrackAudioCore;
    now: TrackAudioCore;
    next: TrackAudioCore;
}

interface TrackAudioCore {
    audioCtx: AudioContext;
    audioBuf: AudioBuffer | null;
    audioBufSrc: AudioBufferSourceNode;
    analyzer: AnalyserNode;
    startTime: number;
}

function coreDebug(msg: string, hasGreen: boolean = false) {
    console.debug(
        `%cPlayerCore: %c${msg}`,
        'color: cyan',
        'color: unset',
        hasGreen?'color: chartreuse':' ',
        hasGreen?'color: null':' '
    )
}

function blankTrackAudioCore(): TrackAudioCore {
    const newContext = new AudioContext();
    const newBufSrc = newContext.createBufferSource();
    const newAnalyzer = newContext.createAnalyser();
    newBufSrc.connect(newAnalyzer);
    newAnalyzer.connect(newContext.destination);
    let ctx: TrackAudioCore = {
        audioCtx: newContext,
        audioBuf: null,
        audioBufSrc: newBufSrc,
        analyzer: newAnalyzer,
        startTime: -1
    };
    coreDebug('Created an empty TrackAudioCore.');
    return ctx;
}

// Class used to initialize track buffers to obliterate TypeScript warnings.
async function createTrackAudioCore(blob: ArrayBuffer):Promise<TrackAudioCore> {
    const newContext = new AudioContext({latencyHint: 'playback'});
    const newBuf = await newContext.decodeAudioData(blob, buffer => {
        coreDebug('Loaded a new audio buffer.');
        return buffer
    });
    const newBufSrc = newContext.createBufferSource();
    const newAnalyzer = newContext.createAnalyser();
    newBufSrc.connect(newAnalyzer);
    newAnalyzer.connect(newContext.destination);
    newBufSrc.buffer = newBuf; // 40 minutes of mindless debugging just to figure out i forgot to paste this line in
    let ctx: TrackAudioCore = {
        audioCtx: newContext,
        audioBuf: newBuf,
        audioBufSrc: newBufSrc,
        analyzer: newAnalyzer,
        startTime: -1
    };
    coreDebug('Created a TrackAudioCore.');
    return ctx;
}

let trackBuffer :TrackBuffer = {
    last: blankTrackAudioCore(),
    now: blankTrackAudioCore(),
    next: blankTrackAudioCore()
}

interface Track {
    "name": string;
    "artist": string[];
    "album": string;
    "src": string;
    "cover": string;
}

let playlist: Track[] = [];
let playlistIndex = 0;

async function loadPlaylist() {
    return await fetch('/playlist.json')
        .then(async res => {
            if (res.ok) {
                playlist = await res.json();
                coreDebug('Playlist loaded.');
                return true;
            } else return false;
        });
}

// Load the next track.
async function loadTrack(url: string) {
    await fetch('/'+url)
        .then(async response => {
            if (!response.ok) {
                throw new Error('Failed to load track.');
            }
            coreDebug(`Downloaded a track from %c${url}%c.`,true);
            let arrayBuffer = await response.arrayBuffer();
            coreDebug('Loaded the ArrayBuffer for this track.');
            trackBuffer.next = await createTrackAudioCore(arrayBuffer);
            coreDebug('Loaded a new buffer to %cnext%c.',true);
            //await loadToBuffer(arrayBuffer, 'next');
        })
}

// Load the specified ArrayBuffer to a target track buffer.
async function loadToBuffer(blob: ArrayBuffer, target: TrackBufferTarget) {
    await trackBuffer[target].audioCtx.decodeAudioData(blob, (buffer) => {
        trackBuffer[target].audioBuf = buffer;
        coreDebug(`Loaded a new buffer to %c${target}%c.`,true);
        // reconnect AudioNodes
    })
}

// Shift track buffers back by one.
function shiftBuffers() {
    // who knew swapping a few variables would be so hard
    trackBuffer.last = trackBuffer.now;
    trackBuffer.now = trackBuffer.next;
    trackBuffer.next = blankTrackAudioCore();
    coreDebug('Shifted buffers.');
    trackBuffer.last.audioCtx.close().then(() => {
        coreDebug('Closed previous AudioContext.');
    })
}

// Play the buffer from trackBuffer.now.
function playTrack() {
    trackBuffer.now.audioBufSrc.start(0);
    coreDebug('Started playback.',false);
    nearEndOfTrack().then(() => {
        coreDebug('Loaded next track.',false);
    });
    // set the startTime to currentTime becuase the web audio api lacks a playback position check for some reason
    trackBuffer.now.startTime = trackBuffer.now.audioCtx.currentTime;
    updateTimestamps();
    trackBuffer.now.audioBufSrc.addEventListener('ended', endOfTrack);
    coreDebug('Added listener to end-of-playback call.',false);
}

// Unused function, use this to pause music playback.
function pauseTrack() {

}

// Relatively jump through points in the currently playing track.
function seekTrack() {

}

// Jump to a specific point in the currently playing track. Not working as of now.
function seekTrackAbsolute(timestamp: number) {
    const trackCore = trackBuffer.now;
    const newBufSrc = trackCore.audioCtx.createBufferSource();
    const newAnalyzer = trackCore.audioCtx.createAnalyser();
    newBufSrc.connect(newAnalyzer);
    newAnalyzer.connect(trackCore.audioCtx.destination);
    newBufSrc.buffer = trackCore.audioBuf;
    newBufSrc.start(timestamp);
}

// Prepare the next audio buffer to allow for gapless playback.
async function nearEndOfTrack() {
    await loadTrack(playlist[playlistIndex+1].src);
}

// Orchestrate an intensely choreographed move to quickly jump to the next track.
async function endOfTrack() {
    playlistIndex++;
    shiftBuffers();
    loadTrackMetadata();
    playTrack();
}

// Load and display track metadata.
function loadTrackMetadata() {
    const track_title = document.querySelector('.track-title') ?? document.createElement('span');
    const track_artist = document.querySelector('.track-artist') ?? document.createElement('span');
    const track_album = document.querySelector('.track-album') ?? document.createElement('span');
    track_title.innerHTML = playlist[playlistIndex].name;
    track_artist.innerHTML = playlist[playlistIndex].artist.join(', ');
    track_album.innerHTML = playlist[playlistIndex].album;
}

function updateTimestamps() {
    const now = trackBuffer.now;
    // oh my GOD i love the web audio api for not implementing this
    const currentTime: number = trackBuffer.now.audioCtx.currentTime - now.startTime;
    const length: number = trackBuffer.now.audioBuf?.duration ?? 0; // calling it just "length" throws some error about it also being in the dom?
    const timeLeft = (length - currentTime)+1;
    const track_time = document.querySelector('.track-time') ?? document.createElement('span');
    const track_time_neg = document.querySelector('.track-time-neg') ?? document.createElement('span');
    track_time.innerHTML = `${Math.floor(currentTime / 60)}:${(Math.floor(currentTime) % 60).toString().padStart(2,'0')}`
    track_time_neg.innerHTML = `-${Math.floor(timeLeft / 60)}:${(Math.floor(timeLeft) % 60).toString().padStart(2, '0')}`
    if (currentTime <= length) {
        window.requestAnimationFrame(updateTimestamps);
    }
}

// Main function used to initialize the OpenCube player core.
async function init() {
    await loadPlaylist();
    await loadTrack(playlist[playlistIndex].src);
    shiftBuffers();
    loadTrackMetadata();
    playTrack();
}

document.addEventListener('DOMContentLoaded', init);