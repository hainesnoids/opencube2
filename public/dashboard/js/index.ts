import {Library, Track, Album, Artist, LibraryMetainfo} from "../../../src/types/all";

let library: Library;
function loadAlbums(data: Album[]) {
    const albumsBox = document.querySelector(".albums");
    data.forEach(album => {
        const albumBox = document.createElement("div"),
            coverImg = document.createElement("img"),
            titleLbl = document.createElement("span"),
            artistLbl = document.createElement("span");
        albumBox.classList.add("library-album");
        coverImg.classList.add("album-cover");
        coverImg.src = album.cover;
        titleLbl.classList.add("album-title");
        titleLbl.innerText = album.name;
        artistLbl.classList.add("album-artist");
        artistLbl.innerText = album.artist;
        albumBox.append(coverImg,titleLbl,artistLbl);
        albumsBox?.append(albumBox);
    })
}

async function getData() {
    const libraryUrl = "/usrdata/library.json";
    library = await fetch(libraryUrl)
        .then(async (r) => {return await r.json()});
}

async function main() {
    await getData();
    loadAlbums(library.albums);
}

main().then()