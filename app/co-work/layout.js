/**
 * Co-work layout – Full screen, no header/footer.
 */

"use client";

import { useLayout } from "@/components/layout/LayoutProvider";

export default function CoWorkLayout({ children }) {
  const layout = useLayout();

  return <div className="">{children}</div>;
}
