import { Server } from 'socket.io';

let connections = {};  // store which users are in which meeting room
let messages = {};     // store chat messages per meeting room
let timeOnline = {};   // track users' connection time

// method to create socket server with HTTP app
export const connectToSocket = (server) => {
  const io = new Server(server, {
    cors: {   // remove browser CORS errors
      origin: "*",            // allow frontend url
      methods: ["GET","POST"],// allow GET and POST methods  
      allowedHeaders: "*",    // allow custom headers
      credentials: true       // allow credentials if required
    }
  });

  // listen for new socket connection
  io.on("connection", (socket) => {

    console.log("Something is connected")
    // user joins a call room
    socket.on("join-call", (path) => {  
      if(connections[path] === undefined) {  // create room if not exists
        connections[path] = []  // initialize empty array for users
      } 
      connections[path].push(socket.id);  // add user socket to the room
      timeOnline[socket.id] = new Date(); // store user's connection time  

      // notify all users in the room that a new user joined
      for(let a = 0; a < connections[path].length; a++) {  
        io.to(connections[path][a]).emit("user-joined", socket.id, connections[path]) 
      }

      // send old chat messages to the new user
      if(messages[path] !== undefined) {  
        for(let i = 0; i < messages[path].length; ++i) {  
          io.to(socket.id).emit(
            "chat-message", 
            messages[path][i]['data'],       // message text
            messages[path][i]['sender'],     // sender name
            messages[path][i]['socket-id-sender'] // sender socket ID
          );
        }
      }
    });

    // handle WebRTC signaling between users
    socket.on("signal", (toId, message) => { 
      io.to(toId).emit("signal", socket.id, message);  // forward signal to the intended user
    });

    // handle chat messages sent by users
    socket.on("chat-message", (data, sender) => {  
      // find the room where this socket belongs
      const [matchingRoom, found] = Object.entries(connections)
      .reduce(([room, isFound], [roomKey, roomValue]) => {
        if(!isFound && roomValue.includes(socket.id)) {
          return [roomKey, true];  // room found
        }
        return [room, isFound];    // continue searching
      }, ['', false]);  

      if(found === true) {
        if(messages[matchingRoom] === undefined) { // create messages array for room if not exists
          messages[matchingRoom] = []
        }
        // store the message in room's chat history
        messages[matchingRoom].push({
          'sender': sender, 
          'data': data, 
          'socket-id-sender': socket.id
        });

        console.log("message", matchingRoom, ":", sender, data); // log message (note: key is undefined, should use matchingRoom)

        // broadcast the message to all users in the same room
        connections[matchingRoom].forEach(element => {
          io.to(element).emit("chat-message", data, sender, socket.id);
        });
      }
    });

    // handle socket disconnect
    socket.on("disconnect", () => {
      var diffTime = Math.abs(timeOnline[socket.id] - new Date());  // calculate duration online
      var key  // variable to store room ID where socket was

      // loop through all rooms to find where this socket belongs
      for(const [k, v] of JSON.parse(JSON.stringify(Object.entries(connections)))) {
        for(let a = 0; a < v.length; ++a) {
          if(v[a] === socket.id) {  // socket found in this room
            key = k;  

            // notify all other users in the room that this user left
            for(let a = 0; a < connections[key].length; ++a) {
              io.to(connections[key][a]).emit('user-left', socket.id);  // emit 'user-left' event
            }

            // remove the socket from the room's connections array
            let index = connections[key].indexOf(socket.id) 
            connections[key].splice(index, 1);

            // if no users left in the room, delete the room entry
            if(connections[key].length === 0) {
              delete connections[key];
            }
          }
        }
      }
    });

  });

  return io;  // return socket.io server instance
}
