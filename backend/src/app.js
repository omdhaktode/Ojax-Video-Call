import express from "express";
import { createServer } from "node:http";
import { connectToSocket } from "./controllers/socketManager.js";
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';  
import userRoutes from './routes/users.routes.js';

dotenv.config(); //configuration of dotenv

const app = express(); // create http app
const server = createServer(app); // raw server contain http app 
const io = connectToSocket(server); // socket.io server bound with http app in server

app.set("port", process.env.PORT || 8080); // one type of local storage
app.use(cors()); //  get access from different origin
app.use(express.json({limit : "40kb"}));
app.use(express.urlencoded({limit : "40kb", extended : true}));
app.use('/api/v1/users', userRoutes); // Attaches all user-related API routes to your main server

const start =  async () => {
    const url = process.env.MONGO_URL; 
    const connectionDB =await mongoose.connect(url);
    console.log(`Mongo Connected on Host : ${connectionDB.connection.host}`)
    server.listen(app.get("port"), () => {
        console.log("Let's build")
    });
};

start();    



