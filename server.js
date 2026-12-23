import "dotenv/config";
import express from "express";
import { createServer } from "node:http";
import connectdb from "./config/db.js";
import userrouter from "./router/userrouter.js";
import productrouter from "./router/productrouter.js";
import wishlistrouter from "./router/wishlistrouter.js";
import cartrouter from "./router/cartrouter.js";
import orderrouter from "./router/orderrouter.js";

connectdb();

const app = express();

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    req.headers["access-control-request-headers"] ||
    "Origin, X-Requested-With, Content-Type, Accept, Authorization, x-access-token"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  return next();
});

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