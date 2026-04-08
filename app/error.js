"use client";
import React, { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function GlobalError({ error, reset }) {
  const router = useRouter();

  useEffect(() => {
    const msg = error?.message || "";
    if (/Failed to fetch/i.test(msg) || /ChunkLoadError|Loading chunk/i.test(msg)) {
      router.replace("/");
    }
  }, [error, router]);

  return (
    <div className="min-h-screen flex flex-col w-screen pb-16 xl:pb-0 bg-background text-foreground transition-colors duration-300">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-4 bg-white rounded-lg p-8 shadow-lg">
          <h1 className="text-xl font-semibold text-gray-900">Something went wrong</h1>
          <p className="text-sm text-gray-600 break-words">
            {error?.message || "An unexpected error occurred."}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="px-4 py-2 rounded bg-brand text-white hover:bg-brand-600"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="px-4 py-2 rounded border border-gray-300 hover:bg-gray-50"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="px-4 py-2 rounded border border-gray-300 hover:bg-gray-50"
            >
              Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
