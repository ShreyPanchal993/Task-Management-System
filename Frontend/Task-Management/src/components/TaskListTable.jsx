import React from 'react'
import moment from 'moment';
import { getPriorityBadgeClass, getStatusBadgeClass } from '../utils/taskHelpers';

const TaskListTable = ({ tableData, onRowClick }) => {
    return (
        <div className="table-shell mt-4">
            <table className="min-w-full">
                <thead className="border-b soft-divider">
                    <tr className="text-left">
                        <th className="py-4 px-4 text-slate-700 dark:text-slate-300 font-semibold text-[12px] uppercase tracking-[0.18em]">Name</th>
                        <th className="py-4 px-4 text-slate-700 dark:text-slate-300 font-semibold text-[12px] uppercase tracking-[0.18em] hidden sm:table-cell">Project</th>
                        <th className="py-4 px-4 text-slate-700 dark:text-slate-300 font-semibold text-[12px] uppercase tracking-[0.18em]">Status</th>
                        <th className="py-4 px-4 text-slate-700 dark:text-slate-300 font-semibold text-[12px] uppercase tracking-[0.18em]">Priority</th>
                        <th className="py-4 px-4 text-slate-700 dark:text-slate-300 font-semibold text-[12px] uppercase tracking-[0.18em] hidden md:table-cell">Created On</th>
                    </tr>
                </thead>
                <tbody>
                    {tableData.length === 0 ? (
                        <tr>
                            <td colSpan={5} className="py-8 px-4 text-center text-sm text-slate-400">
                                No tasks to display.
                            </td>
                        </tr>
                    ) : (
                        tableData.map((task) => (
                            <tr
                                key={task._id}
                                onClick={onRowClick ? () => onRowClick(task) : undefined}
                                className={`border-t transition-colors ${onRowClick ? "cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40" : ""}`}
                                style={{ borderColor: "var(--border-soft)" }}
                            >
                                <td className="py-3.5 px-3 sm:px-4 text-slate-700 dark:text-slate-200 text-[13px] font-medium">
                                    <span className="line-clamp-1 block max-w-[130px] sm:max-w-xs md:max-w-none" title={task.title}>
                                        {task.title}
                                    </span>
                                    {task.status === "Blocked" && task.blockerReason && (
                                        <span className="line-clamp-1 text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                                            Blocked: {task.blockerReason}
                                        </span>
                                    )}
                                </td>
                                <td className="py-3.5 px-3 sm:px-4 hidden sm:table-cell">
                                    {task.project?.name ? (
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-primary/10 text-primary max-w-[160px] truncate">
                                            {task.project.name}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-slate-400">—</span>
                                    )}
                                </td>
                                <td className="py-3.5 px-3 sm:px-4">
                                    <span className={`px-2.5 py-1 text-[11px] sm:text-xs rounded-full inline-block font-semibold whitespace-nowrap ${getStatusBadgeClass(task.status)}`}>
                                        {task.status}
                                    </span>
                                </td>
                                <td className="py-3.5 px-3 sm:px-4">
                                    <span className={`px-2.5 py-1 text-[11px] sm:text-xs rounded-full inline-block font-semibold ${getPriorityBadgeClass(task.priority)}`}>
                                        {task.priority}
                                    </span>
                                </td>
                                <td className="py-3.5 px-3 sm:px-4 text-slate-700 dark:text-slate-300 text-[13px] text-nowrap hidden md:table-cell tabular-nums">
                                    {task.createdAt ? moment(task.createdAt).format('DD MMM YYYY') : 'N/A'}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default TaskListTable;
