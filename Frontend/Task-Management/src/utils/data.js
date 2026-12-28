import {
    LuLayoutDashboard,
    LuUsers,
    LuCalendarRange,
    LuFolderKanban,
    LuLogOut,
} from "react-icons/lu";  

export const SIDE_MENU_DATA = [
    {
        id:"01",
        label:"Dashboard",
        icon: LuLayoutDashboard,
        path: "/admin/dashboard"
    },
    {
        id:"02",
        label:"Projects",
        icon: LuFolderKanban,
        path: "/admin/projects"
    },
    {
        id:"03",
        label:"Timeline",
        icon: LuCalendarRange,
        path: "/timeline"
    },
    {
        id:"04",
        label:"Team Members",
        icon: LuUsers,
        path: "/admin/users"
    },
    {
        id:"05",
        label:"Logout",
        icon: LuLogOut,
        path: "logout"
    }
];

export const SIDE_MENU_USER_DATA = [
    {
        id: "01",
        label:"Dashboard",
        icon: LuLayoutDashboard,
        path: "/user/dashboard"
    },
    {
        id: "02",
        label:"My Projects",
        icon: LuFolderKanban,
        path: "/user/projects"
    },
    {
        id: "03",
        label:"Timeline",
        icon: LuCalendarRange,
        path: "/timeline"
    },
    {
        id: "04",
        label: "Logout",
        icon: LuLogOut,
        path: "logout"
    }
];

export const PRIORITY_DATA = [
    { label: "Low", value: "Low" },
    { label: "Medium", value: "Medium" },
    { label: "High", value: "High" },
];

export const STATUS_DATA = [
    { label: "Pending", value: "Pending" },
    { label: "In Progress", value: "In Progress" },
    { label: "Blocked", value: "Blocked" },
    { label: "Completed", value: "Completed" },
];
