const HTML_TAG_PATTERN = /<[^>]+>/;
const PROFILE_PICTURE_KEY_PATTERN = /^profile-pictures\/[A-Za-z0-9][A-Za-z0-9._-]*$/;

const assertNoHtml = (value, fieldName) => {
    if (typeof value === "string" && HTML_TAG_PATTERN.test(value)) {
        throw new Error(`${fieldName} cannot contain HTML or script content.`);
    }
};

const normalizeString = (value) => {
    if (typeof value !== "string") {
        return value;
    }

    return value.trim().replace(/\s+/g, " ");
};

const normalizeEmail = (email) => {
    if (typeof email !== "string") {
        return email;
    }

    return email.trim().toLowerCase();
};

const normalizeUrl = (value, fieldName) => {
    if (!value) {
        return "";
    }

    const rawValue = typeof value === "string" ? value.trim() : "";
    const normalizedValue = /^https?:\/\//i.test(rawValue) ? rawValue : `https://${rawValue}`;

    let parsedUrl;

    try {
        parsedUrl = new URL(normalizedValue);
    } catch {
        throw new Error(`${fieldName} must be a valid URL.`);
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error(`${fieldName} must use http or https.`);
    }

    return parsedUrl.toString();
};

const normalizeProfilePicture = (value) => {
    if (!value) {
        return "";
    }

    const trimmedValue = typeof value === "string" ? value.trim() : "";

    return PROFILE_PICTURE_KEY_PATTERN.test(trimmedValue)
        ? trimmedValue
        : normalizeUrl(trimmedValue, "Profile picture");
};

export const normalizeUserInput = ({ name, email, profilePicture }) => {
    assertNoHtml(name, "Name");
    assertNoHtml(email, "Email");

    return {
        name: normalizeString(name),
        email: normalizeEmail(email),
        profilePicture: normalizeProfilePicture(profilePicture),
    };
};

export const normalizeProfileUpdateInput = ({ name, email, profilePicture, emailPreferences }) => {
    assertNoHtml(name, "Name");
    assertNoHtml(email, "Email");

    const normalizedData = {};

    if (typeof name !== "undefined") {
        normalizedData.name = normalizeString(name);
    }

    if (typeof email !== "undefined") {
        normalizedData.email = normalizeEmail(email);
    }

    if (typeof profilePicture !== "undefined") {
        normalizedData.profilePicture = normalizeProfilePicture(profilePicture);
    }

    if (emailPreferences && typeof emailPreferences === "object") {
        if (typeof emailPreferences.assignments === "boolean") {
            normalizedData["emailPreferences.assignments"] = emailPreferences.assignments;
        }
        if (typeof emailPreferences.blockers === "boolean") {
            normalizedData["emailPreferences.blockers"] = emailPreferences.blockers;
        }
        if (typeof emailPreferences.dueReminders === "boolean") {
            normalizedData["emailPreferences.dueReminders"] = emailPreferences.dueReminders;
        }
    }

    return normalizedData;
};

export const normalizeBlockerReason = (reason = "") => {
    if (typeof reason !== "string" || !reason.trim()) {
        return "";
    }

    assertNoHtml(reason, "Blocker reason");
    return normalizeString(reason);
};

export const normalizeBifurcationInput = (data = {}) => {
    const normalized = { ...data };

    if (typeof data.title !== "undefined") {
        assertNoHtml(data.title, "Bifurcation title");
        normalized.title = normalizeString(data.title);
    }

    if (typeof data.notes !== "undefined") {
        assertNoHtml(data.notes, "Notes");
        normalized.notes = normalizeString(data.notes);
    }

    return normalized;
};

export const normalizeTaskInput = (taskData) => {
    const normalizedTask = {
        ...taskData,
    };

    if (typeof taskData.title !== "undefined") {
        assertNoHtml(taskData.title, "Title");
        normalizedTask.title = normalizeString(taskData.title);
    }

    if (typeof taskData.description !== "undefined") {
        assertNoHtml(taskData.description, "Description");
        normalizedTask.description = normalizeString(taskData.description);
    }

    if (typeof taskData.blockerReason !== "undefined") {
        normalizedTask.blockerReason = normalizeBlockerReason(taskData.blockerReason);
    }

    if (Array.isArray(taskData.attachments)) {
        normalizedTask.attachments = taskData.attachments.map((attachment, index) =>
            normalizeUrl(attachment, `Attachment ${index + 1}`));
    }

    if (Array.isArray(taskData.todoChecklist)) {
        normalizedTask.todoChecklist = taskData.todoChecklist.map((item) => {
            if (typeof item === "string") {
                assertNoHtml(item, "Todo item");
                return normalizeString(item);
            }

            assertNoHtml(item?.text, "Todo item");
            return {
                ...item,
                text: normalizeString(item?.text),
            };
        });
    }

    return normalizedTask;
};
