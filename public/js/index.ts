//type TrackBufferTarget = "last" | "now" | "next";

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
    return await fetch('/usrdata/playlist.json')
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

// Load the specified ArrayBuffer to a target track buffer. Unused since TrackAudioCore reimplementation.
/*async function loadToBuffer(blob: ArrayBuffer, target: TrackBufferTarget) {
    await trackBuffer[target].audioCtx.decodeAudioData(blob, (buffer) => {
        trackBuffer[target].audioBuf = buffer;
        coreDebug(`Loaded a new buffer to %c${target}%c.`,true);
        // reconnect AudioNodes
    })
}*/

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
    drawVisualizer();
    trackBuffer.now.audioBufSrc.addEventListener('ended', endOfTrack);
    coreDebug('Added listener to end-of-playback call.',false);
}

// Unused function, use this to pause music playback.
// function pauseTrack() {}

// Relatively jump through points in the currently playing track.
// function seekTrack() {}

// Jump to a specific point in the currently playing track. Not working as of now.
/* function seekTrackAbsolute(timestamp: number) {
    const trackCore = trackBuffer.now;
    const newBufSrc = trackCore.audioCtx.createBufferSource();
    const newAnalyzer = trackCore.audioCtx.createAnalyser();
    newBufSrc.connect(newAnalyzer);
    newAnalyzer.connect(trackCore.audioCtx.destination);
    newBufSrc.buffer = trackCore.audioBuf;
    newBufSrc.start(timestamp);
}*/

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

// preload load a specific track index then play it as soon as possible.
async function loadAndJump(idx: number) {
    const targetTrack: Track = playlist[idx];
    await loadTrack(targetTrack.src);
    shiftBuffers();
    playlistIndex = idx;
    loadTrackMetadata();
    playTrack();
}

// Load and display track metadata.
function loadTrackMetadata() {
    const track_title = document.querySelector('.track-title') ?? document.createElement('span');
    const track_artist = document.querySelector('.track-artist') ?? document.createElement('span');
    const track_album = document.querySelector('.track-album') ?? document.createElement('span');
    const track_cover: HTMLImageElement = document.querySelector('.track-cover') ?? document.createElement('img');
    track_title.innerHTML = playlist[playlistIndex].name;
    track_artist.innerHTML = playlist[playlistIndex].artist.join(', ');
    track_album.innerHTML = playlist[playlistIndex].album;
    track_cover.src = playlist[playlistIndex].cover;
}

function updateTimestamps() {
    const now = trackBuffer.now;
    // oh my GOD i love the web audio api for not implementing this
    const currentTime: number = now.audioCtx.currentTime - now.startTime;
    const length: number = now.audioBuf?.duration ?? 0;
    const timeLeft = (length - currentTime);
    const track_time = document.querySelector('.track-time') ?? document.createElement('span');
    const track_time_neg = document.querySelector('.track-time-neg') ?? document.createElement('span');
    track_time.innerHTML = `${Math.floor(currentTime / 60)}:${(Math.floor(currentTime) % 60).toString().padStart(2,'0')}`;
    track_time_neg.innerHTML = `-${Math.floor(timeLeft / 60)}:${(Math.floor(timeLeft) % 60).toString().padStart(2, '0')}`;
    const track_progress_inner: HTMLDivElement = document.querySelector('.track-progress-inner') ?? document.createElement('div');
    track_progress_inner.style.width = `${(currentTime / length)*100}%`
    if (currentTime <= length || now.audioCtx.state !== 'running') {
        window.requestAnimationFrame(updateTimestamps);
    }
}

function drawVisualizer() {
    const canvas: HTMLCanvasElement = document.querySelector('.visualizer') ?? document.createElement('canvas');
    const cwidth = canvas.width;
    const cheight = canvas.height;
    const meterWidth = 6; //width of the meters in the spectrum
    const gap = 6; //gap between meters
    const nextMeter = meterWidth + gap;
    const capHeight = 0;
    const capStyle = '#fff';
    const meterNum = cwidth / (meterWidth + gap); //count of the meters
    const capYPositionArray: number[] = []; ////store the vertical position of hte caps for the previous frame
    const now = trackBuffer.now;
    const analyser = now.analyzer;
    let ctx: CanvasRenderingContext2D = canvas.getContext('2d') ?? new CanvasRenderingContext2D();
    function drawMeter() {
        let i;
        analyser.fftSize = 4096;
        let array = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(array);
        ctx.clearRect(0, 0, cwidth, cheight);
        // this is the old code that would render bars
        /*
        const step = Math.round(array.length / meterNum); //sample limited data from the total array
        for (i = 0; i < meterNum; i++) {
            const value = array[i * step];
            if (capYPositionArray.length < Math.round(meterNum)) {
                capYPositionArray.push(value);
            }
            ctx.fillStyle = capStyle;
            if (value < capYPositionArray[i]) {
                ctx.fillRect(i * nextMeter, cheight - (--capYPositionArray[i]), meterWidth, capHeight);
            } else {
                ctx.fillRect(i * nextMeter, cheight - value, meterWidth, capHeight);
                capYPositionArray[i] = value;
            }
            ctx.fillStyle = capStyle;
            ctx.fillRect(i * nextMeter, cheight - value + capHeight, meterWidth, cheight);
        }*/

        ctx.fillStyle = capStyle;
        ctx.strokeStyle = capStyle;
        ctx.beginPath();
        const debugBlues = false;
        /*for (i = 0; i < array.length; i++) {
            const spokePosition = Math.log10(9 * (i / analyser.frequencyBinCount) + 1) * cwidth;
            const spokeHeight = cheight - array[i];
            if (i === 0) {
                ctx.moveTo(spokePosition, spokeHeight);
            }
            ctx.lineTo(spokePosition, spokeHeight);
        }*/
        // Draw one point at each horizontal interval, using the same logarithmic frequency mapping.
        for (let x = 0; x < cwidth; x += Math.max(1, nextMeter)) {
            const frequencyRatio = Math.pow(10, x / cwidth);
            const bin = Math.min(
                array.length - 1,
                Math.floor((analyser.frequencyBinCount * (frequencyRatio - 1)) / 9)
            );
            const spokeHeight = cheight - array[bin];
            ctx.fillRect(x - 1, spokeHeight - 1, 2, 2);
        }
        //ctx.lineTo(cwidth,cheight);
        //ctx.lineTo(0,cheight);
        ctx.stroke();
        if (debugBlues) {
            ctx.fillStyle = '#00f';
            function drawAt(x: number) {
                const pos = Math.log10(9 * (x / (now.audioCtx.sampleRate/2)) + 1) * cwidth;
                ctx.fillRect(pos-1,0,2,cheight);
                ctx.fillText(`${x} Hz`,pos+4,cheight-2);
            }
            drawAt(20);
            drawAt(100);
            drawAt(5000);
            drawAt(1000);
            drawAt(5000);
            drawAt(10000);
            drawAt(15000);
            drawAt(20000);
            drawAt(22050);
        }
        const currentTime: number = now.audioCtx.currentTime - now.startTime;
        const length: number = now.audioBuf?.duration ?? 0;
        if (currentTime <= length || now.audioCtx.state !== 'running') {
            window.requestAnimationFrame(drawMeter);
        }
    }
    drawMeter();
}

// Main function used to initialize the OpenCube player core.
async function init() {
    await loadPlaylist();
    await loadTrack(playlist[playlistIndex].src);
    shiftBuffers();
    loadTrackMetadata();
    playTrack();
    setInterval(doctorsVisit, 1000);
}

let activeRescue = false;
// Attempts to resume audio playback from an errored state.
async function rescue() {
    activeRescue = true;
    await loadAndJump(playlistIndex);
    activeRescue = false;
}

// Runs every few seconds to check up on the active AudioContext, and rescues if needed.
async function doctorsVisit() {
    const now = trackBuffer.now;
    const next = trackBuffer.next;
    if (!activeRescue) {
        if (
            now.audioBuf === null
        ) {
            console.warn('No AudioContexts active! Rescuing...');
            await rescue();
        }
    }
}

document.addEventListener('DOMContentLoaded', init);
