"use client";

import { useEffect } from "react";
import clarity from "@microsoft/clarity";

export default function ClarityProvider() {
  useEffect(() => {
    clarity.init("vgpk0whxnd");
    clarity.event("test_event");
  }, []);

  return null;
}
