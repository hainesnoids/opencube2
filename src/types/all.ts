export interface LibraryMetainfo {
    "name": string,
    "version": number
}

export interface LibraryItem {
    "name": string
    "cover": string
}

export interface Track extends LibraryItem {
    "artist": string[]
    "album": string
    "src": string
}

export interface Album extends LibraryItem {
    "artist": string
    "collaborators": string[]
}

export interface Artist extends LibraryItem {
    // lol there's nothing
}

/**
 * Base library structure.
 */
export interface Library {
    "metainfo": LibraryMetainfo
    "tracks": Track[]
    "albums": Album[]
    "artists": Artist[]
}

export interface WSMessage {
    "type": "rescue" | "jumpToTrack" | "queueUpdated" | "reload",
    "data": any
}

export interface TrackAudioCore {
    audioCtx: AudioContext;
    audioBuf: AudioBuffer | null;
    audioBufSrc: AudioBufferSourceNode;
    analyzer: AnalyserNode;
    startTime: number;
}

export interface TrackBuffer {
    last: TrackAudioCore;
    now: TrackAudioCore;
    next: TrackAudioCore;
}

import { responseCode } from "./responseCodes";

export interface API1Response {
    message: string;
    code: responseCode;
    data: object | any;
}
