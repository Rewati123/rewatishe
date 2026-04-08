"use client";

import { useState } from "react";
import SideNavbar from './components/SideNavbar';
import AdminHeader from './components/AdminHeader';
import useSidebarStore from '../../stores/useSidebarStore';

const AdminLayout = ({ children }) => {
    // const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const { isSidebarCollapsed, setIsSidebarCollapsed, toggleSidebar } = useSidebarStore();

    const handleToggleSidebar = () => {
        setIsSidebarCollapsed(!isSidebarCollapsed);
    };

    return (
        <>
            <AdminHeader 
                onToggleSidebar={handleToggleSidebar}
                isSidebarCollapsed={isSidebarCollapsed}
            />
            <div className="flex">
                <SideNavbar 
                    isCollapsed={isSidebarCollapsed}
                    setIsCollapsed={setIsSidebarCollapsed}
                />
                {/* Dynamically adjust margin based on sidebar state */}
                <main 
                    className={`flex-1 transition-all duration-300 ${
                        isSidebarCollapsed ? 'md:ml-[80px]' : 'md:ml-64'
                    }`}
                    
                >
                    <div className="p-4 sm:p-6">
                        {children}
                    </div>
                </main>
            </div>
        </>
    );
};

// Note: Since this is now a client component, you'll need to move metadata to a separate layout.js file
// or handle it differently. Here's a suggested approach:

export default AdminLayout;