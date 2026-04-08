"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import PageHeader from "../components/classes/PageHeader";
import ProgramStats from "../components/classes/ProgramStats";
import ProgramFilters from "../components/classes/ProgramFilters";
import ProgramsTable from "../components/classes/ProgramsTable";
import DeleteConfirmDialog from "../components/classes/DeleteConfirmDialog";
import TablePagination from "../components/classes/TablePagination";

export default function AdminProgramsPage() {
  const router = useRouter();

  // State
  const [programs, setPrograms] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterMediaType, setFilterMediaType] = useState("all");
  const [filterLanguage, setFilterLanguage] = useState("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [programToDelete, setProgramToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Statistics
  const [stats, setStats] = useState({
    total: 0,
    audio: 0,
    video: 0,
    published: 0,
    featured: 0,
  });

  // Load programs and categories
  useEffect(() => {
    loadPrograms();
    loadCategories();
  }, []);

  // Calculate stats when programs change
  useEffect(() => {
    if (programs.length > 0) {
      setStats({
        total: programs.length,
        audio: programs.filter((p) => p.media_type === "audio").length,
        video: programs.filter((p) => p.media_type === "video").length,
        published: programs.filter((p) => p.published_at !== null).length,
        featured: programs.filter((p) => p.featured).length,
      });
    }
  }, [programs]);

  const loadPrograms = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("programs")
        .select("*, profiles(full_name, email)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPrograms(data || []);
      setCurrentPage(1);
      toast.success("Programs loaded successfully");
    } catch (error) {
      console.error("Error loading programs:", error);
      toast.error("Failed to load programs");
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      console.log("[Admin Programs] Loading categories...");
      const { data, error } = await supabase
        .from("program_categories")
        .select("*")
        .order("name");

      if (error) {
        console.error("[Admin Programs] Error loading categories:", error);
        throw error;
      }
      
      console.log("[Admin Programs] Categories loaded:", data);
      setCategories(data || []);
      
      if (!data || data.length === 0) {
        toast.info("No categories found. Create categories first.");
      }
    } catch (error) {
      console.error("Error loading categories:", error);
      toast.error("Failed to load categories");
    }
  };

  const handleDelete = async () => {
    if (!programToDelete) return;

    try {
      setDeleting(true);
      const { error } = await supabase
        .from("programs")
        .delete()
        .eq("id", programToDelete.id);

      if (error) throw error;

      toast.success(`Program "${programToDelete.title}" deleted successfully`);
      setDeleteDialogOpen(false);
      setProgramToDelete(null);
      loadPrograms();
    } catch (error) {
      console.error("Error deleting program:", error);
      toast.error("Failed to delete program");
    } finally {
      setDeleting(false);
    }
  };

  const toggleFeatured = async (program) => {
    try {
      const { error } = await supabase
        .from("programs")
        .update({ featured: !program.featured })
        .eq("id", program.id);

      if (error) throw error;

      toast.success(
        program.featured
          ? "Removed from featured"
          : "Added to featured programs"
      );
      loadPrograms();
    } catch (error) {
      console.error("Error toggling featured:", error);
      toast.error("Failed to update featured status");
    }
  };

  const togglePublished = async (program) => {
    try {
      const { error } = await supabase
        .from("programs")
        .update({
          published_at: program.published_at ? null : new Date().toISOString(),
        })
        .eq("id", program.id);

      if (error) throw error;

      toast.success(
        program.published_at ? "Program unpublished" : "Program published"
      );
      loadPrograms();
    } catch (error) {
      console.error("Error toggling published:", error);
      toast.error("Failed to update publish status");
    }
  };

  // Filter programs
  const filteredPrograms = programs.filter((program) => {
    const matchesSearch =
      program.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      program.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      filterCategory === "all" || program.category === filterCategory;

    const matchesMediaType =
      filterMediaType === "all" || program.media_type === filterMediaType;

    const matchesLanguage =
      filterLanguage === "all" || program.language === filterLanguage;

    return (
      matchesSearch && matchesCategory && matchesMediaType && matchesLanguage
    );
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredPrograms.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentPrograms = filteredPrograms.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  // Handle page change
  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" }); // Scroll to top on page change
  };

  // Handle filter changes with page reset
  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleCategoryChange = (value) => {
    setFilterCategory(value);
    setCurrentPage(1);
  };

  const handleMediaTypeChange = (value) => {
    setFilterMediaType(value);
    setCurrentPage(1);
  };

  const handleLanguageChange = (value) => {
    setFilterLanguage(value);
    setCurrentPage(1);
  };

  const handleEdit = (programId) => {
    router.push(`/admin/programs/${programId}/edit`);
  };

  const handleDeleteClick = (program) => {
    setProgramToDelete(program);
    setDeleteDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className=" space-y-6">
      {/* Header */}
      <PageHeader onAddNew={() => router.push("/admin/programs/new")} />

      {/* Statistics */}
      <ProgramStats stats={stats} />

      {/* Filters */}
      <ProgramFilters
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        filterCategory={filterCategory}
        onCategoryChange={handleCategoryChange}
        filterMediaType={filterMediaType}
        onMediaTypeChange={handleMediaTypeChange}
        filterLanguage={filterLanguage}
        onLanguageChange={handleLanguageChange}
        categories={categories}
      />

      {/* Programs Table - Fixed props */}
      <ProgramsTable
        programs={currentPrograms}
        totalPrograms={programs.length}
        totalFilteredPrograms={filteredPrograms.length} // Add this
        currentPage={currentPage}
        itemsPerPage={itemsPerPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
        onToggleFeatured={toggleFeatured}
        onTogglePublished={togglePublished}
      />

      {/* Delete Dialog */}
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        program={programToDelete}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}