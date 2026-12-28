let socket: WebSocket = new WebSocket("/ws");

interface WSMessage {
    "type": "rescue" | "jumpToTrack" | "queueUpdated" | "reload",
    "data": any
}

socket.onmessage = (event) => {
    const msg: WSMessage = JSON.parse(event.data);

}