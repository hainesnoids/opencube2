"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require('node:fs').promises;
const path_1 = __importDefault(require("path"));
const express_1 = __importDefault(require("express"));
// express middlewares
const express_ws_1 = __importDefault(require("@wll8/express-ws"));
const { app } = (0, express_ws_1.default)((0, express_1.default)());
const PORT = 8000;
let socket;
app.use(express_1.default.static(path_1.default.join(__dirname, '..', 'public')));
app.listen(PORT, () => { });
console.log(`OpenCube is now running at http://localhost:${PORT}`);
app.use('/usrdata', express_1.default.static(path_1.default.join(__dirname, '..', 'usrdata')));
app.ws(`/ws`, (ws, req) => {
    socket = ws;
});
require("types/all.ts"); // common types
async function shufflePlaylist() {
    const data = await fs.readFile(path_1.default.join(__dirname, 'usrdata', 'playlist.json'));
    const array = JSON.parse(data);
    let i, j = 0, temp = null;
    for (i = array.length - 1; i > 0; i -= 1) {
        j = Math.floor(Math.random() * (i + 1));
        temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }
    const content = `const shuffled = ${JSON.stringify(array, null, 2)};`;
    const content2 = JSON.stringify(array, null, 2);
    ;
    const filePath = path_1.default.join(__dirname, 'public', 'js', 'playlist.js');
    const filePath2 = path_1.default.join(__dirname, 'public', 'js', 'playlist.json');
    fs.writeFile(filePath, content, (err) => {
        if (err) {
            console.error('Error writing to file', err);
        }
        else {
            console.log('Playlist written to playlist.js');
        }
    });
    fs.writeFile(filePath2, content2, (err) => {
        if (err) {
            console.error('Error writing to file', err);
        }
        else {
            console.log('Playlist written to playlist.js');
        }
    });
}
//shufflePlaylist()
