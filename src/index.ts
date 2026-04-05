import fs from 'fs';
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