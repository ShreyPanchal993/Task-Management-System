import React, { useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";
import { TURNSTILE_SITE_KEY as SITE_KEY } from "../utils/turnstile";

const TURNSTILE_SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let turnstileScriptPromise = null;

const loadTurnstileScript = () => {
    if (typeof window === "undefined") {
        return Promise.reject(new Error("Window unavailable"));
    }

    if (window.turnstile) {
        return Promise.resolve(window.turnstile);
    }

    if (turnstileScriptPromise) {
        return turnstileScriptPromise;
    }

    turnstileScriptPromise = new Promise((resolve, reject) => {
        const existingScript = document.querySelector(`script[src="${TURNSTILE_SCRIPT_URL}"]`);
        if (existingScript) {
            existingScript.addEventListener("load", () => resolve(window.turnstile));
            existingScript.addEventListener("error", () => reject(new Error("Failed to load Turnstile script")));
            return;
        }

        const script = document.createElement("script");
        script.src = TURNSTILE_SCRIPT_URL;
        script.async = true;
        script.defer = true;
        script.onload = () => resolve(window.turnstile);
        script.onerror = () => {
            turnstileScriptPromise = null;
            reject(new Error("Failed to load Cloudflare Turnstile"));
        };
        document.head.appendChild(script);
    });

    return turnstileScriptPromise;
};

const TurnstileWidget = ({ onTokenChange, resetKey = 0 }) => {
    const containerRef = useRef(null);
    const widgetIdRef = useRef(null);
    const onTokenChangeRef = useRef(onTokenChange);
    const { theme } = useTheme();

    useEffect(() => {
        onTokenChangeRef.current = onTokenChange;
    }, [onTokenChange]);

    useEffect(() => {
        if (!SITE_KEY || !containerRef.current) return;

        let isMounted = true;

        loadTurnstileScript()
            .then((turnstile) => {
                if (!isMounted || !containerRef.current || !turnstile) return;

                if (widgetIdRef.current !== null) {
                    try {
                        turnstile.remove(widgetIdRef.current);
                    } catch {
                        // ignore cleanup error
                    }
                    widgetIdRef.current = null;
                }

                widgetIdRef.current = turnstile.render(containerRef.current, {
                    sitekey: SITE_KEY,
                    theme: theme === "dark" ? "dark" : "light",
                    callback: (token) => onTokenChangeRef.current?.(token || ""),
                    "expired-callback": () => onTokenChangeRef.current?.(""),
                    "error-callback": () => onTokenChangeRef.current?.(""),
                });
            })
            .catch(() => {
                onTokenChangeRef.current?.("");
            });

        return () => {
            isMounted = false;
            if (widgetIdRef.current !== null && window.turnstile) {
                try {
                    window.turnstile.remove(widgetIdRef.current);
                } catch {
                    // ignore cleanup error
                }
                widgetIdRef.current = null;
            }
        };
    }, [theme]);

    useEffect(() => {
        if (resetKey > 0 && widgetIdRef.current !== null && window.turnstile) {
            try {
                window.turnstile.reset(widgetIdRef.current);
            } catch {
                // ignore reset error
            }
        }
    }, [resetKey]);

    if (!SITE_KEY) {
        return null;
    }

    return (
        <div className="flex justify-center pt-1">
            <div ref={containerRef} />
        </div>
    );
};

export default TurnstileWidget;
