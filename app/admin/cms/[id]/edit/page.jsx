"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import ContentForm from "../../../components/cms/ContentForm";
import useCmsStore from "@/stores/cms-store";

export default function EditContentPage() {
  const { id } = useParams();
  const { categories, tags, mediaItems, fetchCategories, fetchTags, fetchMedia } = useCmsStore();

  useEffect(() => {
    fetchCategories();
    fetchTags();
    fetchMedia();
  }, []);

  return (
    <div className="p-4 md:p-6">
      <ContentForm
        contentId={id}
        categories={categories}
        availableTags={tags}
        mediaItems={mediaItems}
        onRefreshMedia={fetchMedia}
      />
    </div>
  );
}
