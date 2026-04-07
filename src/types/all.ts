import * as url from "node:url";

interface LibraryMetainfo {
    "name": "OpenCube Test Database",
    "version": "1"
}

interface LibraryItem {
    "name": string
    "cover": string
}

interface Track extends LibraryItem {
    "artist": string[]
    "album": string
    "src": string
}

interface Album extends LibraryItem {
    "artist": string
    "collaborators": string[]
}

interface Artist extends LibraryItem {
    // lol there's nothing
}

interface Library {
    "metainfo": LibraryMetainfo
    "tracks": Track[]
    "albums": Album[]
    "artists": Artist[]
}