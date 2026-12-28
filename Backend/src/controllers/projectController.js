import * as projectService from "../services/projectService.js";
import ApiSuccess from "../utils/ApiSuccess.js";
import ApiError from "../utils/ApiError.js";

const resolveApiError = (error) =>
    error instanceof ApiError ? error : ApiError.internal(error.message);

const getProjects = async (req, res) => {
    try {
        const projects = await projectService.getProjects(req.user);
        return ApiSuccess.ok(res, "Projects fetched successfully", projects);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const getProjectById = async (req, res) => {
    try {
        const data = await projectService.getProjectDetails(req.params.id, req.user);
        return ApiSuccess.ok(res, "Project fetched successfully", data);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const createProject = async (req, res) => {
    try {
        const project = await projectService.createProject(req.body, req.user);
        return ApiSuccess.created(res, "Project created successfully", project);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const updateProject = async (req, res) => {
    try {
        const project = await projectService.updateProject(req.params.id, req.body, req.user);
        return ApiSuccess.ok(res, "Project updated successfully", project);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const updateProjectMembers = async (req, res) => {
    try {
        const project = await projectService.updateProjectMembers(req.params.id, req.body, req.user);
        return ApiSuccess.ok(res, "Project members updated successfully", project);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const deleteProject = async (req, res) => {
    try {
        const result = await projectService.deleteProject(req.params.id, req.user);
        return ApiSuccess.ok(res, "Project deleted successfully", result);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

export {
    getProjects,
    getProjectById,
    createProject,
    updateProject,
    updateProjectMembers,
    deleteProject,
};
