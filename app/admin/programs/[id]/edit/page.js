"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

import BasicInfoSection from "../../../components/classes/BasicInfoSection";
import MediaUploadSection from "../../../components/classes/MediaUploadSection";
import ProgramSettings from "../../../components/classes/ProgramSettings";
import FormActions from "../../../components/classes/FormActions";
import SEOSection from "../../../components/classes/SEOSection";

export default function ProgramFormPage() {
  const router = useRouter();
  const params = useParams();
  const programId = params?.id;
  const isEdit = programId && programId !== "new" && programId !== "undefined";

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration: "",
    category: "",
    language: "en",
    media_type: "audio",
    featured: false,
    published_at: null,
    tags: [],
    // SEO fields (optional - auto-generated if empty)
    seo_title: "",
    seo_description: "",
    seo_keywords: [],
    seo_slug: "",
    meta_title: "",
    meta_description: "",
    open_graph_title: "",
    open_graph_description: "",
    open_graph_image: "",
    twitter_card_type: "summary_large_image",
    twitter_title: "",
    twitter_description: "",
    twitter_image: "",
    canonical_url: "",
    robots_index: true,
    robots_follow: true,
    seo_priority: 0.5,
  });

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState({
    image: false,
    audio: false,
    video: false,
  });
  const [files, setFiles] = useState({
    image: null,
    audio: null,
    video: null,
  });
  const [previews, setPreviews] = useState({
    image: null,
    audio: null,
    video: null,
  });
  const [seoFiles, setSeoFiles] = useState({
    og_image: null,
    twitter_image: null,
  });
  const [seoPreviews, setSeoPreviews] = useState({
    og_image: null,
    twitter_image: null,
  });

  useEffect(() => {
    loadCategories();
    if (isEdit && programId) {
      loadProgram();
    }
  }, [programId, isEdit]);

  const loadCategories = async () => {
    try {
      console.log("[Program Form] Loading categories...");
      const { data, error } = await supabase
        .from("program_categories")
        .select("*")
        .order("name");

      if (error) {
        console.error("[Program Form] Error loading categories:", error);
        throw error;
      }
      
      console.log("[Program Form] Categories loaded:", data);
      setCategories(data || []);
      
      if (!data || data.length === 0) {
        toast.warning("No categories found. Please create categories first.", {
          action: {
            label: "Create Categories",
            onClick: () => window.open("/admin/programs/categories", "_blank"),
          },
        });
      }
    } catch (error) {
      console.error("Error loading categories:", error);
      toast.error("Failed to load categories");
    }
  };

  const loadProgram = async () => {
    if (!programId || programId === "new") {
      console.log("Skipping load - creating new program");
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("programs")
        .select("*")
        .eq("id", programId)
        .single();

      if (error) throw error;

      setFormData({
        title: data.title || "",
        description: data.description || "",
        duration: data.duration || "",
        category: data.category || "",
        language: data.language || "en",
        media_type: data.media_type || "audio",
        featured: data.featured || false,
        published_at: data.published_at,
        tags: data.tags || [], // SEO fields
        seo_title: data.seo_title || "",
        seo_description: data.seo_description || "",
        seo_keywords: data.seo_keywords || [],
        seo_slug: data.seo_slug || "",
        meta_title: data.meta_title || "",
        meta_description: data.meta_description || "",
        open_graph_title: data.open_graph_title || "",
        open_graph_description: data.open_graph_description || "",
        open_graph_image: data.open_graph_image || "",
        twitter_card_type: data.twitter_card_type || "summary_large_image",
        twitter_title: data.twitter_title || "",
        twitter_description: data.twitter_description || "",
        twitter_image: data.twitter_image || "",
        canonical_url: data.canonical_url || "",
        robots_index: data.robots_index ?? true,
        robots_follow: data.robots_follow ?? true,
        seo_priority: data.seo_priority || 0.5,
      });

      setPreviews({
        image: data.image_url,
        audio: data.audio_url,
        video: data.video_url,
      });

      setSeoPreviews({
        og_image: data.open_graph_image,
        twitter_image: data.twitter_image,
      });

      toast.success("Program loaded");
    } catch (error) {
      console.error("Error loading program:", error);
      toast.error("Failed to load program");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (type, event) => {
    const file = event.target.files[0];
    if (file) {
      setFiles({ ...files, [type]: file });
      if (type === "image") {
        setPreviews({ ...previews, [type]: URL.createObjectURL(file) });
      }
    }
  };

  const handleFileRemove = (type) => {
    setFiles({ ...files, [type]: null });
    if (!isEdit) {
      setPreviews({ ...previews, [type]: null });
    }
  };

  const handleSeoFileChange = (type, event) => {
    const file = event.target.files[0];
    if (file) {
      setSeoFiles({ ...seoFiles, [type]: file });
      setSeoPreviews({ ...seoPreviews, [type]: URL.createObjectURL(file) });
    }
  };

  const handleSeoFileRemove = (type) => {
    setSeoFiles({ ...seoFiles, [type]: null });
    if (!isEdit) {
      setSeoPreviews({ ...seoPreviews, [type]: null });
    } else {
      // Clear the URL from formData
      const fieldName =
        type === "og_image" ? "open_graph_image" : "twitter_image";
      setFormData({ ...formData, [fieldName]: null });
      setSeoPreviews({ ...seoPreviews, [type]: null });
    }
  };

  const uploadFile = async (file, bucket, folder) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${folder}/${Date.now()}-${Math.random()
      .toString(36)
      .substring(7)}.${fileExt}`;

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file);

    if (error) throw error;

    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(fileName);

    return publicUrl;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.title.trim()) {
      toast.error("Please enter a title");
      return;
    }
    if (!formData.description.trim()) {
      toast.error("Please enter a description");
      return;
    }
    if (!formData.category) {
      toast.error("Please select a category");
      return;
    }
    if (!formData.duration.trim()) {
      toast.error("Please enter duration");
      return;
    }

    try {
      setLoading(true);

      // Upload files if new ones are selected
      let imageUrl = previews.image;
      let audioUrl = previews.audio;
      let videoUrl = previews.video;

      if (files.image) {
        setUploading({ ...uploading, image: true });
        imageUrl = await uploadFile(
          files.image,
          "program-images",
          "thumbnails",
        );
        setUploading({ ...uploading, image: false });
        toast.success("Image uploaded");
      }

      if (files.audio && formData.media_type === "audio") {
        setUploading({ ...uploading, audio: true });
        audioUrl = await uploadFile(files.audio, "program-media", "audio");
        setUploading({ ...uploading, audio: false });
        toast.success("Audio uploaded");
      }

      if (files.video && formData.media_type === "video") {
        setUploading({ ...uploading, video: true });
        videoUrl = await uploadFile(files.video, "program-media", "videos");
        setUploading({ ...uploading, video: false });
        toast.success("Video uploaded");
      }

      // Upload SEO images if new ones are selected
      let ogImageUrl = formData.open_graph_image || seoPreviews.og_image;
      let twitterImageUrl = formData.twitter_image || seoPreviews.twitter_image;

      if (seoFiles.og_image) {
        toast.info("Uploading OG image...");
        ogImageUrl = await uploadFile(
          seoFiles.og_image,
          "program-images",
          "og-images",
        );
        toast.success("OG image uploaded");
      }

      if (seoFiles.twitter_image) {
        toast.info("Uploading Twitter image...");
        twitterImageUrl = await uploadFile(
          seoFiles.twitter_image,
          "program-images",
          "twitter-images",
        );
        toast.success("Twitter image uploaded");
      }

      // Prepare data
      const programData = {
        ...formData,
        image_url: imageUrl,
        audio_url: formData.media_type === "audio" ? audioUrl : null,
        video_url: formData.media_type === "video" ? videoUrl : null,
        open_graph_image: ogImageUrl,
        twitter_image: twitterImageUrl,
      };

      if (isEdit) {
        const { error } = await supabase
          .from("programs")
          .update(programData)
          .eq("id", params.id);

        if (error) throw error;
        toast.success("Program updated successfully");
      } else {
        const { error } = await supabase.from("programs").insert(programData);

        if (error) throw error;
        toast.success("Program created successfully");
      }

      router.push("/admin/programs");
    } catch (error) {
      console.error("Error saving program:", error);
      toast.error(`Failed to ${isEdit ? "update" : "create"} program`);
    } finally {
      setLoading(false);
      setUploading({ image: false, audio: false, video: false });
    }
  };

  if (loading && isEdit && programId) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {isEdit ? "Edit Program" : "Create New Program"}
          </h1>
          <p className="text-gray-600 mt-1">
            {isEdit
              ? "Update program details and media"
              : "Add a new audio or video program"}
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <BasicInfoSection
          formData={formData}
          onChange={setFormData}
          categories={categories}
        />

        <MediaUploadSection
          mediaType={formData.media_type}
          files={files}
          previews={previews}
          uploading={uploading}
          onFileChange={handleFileChange}
          onFileRemove={handleFileRemove}
        />

        <ProgramSettings formData={formData} onChange={setFormData} />

        <SEOSection
          formData={formData}
          onChange={setFormData}
          seoFiles={seoFiles}
          seoPreviews={seoPreviews}
          onSeoFileChange={handleSeoFileChange}
          onSeoFileRemove={handleSeoFileRemove}
        />

        <FormActions
          isEdit={isEdit}
          loading={loading}
          uploading={uploading}
          onCancel={() => router.back()}
          onSubmit={handleSubmit}
        />
      </form>
    </div>
  );
}
