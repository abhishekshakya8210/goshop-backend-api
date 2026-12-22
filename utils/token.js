import crypto from "node:crypto";

const blacklistedTokens = new Map();

const getJwtSecret = () => process.env.JWT_SECRET || "default_jwt_secret_key";

/** Generate an HS256 JWT token with an expiration timestamp. */
export const generateToken = (payload, expiresInSeconds = 60 * 60 * 24) => {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" })
  ).toString("base64url");

  const now = Math.floor(Date.now() / 1000);
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + expiresInSeconds,
    })
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", getJwtSecret())
    .update(`${header}.${body}`)
    .digest("base64url");

  return `${header}.${body}.${signature}`;
};

/** Verify an HS256 JWT token signature and expiration. */
export const verifyJwtToken = (token) => {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid token format");
  }

  const [header, body, signature] = parts;
  const expectedSignature = crypto
    .createHmac("sha256", getJwtSecret())
    .update(`${header}.${body}`)
    .digest("base64url");

  const signatureBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);

  if (
    signatureBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(signatureBuf, expectedBuf)
  ) {
    throw new Error("Invalid token signature");
  }

  const decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
    throw new Error("Token expired");
  }

  return decoded;
};

/** Invalidate a token on logout and prune expired entries. */
export const blacklistToken = (token, exp) => {
  const now = Math.floor(Date.now() / 1000);
  for (const [storedToken, storedExp] of blacklistedTokens.entries()) {
    if (storedExp && storedExp < now) {
      blacklistedTokens.delete(storedToken);
    }
  }
  blacklistedTokens.set(token, exp || now + 60 * 60 * 24);
};

export const isTokenBlacklisted = (token) => blacklistedTokens.has(token);
