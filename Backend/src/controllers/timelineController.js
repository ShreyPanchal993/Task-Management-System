import * as timelineService from "../services/timelineService.js";
import ApiSuccess from "../utils/ApiSuccess.js";
import ApiError from "../utils/ApiError.js";

const resolveApiError = (error) => (
    error instanceof ApiError
        ? error
        : ApiError.internal(error.message)
);

const getTimeline = async (req, res) => {
    try {
        const query = req.validated?.query || req.query;
        const data = await timelineService.getTimeline(req.user, query);
        return ApiSuccess.ok(res, "Timeline bifurcations fetched successfully", data);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const createBifurcation = async (req, res) => {
    try {
        const created = await timelineService.createBifurcation(req.body, req.user);
        return ApiSuccess.created(res, "Timeline bifurcation created successfully", created);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const updateBifurcation = async (req, res) => {
    try {
        const updated = await timelineService.updateBifurcation(req.params.id, req.body, req.user);
        return ApiSuccess.ok(res, "Timeline bifurcation updated successfully", updated);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const deleteBifurcation = async (req, res) => {
    try {
        const result = await timelineService.deleteBifurcation(req.params.id, req.user);
        return ApiSuccess.ok(res, "Timeline bifurcation deleted successfully", result);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

export {
    getTimeline,
    createBifurcation,
    updateBifurcation,
    deleteBifurcation,
};
