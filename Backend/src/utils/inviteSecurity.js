import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

const getInviteEncryptionKey = () => {
    const rawKey =
        process.env.INVITE_ENCRYPTION_KEY ||
        process.env.MFA_ENCRYPTION_KEY ||
        process.env.JWT_SECRET;

    if (!rawKey) {
        throw new Error("INVITE_ENCRYPTION_KEY, MFA_ENCRYPTION_KEY, or JWT_SECRET must be configured");
    }

    if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
        return Buffer.from(rawKey, "hex");
    }

    return crypto.createHash("sha256").update(rawKey).digest();
};

export const encryptInviteCode = ({ userId, email, role, exp }) => {
    const key = getInviteEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const payload = JSON.stringify({
        userId: String(userId),
        email: String(email).trim().toLowerCase(),
        role,
        exp,
        nonce: crypto.randomBytes(12).toString("hex"),
    });

    const encrypted = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();

    const packed = `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
    return packed;
};

export const decryptInviteCode = (inviteCode) => {
    if (!inviteCode || typeof inviteCode !== "string") {
        throw new Error("Invalid invitation code");
    }

    const parts = inviteCode.trim().split(".");
    if (parts.length !== 3) {
        throw new Error("Malformed invitation code");
    }

    const [ivB64, authTagB64, cipherB64] = parts;
    const key = getInviteEncryptionKey();
    const iv = Buffer.from(ivB64, "base64url");
    const authTag = Buffer.from(authTagB64, "base64url");
    const ciphertext = Buffer.from(cipherB64, "base64url");

    if (iv.length !== IV_LENGTH || authTag.length !== 16 || ciphertext.length === 0) {
        throw new Error("Malformed invitation code");
    }

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    const parsed = JSON.parse(decrypted.toString("utf8"));

    if (!parsed?.userId || !parsed?.email || typeof parsed?.exp !== "number") {
        throw new Error("Invalid invitation payload");
    }

    return parsed;
};

export const hashInviteCode = (inviteCode) =>
    crypto.createHash("sha256").update(String(inviteCode || "").trim()).digest("hex");

export const verifyInviteCodeHash = (inviteCode, storedHash) => {
    if (!storedHash || typeof storedHash !== "string") {
        return false;
    }

    const candidateHash = hashInviteCode(inviteCode);
    const a = Buffer.from(candidateHash, "hex");
    const b = Buffer.from(storedHash, "hex");

    if (a.length !== b.length) {
        return false;
    }

    return crypto.timingSafeEqual(a, b);
};
