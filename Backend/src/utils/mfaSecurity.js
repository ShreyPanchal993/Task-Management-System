import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

const getEncryptionKey = () => {
    const rawKey = process.env.MFA_ENCRYPTION_KEY || process.env.JWT_SECRET;
    if (!rawKey) {
        throw new Error("MFA_ENCRYPTION_KEY or JWT_SECRET must be configured");
    }

    if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
        return Buffer.from(rawKey, "hex");
    }

    return crypto.createHash("sha256").update(rawKey).digest();
};

export const encryptMfaSecret = (plainSecret) => {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const encrypted = Buffer.concat([cipher.update(plainSecret, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
};

export const decryptMfaSecret = (encryptedPayload) => {
    if (!encryptedPayload || typeof encryptedPayload !== "string") {
        throw new Error("Invalid encrypted MFA secret");
    }

    const parts = encryptedPayload.split(":");
    if (parts.length !== 3) {
        throw new Error("Malformed encrypted MFA secret");
    }

    const [ivHex, authTagHex, ciphertextHex] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(ciphertextHex, "hex")),
        decipher.final(),
    ]);

    return decrypted.toString("utf8");
};

export const normalizeBackupCode = (code) =>
    String(code || "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");

export const hashBackupCode = (code) => {
    const normalized = normalizeBackupCode(code);
    return crypto.createHash("sha256").update(normalized).digest("hex");
};

export const generateBackupCodes = (count = 8) => {
    const plainCodes = [];
    const hashedCodes = [];

    for (let i = 0; i < count; i += 1) {
        const raw = crypto.randomBytes(4).toString("hex").toUpperCase();
        const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
        plainCodes.push(formatted);
        hashedCodes.push(hashBackupCode(formatted));
    }

    return { plainCodes, hashedCodes };
};
