/*
 * @deprecated Use components/conditional-header/ConditionalHeader.jsx instead
 */

// "use client";

// import { usePathname } from "next/navigation";
// import Header from "./header";
// import HeaderWithBack from "./header-with-back";

// export default function ConditionalHeader() {
//   const pathname = usePathname();

//   const navigationPages = [
//     "/shepay",
//     "/commerce",
//     "/community",
//     "/curate-shop",
//     "/chat",
//     "/radio",
//   ];

//   const shouldShowBackHeader = navigationPages.some(
//     (page) => pathname === page || pathname.startsWith(page + "/")
//   );

//   return shouldShowBackHeader ? <HeaderWithBack /> : <Header />;
// }
