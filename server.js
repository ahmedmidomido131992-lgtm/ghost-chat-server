
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
app.use(express.json());
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
let users = {}; // ghostId -> socketId
let messages = [];
app.get('/', (req,res)=> res.json({ status: "Ghost Chat Server is LIVE 👻", users: Object.keys(users).length, messages: messages.length }));
app.get('/health', (req,res)=> res.json({ ok: true }));
app.get('/users', (req,res)=> res.json({ online: Object.keys(users) }));
io.on('connection', (socket)=>{
  socket.on('register', (ghostId)=>{
    users[ghostId]=socket.id;
    socket.ghostId=ghostId;
    socket.join('global');
    io.emit('users_online', Object.keys(users));
    console.log('joined', ghostId);
  });
  socket.on('send_message', (data)=>{
    const msg = { from: socket.ghostId || data.from, to: data.to, text: data.text, time: Date.now(), id: Math.random().toString(36).slice(2) };
    messages.push(msg);
    if(messages.length>200) messages.shift();
    if(data.to && users[data.to]) io.to(users[data.to]).emit('new_message', msg);
    else io.emit('new_message', msg);
    // disappearing - notify delete after 5s
    setTimeout(()=>{ io.emit('delete_message', msg.id); messages = messages.filter(m=>m.id!==msg.id); }, 5000);
  });
  socket.on('call_request', (data)=>{
    if(users[data.to]) io.to(users[data.to]).emit('incoming_call', { from: socket.ghostId, type: data.type });
  });
  socket.on('disconnect', ()=>{
    if(socket.ghostId) delete users[socket.ghostId];
    io.emit('users_online', Object.keys(users));
  });
});
const PORT = process.env.PORT || 10000;
server.listen(PORT, ()=> console.log('Ghost Server on '+PORT));
