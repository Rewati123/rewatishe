"use client";
import Header from "@/components/header";

const CommerceLayout = ({ children }) => {
  return (
    <>
      <Header />
      {children}
    </>
  );
};

export default CommerceLayout;
