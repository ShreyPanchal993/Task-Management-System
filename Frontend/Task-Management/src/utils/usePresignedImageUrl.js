import { useEffect, useState } from "react";
import { API_PATHS } from "./apiPaths";
import axiosInstance from "./axiosInstance";
import { extractS3Key } from "./helper";
import resolveImageUrl from "./resolveImageUrl";

const IMAGE_URL_TTL_MS = 45 * 60 * 1000;
const SESSION_STORAGE_PREFIX = "trackora:img:";
const signedUrlCache = new Map();

const readSessionCachedUrl = (key) => {
    try {
        const raw = window.sessionStorage.getItem(`${SESSION_STORAGE_PREFIX}${key}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.url && parsed.expiresAt > Date.now()) {
            signedUrlCache.set(key, parsed);
            return parsed.url;
        }
        window.sessionStorage.removeItem(`${SESSION_STORAGE_PREFIX}${key}`);
    } catch {
        // Ignore sessionStorage errors (private browsing / quota)
    }
    return null;
};

const writeSessionCachedUrl = (key, entry) => {
    try {
        window.sessionStorage.setItem(`${SESSION_STORAGE_PREFIX}${key}`, JSON.stringify(entry));
    } catch {
        // Ignore sessionStorage errors
    }
};

const getSyncCachedUrl = (key) => {
    if (!key) return "";
    const inMemory = signedUrlCache.get(key);
    if (inMemory?.url && inMemory.expiresAt > Date.now()) {
        return inMemory.url;
    }
    return readSessionCachedUrl(key) || "";
};

const getCachedSignedUrl = async (key) => {
    const syncUrl = getSyncCachedUrl(key);
    if (syncUrl) {
        return syncUrl;
    }

    const cachedImage = signedUrlCache.get(key);
    if (cachedImage?.request) {
        return cachedImage.request;
    }

    const request = axiosInstance
        .get(API_PATHS.IMAGE.GET_IMAGE(key))
        .then((response) => {
            const url = response.data?.data?.url;

            if (!url) {
                throw new Error("Image URL was not returned");
            }

            const entry = { url, expiresAt: Date.now() + IMAGE_URL_TTL_MS };
            signedUrlCache.set(key, entry);
            writeSessionCachedUrl(key, entry);
            return url;
        })
        .catch((error) => {
            signedUrlCache.delete(key);
            throw error;
        });

    signedUrlCache.set(key, { request });
    return request;
};

const usePresignedImageUrl = (source) => {
    const key = extractS3Key(source);
    const directUrl = key ? "" : resolveImageUrl(source);
    const [signedState, setSignedState] = useState(() => ({
        key,
        url: key ? getSyncCachedUrl(key) : "",
    }));

    useEffect(() => {
        if (!key) {
            return undefined;
        }

        let isCurrent = true;
        const cachedSync = getSyncCachedUrl(key);

        const loadImageUrl = async () => {
            try {
                const signedUrl = await getCachedSignedUrl(key);
                if (isCurrent) {
                    setSignedState({ key, url: signedUrl });
                }
            } catch {
                if (isCurrent && !cachedSync) {
                    setSignedState({ key, url: "" });
                }
            }
        };

        if (!cachedSync) {
            loadImageUrl();
        }

        const refreshTimer = window.setTimeout(loadImageUrl, IMAGE_URL_TTL_MS + 1000);

        return () => {
            isCurrent = false;
            window.clearTimeout(refreshTimer);
        };
    }, [key]);

    if (!key) {
        return directUrl;
    }

    return signedState.key === key ? signedState.url : getSyncCachedUrl(key);
};

export default usePresignedImageUrl;
