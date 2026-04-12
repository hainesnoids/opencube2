import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';

// express middlewares
import expressWs from '@wll8/express-ws';
import bodyParser from 'body-parser';
import fileUpload from 'express-fileupload';

const { app } = expressWs(express());
const PORT: number = 8000;

// events
import events from 'node:events';
const EventEmitter = new events();

app.use(express.static(path.join(__dirname, '..', 'public')));
app.listen(PORT, () => {});
app.use('/usrdata', express.static(path.join(__dirname, '..', 'usrdata')));
console.log(`OpenCube is now running at http://localhost:${PORT}`);

import { Track, WSMessage } from "./types/all";

app.ws(`/ws`, (ws, req) => {
    function wsControl(event: WSMessage) {
        ws.send(JSON.stringify(event));
    }
    ws.on('close', () => EventEmitter.off('wsControl', wsControl))
    EventEmitter.on('wsControl', wsControl);

    ws.on('message', () => {
        // do nothing, the client isn't supposed to send websocket messages YET
    })
})

app.post('/api/v1/control',(req, res) => {
    let data: string = req.body;
    EventEmitter.emit('wsControl', JSON.parse(data));
    res.send('Success');
})

//TODO: this endpoint is useless since the queue is viewable in /usrdata/playlist.json, repurpose this endpoint to give information on the currently playing track such as queue position and playback position.
app.get('/api/v1/queue',async (req, res) => {
    const data: string = await fs.readFile(path.join(__dirname, '..', 'usrdata', 'playlist.json'),'utf8');
    res.json(JSON.parse(data));
})

app.use('/api/v1/upload', fileUpload);
import { responseCodeDefs } from "./types/responseCodes";

async function uploadFile(file: Uint8Array, dir: string, name?: string) {
    const fileName: string = name ?? crypto.randomUUID();
    const uploadPath = path.join(__dirname, '..', 'usrdata', dir, fileName);
    const pathToSend = `usrdata/${dir}/${fileName}`;

    try {
        await fs.writeFile(uploadPath, file, "binary");
    } catch(err) {
        return { pathToSend, err };
    }
    return { pathToSend, err: null };
}

//TODO: enforce mimetypes
async function awaitingFileUpload(req: express.Request, res: express.Response, dir: string, mimetype: string, allowedPath?: string | null, dontResolve?: boolean) {
    if (!req.files || Object.keys(req.files).length === 0) {
        res.status(400).send('No files were uploaded.');
    }

    //@ts-ignore
    let file: fileUpload.UploadedFile = req.files[0];

    const { pathToSend, err } = await uploadFile(file.data, dir);
    if (err) {
        res.status(500).send(err);
    } else {
        if (!dontResolve) res.json({ message: "Item uploaded successfully.", code: 0, data: { path: pathToSend } });
    }
    return { file, pathToSend };
}
app.post('/api/v1/upload/coverart',async (req, res) => {
    await awaitingFileUpload(req, res, 'uploads/coverart', 'image/*');
})
import musicMetadata from 'music-metadata';
app.post('/api/v1/upload/track', async (req, res) => {
    const { file, pathToSend } = await awaitingFileUpload(req, res, 'uploads/tracks', 'audio/*', null, true);

    // parse file metadata
    const metadata = await musicMetadata.parseBuffer(file.data);

    // upload the cover
    let code: number = 0;
    if (metadata.common.picture) {
        const fileUpload = await uploadFile(metadata.common.picture[0].data, 'uploads/coverart', 'image/*');
        if (fileUpload.err) {
            code = 101;
        }
    } else {
        code = 102;
    }

    const track: Track = {
        name: metadata.common.title || "",
        artist: metadata.common.artists || [],
        album: metadata.common.album || "",
        cover: "",
        src: pathToSend || ""
    }

    res.json({ message: responseCodeDefs[0], code: code, data: { path: pathToSend, track: track } });
})
app.post('/api/v1/upload/library',async (req, res) => {
    await awaitingFileUpload(req, res, '.', 'application/json', 'library.json');
})

async function shufflePlaylist() {
    const data: string = await fs.readFile(path.join(__dirname, '..', 'usrdata', 'library.json'),'utf8');
    const array: Track[] = JSON.parse(data).tracks;
    let i: number,
        j = 0,
        temp = null
    for (i = array.length - 1; i > 0; i -= 1) {
        j = Math.floor(Math.random() * (i + 1));
        temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }
    const content = JSON.stringify(array, null, 2);
    const filePath = path.join(__dirname, '..', 'usrdata', 'playlist.json');
    await fs.writeFile(filePath, content)
}
shufflePlaylist().then();
