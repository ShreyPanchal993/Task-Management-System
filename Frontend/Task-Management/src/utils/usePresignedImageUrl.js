import { API_PATHS, BASE_URL } from "./apiPaths";
import { extractS3Key } from "./helper";
import resolveImageUrl from "./resolveImageUrl";

const usePresignedImageUrl = (source) => {
    const key = extractS3Key(source);
    if (!key) {
        return resolveImageUrl(source);
    }
    return `${BASE_URL}${API_PATHS.IMAGE.GET_IMAGE_FILE(key)}`;
};

export default usePresignedImageUrl;
