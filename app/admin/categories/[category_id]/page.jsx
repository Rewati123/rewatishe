"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import CategoryTable from '../../components/categories/CategoryTable'

export default function CategoryPage() {
  const { category_id } = useParams();
  const [categoryData, setCategoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [parentId, setParentId] = useState();
  const [childData, setChild] = useState([]);

  useEffect(() => {
    if (!category_id) return;

    const fetchCategory = async () => {
      try {
        const res = await fetch(`/api/admin/categories/${category_id}`);
        if (!res.ok) throw new Error("Failed to fetch category");
        const json = await res.json();
        const resp = await json.data || [];
        setCategoryData(resp);
        setParentId(resp[0]?.parent_id);
      } catch (err) {
        console.error("Error fetching category:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCategory();
  }, [category_id]);




  useEffect(() => {
    if (!parentId) return;
    const fetchChild = async () => {
      try {
        const res = await fetch(`/api/admin/categories/databyparentid/${parentId}`);
        if (!res.ok) throw new Error("Failed to fetch category");
        const json = await res.json();
        const resp = await json.data || [];
        setChild(resp);
        console.log("this is fetchChild reponse ritikg", resp)
      } catch (err) {
        console.error("Error fetching category:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchChild();
  }, [parentId])


  if (loading) {
    return (
      <p className="text-center mt-10 text-gray-500">
        Loading category data...
      </p>
    );
  }

  if (!categoryData.length) {
    return (
      <p className="text-center mt-10 text-red-500">
        Category not found
      </p>
    );
  }

  // ✅ Extract single category object
  const category = categoryData[0];

  return (
    <>
      <div className="p-4 md:p-8 lg:p-12 max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">
          {category.category}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* ================= LEFT: IMAGES ================= */}
          <Card className="p-4">
            <h2 className="text-xl font-semibold mb-2">Images</h2>
            <Separator />

            <div className="flex flex-col gap-4 mt-4">
              {category.category_image_url && (
                <img
                  src={category.category_image_url}
                  alt={category.category}
                  className="w-full h-64 object-cover rounded-md"
                />
              )}

              {category.ug_image && (
                <img
                  src={category.ug_image}
                  alt="UG Image"
                  className="w-full h-64 object-cover rounded-md"
                />
              )}

              {category.category_icon && (
                <img
                  src={category.category_icon}
                  alt="Category Icon"
                  className="w-16 h-16 object-contain"
                />
              )}
            </div>
          </Card>

          {/* ================= RIGHT: DETAILS ================= */}
          <Card className="p-4">
            <h2 className="text-xl font-semibold mb-2">Details</h2>
            <Separator />

            <ScrollArea className="h-96 mt-4 pr-2">
              <div className="flex flex-col gap-4 text-sm">
                <div>
                  <span className="font-semibold">Description: </span>
                  {category.description || "-"}
                </div>

                <div>
                  <span className="font-semibold">Product Count: </span>
                  {category.product_count}
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-semibold">Status:</span>
                  <Badge
                    variant={category.status === "A" ? "default" : "destructive"}
                  >
                    {category.status === "A" ? "Active" : "Inactive"}
                  </Badge>
                </div>

                <div>
                  <span className="font-semibold">SEO Name: </span>
                  {category.seo_name || "-"}
                </div>

                <div>
                  <span className="font-semibold">Meta Keywords: </span>
                  {category.meta_keywords || "-"}
                </div>

                <div>
                  <span className="font-semibold">Meta Description: </span>
                  {category.meta_description || "-"}
                </div>

                <div>
                  <span className="font-semibold">Page Title: </span>
                  {category.page_title || "-"}
                </div>

                <div>
                  <span className="font-semibold">Updated At: </span>
                  {category.updated_at
                    ? new Date(category.updated_at).toLocaleString()
                    : "-"}
                </div>
              </div>
            </ScrollArea>
          </Card>
        </div>
      </div>



      <div className="child-data">
        <CategoryTable
          data={childData}
          onView={(item) =>
            // router.push(`/admin/categories/${item.category_id}`)
            console.log("onview item", item)
          }
          onEdit={(item) =>
            // router.push(`/admin/categories/${item.category_id}/edit`)
            console.log("onEdit item", item)
          }
          onDelete={(item) => {
            if (confirm(`Delete ${item.category}?`)) {
              console.log("DELETE:", item.category_id);
            }
          }}
        />
      </div>
    </>
  );
}
