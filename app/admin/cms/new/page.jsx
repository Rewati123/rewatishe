"use client";

import { useEffect } from "react";
import ContentForm from "../../components/cms/ContentForm";
import useCmsStore from "@/stores/cms-store";

export default function NewContentPage() {
  const { categories, tags, mediaItems, fetchCategories, fetchTags, fetchMedia } = useCmsStore();

  useEffect(() => {
    fetchCategories();
    fetchTags();
    fetchMedia();
  }, []);

  return (
    <div className="p-4 md:p-6">
      <ContentForm
        categories={categories}
        availableTags={tags}
        mediaItems={mediaItems}
        onRefreshMedia={fetchMedia}
      />
    </div>
  );
}
