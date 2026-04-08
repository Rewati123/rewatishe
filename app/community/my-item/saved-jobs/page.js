"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  MoreVertical,
  Send,
  LinkIcon,
  Bookmark,
  XCircle,
} from "lucide-react";

export default function JobsPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("saved");
  const [savedJobs, setSavedJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [dismissedJobs, setDismissedJobs] = useState([]);

  const [menuOpenId, setMenuOpenId] = useState(null);

  const stats = {
    jobs: 0,
    learning: 12,
    savedPosts: 43,
  };

  useEffect(() => {
    setSavedJobs([]);
    setAppliedJobs([
      {
        id: 1,
        title: "Frontend Developer",
        company: "Google",
      },
      {
        id: 2,
        title: "React Engineer",
        company: "Adobe",
      },
      {
        id: 3,
        title: "UI Developer",
        company: "Microsoft",
      },
    ]);

    setDismissedJobs([]);
  }, []);

  const renderEmptyState = () => (
    <div className="text-center py-12">
      <img
        src="/mnt/data/9b5d3362-7762-4d16-b8b6-dcda88c7c09b.png"
        alt="empty"
        className="w-60 mx-auto mb-6"
      />

      <h3 className="text-xl font-semibold text-gray-900">
        No recent job activity
      </h3>
      <p className="text-gray-600 mt-1 mb-4">
        Discover and track opportunities here.
      </p>

      <button
        onClick={() => router.push("/community/jobs")}
        className="border border-blue-600 text-blue-700 hover:bg-blue-50 px-6 py-2 rounded-full font-medium"
      >
        Search for jobs
      </button>
    </div>
  );

  const renderJobs = (jobs) => {
    if (!jobs || jobs.length === 0) return renderEmptyState();

    return (
      <div className="space-y-4">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="bg-white border rounded-lg p-4 shadow-sm hover:shadow transition relative"
          >
            {/* TOP ROW */}
            <div className="flex justify-between items-start">
              <div>
                <h2 className="font-semibold text-lg">{job.title}</h2>
                <p className="text-gray-600">{job.company}</p>
              </div>

              {/* 3 DOT MENU */}
              <div className="relative">
                <button
                  onClick={() =>
                    setMenuOpenId(menuOpenId === job.id ? null : job.id)
                  }
                  className="p-1 hover:bg-gray-100 rounded-full"
                >
                  <MoreVertical size={20} />
                </button>

                {/* MENU DROPDOWN */}
                {menuOpenId === job.id && (
                  <div className="absolute top-7 right-0 bg-white border rounded-lg shadow-md w-48 z-20">
                   

                  

                    <button className="flex items-center gap-2 w-full px-4 py-2 hover:bg-gray-100">
                      <Send size={18} />
                      Send in a message
                    </button>

                    <button className="flex items-center gap-2 w-full px-4 py-2 hover:bg-gray-100">
                      <LinkIcon size={18} />
                      Copy link
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 flex gap-6 flex-col md:flex-row">

      {/* LEFT SIDEBAR */}
      <div className="w-full md:w-64 bg-white border rounded-lg py-4 h-fit order-2 md:order-1">

        <h3 className="px-4 pb-3 text-gray-700 font-semibold">
          📑 My items
        </h3>

        <button className="w-full text-left px-4 py-3 hover:bg-gray-100 flex justify-between border-l-4 border-blue-600">
          <span className="text-blue-700 font-medium">My jobs</span>
          <span className="text-gray-600">{stats.jobs}</span>
        </button>

        <button className="w-full text-left px-4 py-3 hover:bg-gray-100 flex justify-between">
          <span className="text-gray-700">My learning</span>
          <span className="text-gray-600">{stats.learning}</span>
        </button>

        <button className="w-full text-left px-4 py-3 hover:bg-gray-100 flex justify-between">
          <span className="text-gray-700">Saved posts</span>
          <span className="text-gray-600">{stats.savedPosts}</span>
        </button>

      </div>

      {/* RIGHT SECTION */}
      <div className="flex-1 order-1 md:order-2">

        <div className="bg-white rounded-lg border p-4 shadow-sm mb-4">
          <h1 className="text-xl font-semibold text-gray-900">My jobs</h1>

          {/* TABS */}
          <div className="flex gap-4 mt-4 border-b overflow-x-auto no-scrollbar">
            {["saved","In Progress", "applied", "dismissed"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-2 capitalize font-medium whitespace-nowrap ${
                  activeTab === tab
                    ? "text-blue-700 border-b-2 border-blue-700"
                    : "text-gray-600"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg border p-4 shadow-sm">
          {activeTab === "saved" && renderJobs(savedJobs)}
          {activeTab === "In Progress" && renderJobs(appliedJobs)}
          {activeTab === "applied" && renderJobs(appliedJobs)}
          {activeTab === "dismissed" && renderJobs(dismissedJobs)}
        </div>

      </div>

    </div>
  );
}
