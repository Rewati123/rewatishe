"use client";

import React, { useEffect, useState } from "react";
import { DataTable } from "../components/DataTable";
import PageTitle from "../components/PageTitle";
import { Button } from "../components/ui/button";
import CategoryDialog from "../components/categories/CategoryDialog";
import EditCategoryDialog from "../components/categories/EditCategoryDialog"; // ✅ NEW
import { useRouter } from "next/navigation";
import { Pencil, Eye } from "lucide-react";

export default function Categories() {
  const [data, setData] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [openModal, setOpenModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // ✅ NEW: edit modal state
  const [editModal, setEditModal] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

  const fetchCategories = async (pageNumber = page) => {
    const res = await fetch(
      `/api/admin/categories?page=${pageNumber}&limit=10`
    );
    const json = await res.json();

    setData(json.data || []);
    setTotalPages(json.totalPages || 1);
  };

  useEffect(() => {
    fetchCategories(page);
  }, [page]);

  const handleAddCategory = async (formData) => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!res.ok) {
        throw new Error("Failed to create category");
      }
      // 🔥 Reload table data
      await fetchCategories(page);
      setOpenModal(false);
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // ✅ NEW: open edit modal with selected row
  const handleEditClick = (category) => {
    setEditCategory(category);
    setEditModal(true);
  };

  // ✅ NEW: submit edit
 const handleEditCategory = async (formData) => {
  try {
    setEditLoading(true);
    const res = await fetch("/api/admin/categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category_id: editCategory.category_id, // ✅ pass ID in body
        ...formData,
      }),
    });
    if (!res.ok) throw new Error("Failed to update category");
    await fetchCategories(page);
    setEditModal(false);
    setEditCategory(null);
  } catch (err) {
    console.error(err);
    alert("Something went wrong");
  } finally {
    setEditLoading(false);
  }
};

  const columns = [
    {
      accessorKey: "category_image_url",
      header: "Image",
      cell: ({ row }) => (
        <img
          src={row.getValue("category_image_url")}
          alt="category"
          className="h-10 w-10 rounded object-cover"
        />
      )
    },
    {
      accessorKey: "category",
      header: "Category"
    },
    {
      accessorKey: "seo_name",
      header: "SEO Name"
    },
    {
      accessorKey: "parent_id",
      header: "Parent ID"
    },
    {
      accessorKey: "meta_description",
      header: "Meta Description",
      cell: ({ row }) => (
        <span className="line-clamp-2">
          {row.getValue("meta_description") || "-"}
        </span>
      )
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <span className="line-clamp-2">
          {row.getValue("description") || "-"}
        </span>
      )
    },
    {
      accessorKey: "category_id",
      header: "Category ID"
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const category = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button 
              size="sm" 
              variant="outline"
              onClick={() =>
                router.push(`/admin/categories/${category.category_id}`)
              }
            >
              <Eye className="h-4 w-4 mr-1" />
              View
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => handleEditClick(category)}
            >
              <Pencil className="h-4 w-4 mr-1" />
              Edit
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="flex flex-col gap-5 w-full">
      <div className="flex justify-between items-center">
        <PageTitle title="Categories" />
        <Button onClick={() => setOpenModal(true)}>Add Category</Button>
      </div>

      <DataTable columns={columns} data={data} />

      {/* Pagination */}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page === 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page === totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>

      {/* 🔥 Add Modal — untouched */}
      <CategoryDialog
        open={openModal}
        onClose={() => setOpenModal(false)}
        onSubmit={handleAddCategory}
        loading={loading}
      />

      {/* ✅ NEW: Edit Modal */}
      <EditCategoryDialog
        open={editModal}
        onClose={() => { setEditModal(false); setEditCategory(null); }}
        onSubmit={handleEditCategory}
        loading={editLoading}
        category={editCategory}
      />
    </div>
  );
}