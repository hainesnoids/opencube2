const fs = require('node:fs').promises
import path from 'path';
import express from 'express';

// express middlewares
import expressWs from '@wll8/express-ws';
import bodyParser from 'body-parser';

const { app } = expressWs(express());
const PORT: number = 8000;

let socket;

app.use(express.static(path.join(__dirname, '..', 'public')));
app.listen(PORT, () => {});

console.log(`OpenCube is now running at http://localhost:${PORT}`);

app.use('/usrdata', express.static(path.join(__dirname, '..', 'usrdata')));

app.ws(`/ws`, (ws, req) => {
    socket = ws;
})

import 'types/all.ts'; // common types


async function shufflePlaylist() {
    const data = await fs.readFile(path.join(__dirname, 'usrdata', 'playlist.json'));
    const array = JSON.parse(data);
    let i: number,
        j = 0,
        temp = null
    for (i = array.length - 1; i > 0; i -= 1) {
        j = Math.floor(Math.random() * (i + 1));
        temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }
    const content = `const shuffled = ${JSON.stringify(array, null, 2)};`;
    const content2 = JSON.stringify(array, null, 2);;

    const filePath = path.join(__dirname, 'public', 'js', 'playlist.js');
    const filePath2 = path.join(__dirname, 'public', 'js', 'playlist.json');

    fs.writeFile(filePath, content, (err: any) => {
        if (err) {
            console.error('Error writing to file', err);
        } else {
            console.log('Playlist written to playlist.js');
        }})

    fs.writeFile(filePath2, content2, (err: any) => {
        if (err) {
            console.error('Error writing to file', err);
        } else {
            console.log('Playlist written to playlist.js');
        }})
}
//shufflePlaylist()