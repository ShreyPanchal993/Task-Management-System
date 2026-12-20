import React, { useMemo, useState } from "react";
import usePresignedImageUrl from "../utils/usePresignedImageUrl";

const getInitials = (name = "") => {
    const parts = name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2);

    if (!parts.length) {
        return "U";
    }

    return parts.map((part) => part[0].toUpperCase()).join("");
};

const Avatar = ({
    src,
    name,
    alt = "Profile",
    className = "",
    fallbackClassName = "",
}) => {
    const [failedSrc, setFailedSrc] = useState(null);
    const initials = useMemo(() => getInitials(name), [name]);
    const resolvedSrc = usePresignedImageUrl(src);
    const hasImageError = Boolean(resolvedSrc) && failedSrc === resolvedSrc;
    const shouldShowImage = Boolean(resolvedSrc) && !hasImageError;

    if (shouldShowImage) {
        return (
            <img
                src={resolvedSrc}
                alt={alt}
                className={className}
                onError={() => setFailedSrc(resolvedSrc)}
            />
        );
    }

    return (
        <div
            className={fallbackClassName || className}
            aria-label={alt}
            role="img"
            title={name || "User"}
        >
            <span>{initials}</span>
        </div>
    );
};

export default Avatar;
