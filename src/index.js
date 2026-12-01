import express from "express";
import dotenv from "dotenv";
import os from "os";
import authRouter from "./routes/auth.js";
import cors from "cors";

dotenv.config();  //should

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT) || 8000;
const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/auth",authRouter);

app.get('/',(req,res) => {
    res.status(200).json({message: "hello from Basra"});
})

app.listen(PORT, HOST, () => {
    const nets = os.networkInterfaces();
    let localIP = "localhost";
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === "IPv4" && !net.internal) {
                localIP = net.address;
            }
        }
    }
    console.log(`Local:  http://localhost:${PORT}`);
    console.log(`Mobile: http://${localIP}:${PORT}`);
});
