import Link from "next/link";

export default function BlogNotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl mb-4">📄</p>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Post Not Found</h1>
      <p className="text-gray-500 mb-6 max-w-md">
        The blog post you&apos;re looking for doesn&apos;t exist, may have been
        removed, or the URL is incorrect.
      </p>
      <Link
        href="/blogs"
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white font-medium hover:shadow-lg transition-all"
      >
        ← Back to Blog
      </Link>
    </div>
  );
}
