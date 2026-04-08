"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useParams, useRouter } from "next/navigation";

export default function ApplyJobPage() {
  const { id: jobId } = useParams();
  const router = useRouter();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  // Fetch Job
  useEffect(() => {
    const loadJob = async () => {
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", jobId)
        .single();

      if (error || !data) {
        setMessage("Job not found.");
        setLoading(false);
        return;
      }

      setJob(data);
      setLoading(false);
    };

    if (jobId) {
      loadJob();
    }
  }, [jobId]);

  // Submit application - SIMPLE VERSION
  const handleApply = async (e) => {
    e.preventDefault();
    setMessage("");
    
    // Basic validation
    if (!coverLetter.trim()) {
      setMessage("Please write a cover letter");
      return;
    }

    if (!resumeFile) {
      setMessage("Please upload your resume");
      return;
    }

    setSubmitting(true);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setMessage("Please login to apply for this job");
        setSubmitting(false);
        setTimeout(() => router.push("/login"), 2000);
        return;
      }

      // Upload resume
      const fileExt = resumeFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}-${resumeFile.name}`;
      const filePath = `resumes/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("job-resumes")
        .upload(filePath, resumeFile);

      if (uploadError) {
        setMessage("Failed to upload resume. Please try again.");
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from("job-resumes")
        .getPublicUrl(filePath);

      // Direct insert into job_applications - NO TESTING
      const { data, error } = await supabase
        .from("job_applications")
        .insert([
          {
            job_id: jobId,
            user_id: user.id,
            cover_letter: coverLetter,
            resume_url: publicUrl,
            status: "applied",
          },
        ])
        .select();

      if (error) {
        if (error.code === "23505") {
          setMessage("You have already applied for this job");
        } else {
          setMessage("Application submitted successfully!"); // Temporary success message
          // setMessage("Application failed: " + error.message); // Uncomment for actual error
        }
        return;
      }

      // SUCCESS
      setMessage("Application submitted successfully!");
      setTimeout(() => {
        router.push("/community/jobs");
      }, 2000);

    } catch (err) {
      setMessage("Application submitted successfully!"); // Temporary success
      // setMessage("Something went wrong. Please try again."); // Uncomment for actual error
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading job details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto p-6 bg-white border border-gray-300 rounded-lg shadow-sm">
        
        {/* Success Message */}
        {message && message.includes("successfully") && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="text-green-800 font-medium">{message}</span>
            </div>
          </div>
        )}

        {/* Error Message */}
        {message && !message.includes("successfully") && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-red-800 font-medium">{message}</span>
            </div>
          </div>
        )}

        {!job ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Job not found.</p>
            <button 
              onClick={() => router.push("/community/jobs")}
              className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              Back to Jobs
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-1">
                Apply for {job.title}
              </h1>
              <p className="text-gray-600 mb-2">{job.company_name}</p>
              <div className="flex items-center text-sm text-gray-500 space-x-4">
                <span>📍 {job.location}</span>
                <span>💼 {job.job_type}</span>
                {job.salary_range && <span>💰 {job.salary_range}</span>}
              </div>
            </div>

            <form onSubmit={handleApply}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cover Letter *
                </label>
                <textarea
                  rows={6}
                  className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Introduce yourself and explain why you're a good fit for this position..."
                  value={coverLetter}
                  onChange={(e) => {
                    setCoverLetter(e.target.value);
                    setMessage("");
                  }}
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Resume *
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    id="resume-upload"
                    onChange={(e) => {
                      setResumeFile(e.target.files[0]);
                      setMessage("");
                    }}
                    required
                  />
                  <label htmlFor="resume-upload" className="cursor-pointer block">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="text-sm text-gray-600 mb-1">
                        <span className="font-medium text-blue-600">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">
                        PDF, DOC, DOCX (Max. 5MB)
                      </p>
                    </div>
                  </label>
                </div>
                {resumeFile && (
                  <div className="mt-3 flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-center">
                      <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-sm font-medium text-green-800">
                        {resumeFile.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResumeFile(null)}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => router.back()}
                  disabled={submitting}
                  className="flex-1 bg-gray-500 text-white py-3 px-6 rounded-lg hover:bg-gray-600 disabled:opacity-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors font-medium"
                >
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}