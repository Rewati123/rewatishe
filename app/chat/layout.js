"use client";

import { usePathname } from "next/navigation";
import SectionHeader from "@/components/layout/SectionHeader";

const ChatLayout = ({ children }) => {
  const pathname = usePathname();

  // Check if this is a sub-page of chat (e.g., /chat/conversation)
  const pathSegments = pathname.split("/").filter(Boolean);
  const isSubPage = pathSegments.length > 1;

  return (
    <>
      {/* {!isSubPage && <SectionHeader />} */}
      {children}
    </>
  );
};

export default ChatLayout;
