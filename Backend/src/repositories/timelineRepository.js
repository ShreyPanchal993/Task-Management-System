import TimelineBifurcation from "../models/TimelineBifurcation.js";
import Task from "../models/Task.js";
import User from "../models/User.js";

const memberPopulate = { path: "member", select: "name email profilePicture role" };
const taskPopulate = { path: "task", select: "title priority status dueDate progress estimatedHours" };
const createdByPopulate = { path: "createdBy", select: "name role" };

const getBifurcations = async (filter = {}) => {
    return TimelineBifurcation.find(filter)
        .populate(memberPopulate)
        .populate(taskPopulate)
        .populate(createdByPopulate)
        .sort({ startDate: 1, createdAt: 1 })
        .lean();
};

const getBifurcationById = async (id) => {
    return TimelineBifurcation.findById(id)
        .populate(memberPopulate)
        .populate(taskPopulate)
        .populate(createdByPopulate);
};

const createBifurcation = async (data) => {
    const created = await TimelineBifurcation.create(data);
    return TimelineBifurcation.findById(created._id)
        .populate(memberPopulate)
        .populate(taskPopulate)
        .populate(createdByPopulate)
        .lean();
};

const updateBifurcation = async (bifurcation) => {
    const updated = await TimelineBifurcation.findByIdAndUpdate(
        bifurcation._id,
        {
            task: bifurcation.task,
            member: bifurcation.member,
            title: bifurcation.title,
            notes: bifurcation.notes,
            startDate: bifurcation.startDate,
            endDate: bifurcation.endDate,
            plannedHours: bifurcation.plannedHours,
            status: bifurcation.status,
        },
        { new: true, runValidators: true }
    )
        .populate(memberPopulate)
        .populate(taskPopulate)
        .populate(createdByPopulate)
        .lean();

    return updated;
};

const deleteBifurcation = async (id) => {
    return TimelineBifurcation.findByIdAndDelete(id);
};

const getTimelineContextData = async (user, isManager) => {
    const taskFilter = isManager ? {} : { assignedTo: user._id };
    const memberFilter = isManager
        ? { role: { $in: ["member", "admin"] } }
        : { _id: user._id };

    const [tasks, members] = await Promise.all([
        Task.find(taskFilter)
            .select("title priority status dueDate progress estimatedHours assignedTo")
            .populate("assignedTo", "name email profilePicture")
            .sort({ dueDate: 1 })
            .lean(),
        User.find(memberFilter)
            .select("name email profilePicture role")
            .sort({ name: 1 })
            .lean(),
    ]);

    return { tasks, members };
};

export {
    getBifurcations,
    getBifurcationById,
    createBifurcation,
    updateBifurcation,
    deleteBifurcation,
    getTimelineContextData,
};
