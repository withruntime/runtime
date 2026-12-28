import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";

const app = express();
const server = createServer(app);
const io = new Server(server);

app.get("/", (req, res) => {
  res.send(`<!doctype html><title>Chat</title><ul id="said"></ul><form><input id="text" autofocus><button>Send</button></form>
<script src="/socket.io/socket.io.js"></script>
<script>
  const socket = io();
  document.querySelector("form").onsubmit = (e) => { e.preventDefault(); socket.emit("say", text.value); text.value = ""; };
  socket.on("say", (words) => { const li = document.createElement("li"); li.textContent = words; said.append(li); });
</script>`);
});

io.on("connection", (socket) => {
  socket.on("say", (words) => io.emit("say", String(words)));
});

server.listen(process.env.PORT, "0.0.0.0");
