"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { FiBriefcase, FiLayers, FiBookOpen } from "react-icons/fi"; // ✅ Icons

const Createcommunitypage = () => {
  return (
    <>
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 mt-14">
        <div className="p-6 w-full max-w-5xl">
          <h1 className="text-2xl font-bold mb-6 text-center">
            Create a Sheconomy Community Page
          </h1>
          <p className="text-center mb-6">
            Connect with clients, employees, and the Sheconomy community. To get
            started, choose a page type.
          </p>

          {/* Page Types */}
          <div className="flex flex-wrap justify-center gap-6">
            {/* Company */}
            <div className="bg-gray-50 border border-gray-300 rounded-lg p-6 text-center max-w-xs shadow hover:shadow-lg transition">
              <FiBriefcase className="text-blue-600 w-12 h-12 mx-auto mb-4" />
              <h2 className="text-lg font-semibold mb-2">Company</h2>
              <p className="text-sm mb-4">Small, medium, and large businesses</p>
              <Link href="/company/setup/new" className="text-blue-500 hover:underline">
                Create Company Page
              </Link>
            </div>

            {/* Showcase Page */}
            <div className="bg-gray-50 border border-gray-300 rounded-lg p-6 text-center max-w-xs shadow hover:shadow-lg transition">
              <FiLayers className="text-green-600 w-12 h-12 mx-auto mb-4" />
              <h2 className="text-lg font-semibold mb-2">Showcase Page</h2>
              <p className="text-sm mb-4">
                Sub-pages associated with an existing page
              </p>
              <Link href="/showcase/setup/new" className="text-blue-500 hover:underline">
                Create Showcase Page
              </Link>
            </div>

            {/* Educational Institution */}
            <div className="bg-gray-50 border border-gray-300 rounded-lg p-6 text-center max-w-xs shadow hover:shadow-lg transition">
              <FiBookOpen className="text-purple-600 w-12 h-12 mx-auto mb-4" />
              <h2 className="text-lg font-semibold mb-2">
                Educational Institution
              </h2>
              <p className="text-sm mb-4">Schools and universities</p>
              <Link
                href="/education/setup/new"
                className="text-blue-500 hover:underline"
              >
                Create Educational Institution Page
              </Link>
            </div>
          </div>

          {/* Bottom Images */}
          <div className="relative mt-10 flex justify-center">
            <Image
              src="https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/businesspage/(21)%20LinkedIn%20-%20Google%20Chrome%2020-09-2025%2014_52_34.jpg"
              alt="Sheconomy Preview"
              width={600}
              height={400}
              className="relative z-10 rounded-lg shadow-lg"
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default Createcommunitypage;
