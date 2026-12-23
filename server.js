import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import connectdb from "./config/db.js";
import userrouter from "./router/userrouter.js";
import productrouter from "./router/productrouter.js";
import wishlistrouter from "./router/wishlistrouter.js";
import cartrouter from "./router/cartrouter.js";
import orderrouter from "./router/orderrouter.js";

connectdb();

const app = express();

app.use(cors({ origin: true, credentials: true }));

app.use(express.json());
app.use("/api", userrouter);
app.use("/api", productrouter);
app.use("/api", wishlistrouter);
app.use("/api", cartrouter);
app.use("/api", orderrouter);

const server = createServer(app);

server.listen(process.env.PORT, () => {
  console.log("server running at", process.env.PORT);
});