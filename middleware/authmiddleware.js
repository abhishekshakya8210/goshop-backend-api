import User from "../model/usermodel.js";
import { isTokenBlacklisted, verifyJwtToken } from "../utils/token.js";

const extractCookieToken = (cookieHeader) => {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === "token") {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
};

/** Authenticate requests via Bearer token, x-access-token header, or token cookie. */
export const verifyToken = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    } else if (req.headers["x-access-token"]) {
      token = String(req.headers["x-access-token"]).trim();
    } else {
      token = extractCookieToken(req.headers.cookie);
    }

    if (!token) {
      return res.status(401).json({
        status: false,
        message: "access denied, token is required",
      });
    }

    if (isTokenBlacklisted(token)) {
      return res.status(401).json({
        status: false,
        message: "token invalidated, please login again",
      });
    }

    const decoded = verifyJwtToken(token);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        status: false,
        message: "user not found",
      });
    }

    req.user = user;
    req.token = token;
    req.tokenExp = decoded.exp;
    return next();
  } catch (error) {
    return res.status(401).json({
      status: false,
      message: "invalid or expired token",
    });
  }
};

/** Restrict route access to specific user roles. */
export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      status: false,
      message: "access forbidden for your role",
    });
  }
  return next();
};
