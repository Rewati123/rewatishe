// components/community/PostContent.jsx
export default function PostContent({ post }) {
  return (
    <div className="prose max-w-none">
      {/* Post text content */}
      <p className="whitespace-pre-wrap text-gray-800 leading-relaxed">
        {post.content}
      </p>

      {/* Media gallery */}
      {post.media_urls && post.media_urls.length > 0 && (
        <div className="mt-4 grid gap-2 grid-cols-1 md:grid-cols-2">
          {post.media_urls.map((url, index) => (
            <div key={index} className="rounded-lg overflow-hidden">
              {url.match(/\.(mp4|webm|ogg)$/i) ? (
                <video
                  src={url}
                  controls
                  className="w-full h-auto"
                  poster={post.image_urls?.[0]}
                />
              ) : (
                <img
                  src={url}
                  alt={`Post media ${index + 1}`}
                  className="w-full h-auto object-cover"
                  loading="lazy"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Video URLs */}
      {post.video_urls && post.video_urls.length > 0 && (
        <div className="mt-4">
          {post.video_urls.map((url, index) => (
            <video
              key={index}
              src={url}
              controls
              className="w-full rounded-lg"
              poster={post.image_urls?.[0]}
            />
          ))}
        </div>
      )}

      {/* Link preview */}
      {post.link_preview_data && (
        <a
          href={post.link_preview_data.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block mt-4 p-4 border rounded-lg hover:bg-gray-50 transition"
        >
          <div className="flex items-center">
            {post.link_preview_data.image && (
              <img
                src={post.link_preview_data.image}
                alt=""
                className="w-16 h-16 object-cover rounded"
              />
            )}
            <div className="ml-4">
              <h3 className="font-semibold">{post.link_preview_data.title}</h3>
              <p className="text-sm text-gray-600">
                {post.link_preview_data.description}
              </p>
              <span className="text-xs text-gray-400">
                {post.link_preview_data.domain}
              </span>
            </div>
          </div>
        </a>
      )}

      {/* Tags */}
      {post.tags && post.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {post.tags.map((tag, index) => (
            <span
              key={index}
              className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}