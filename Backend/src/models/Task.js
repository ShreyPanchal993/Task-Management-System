import mongoose from "mongoose";

const todoSchema = new mongoose.Schema(
    {
        text: {
            type: String,
            required: true
        },
        completed: {
            type: Boolean,
            default: false
        },
    }
);

const activityLogSchema = new mongoose.Schema(
    {
        action: {
            type: String,
            enum: [
                "created",
                "updated",
                "status_changed",
                "checklist_updated",
                "blocked",
                "unblocked",
                "completed",
            ],
            required: true,
        },
        message: {
            type: String,
            required: true,
            maxlength: 300,
        },
        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false }
);

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true
        },
        description: {
            type: String
        },
        priority: {
            type: String, 
            enum: ["Low", "Medium", "High"],
            default: "Medium"
        },
        status: {
            type: String,
            enum: ["Pending", "In Progress", "Blocked", "Completed"],
            default: "Pending"
        },
        startDate: {
            type: Date,
            default: null
        },
        dueDate: {
            type: Date,
            required: true
        },
        estimatedHours: {
            type: Number,
            min: 0.5,
            max: 500,
            default: null
        },
        blockerReason: {
            type: String,
            default: "",
            maxlength: 500
        },
        blockedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        blockedAt: {
            type: Date,
            default: null
        },
        lastActivityAt: {
            type: Date,
            default: Date.now
        },
        dueReminderSentAt: {
            type: Date,
            default: null
        },
        assignedTo: [
            {
                type: mongoose.Schema.Types.ObjectId, ref: "User"
            }
        ],
        createdBy: {
            type: mongoose.Schema.Types.ObjectId, ref: "User"
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            default: null,
            index: true,
        },
        attachments: [
            {
                type: String
            }
        ],
        todoChecklist: [
            todoSchema
        ],
        activityLog: [
            activityLogSchema
        ],
        progress: {
            type: Number,
            default: 0
        },
    },
    {
        timestamps: true
    },
);

taskSchema.index({ assignedTo: 1 });
taskSchema.index({ status: 1 });
taskSchema.index({ priority: 1 });
taskSchema.index({ createdAt: -1 });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ status: 1, dueDate: 1 });
taskSchema.index({ status: 1, lastActivityAt: 1 });
taskSchema.index({ status: 1, dueReminderSentAt: 1, dueDate: 1 });

const Task = mongoose.model('Task', taskSchema);

export default Task;
