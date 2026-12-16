import mongoose from "mongoose";

const timelineBifurcationSchema = new mongoose.Schema(
    {
        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            required: true,
        },
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 160,
        },
        notes: {
            type: String,
            default: "",
            trim: true,
            maxlength: 500,
        },
        startDate: {
            type: Date,
            required: true,
        },
        endDate: {
            type: Date,
            required: true,
        },
        plannedHours: {
            type: Number,
            min: 0.5,
            max: 100,
            default: 2,
        },
        status: {
            type: String,
            enum: ["Planned", "In Progress", "Blocked", "Done"],
            default: "Planned",
        },
    },
    {
        timestamps: true,
    }
);

timelineBifurcationSchema.index({ member: 1, startDate: 1 });
timelineBifurcationSchema.index({ task: 1, member: 1 });
timelineBifurcationSchema.index({ startDate: 1, endDate: 1 });

const TimelineBifurcation = mongoose.model("TimelineBifurcation", timelineBifurcationSchema);

export default TimelineBifurcation;
