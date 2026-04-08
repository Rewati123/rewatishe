"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Edit,
  Trash2,
  Image as ImageIcon,
  Tag,
  Layers,
  FileText,
  Leaf,
} from "lucide-react";
import { toast } from "sonner";

// Import modals
import ListingImageModal from "@/components/admin/marketplace/ListingImageModal";
import ListingVariationModal from "@/components/admin/marketplace/ListingVariationModal";
import ListingTagModal from "@/components/admin/marketplace/ListingTagModal";
import ListingAttributeModal from "@/components/admin/marketplace/ListingAttributeModal";
import ListingMaterialModal from "@/components/admin/marketplace/ListingMaterialModal";

/**
 * Comprehensive admin page for managing all listing-related data
 * This serves as an example of how to use all the marketplace modals
 */
const ListingManagementPage = ({ listingId }) => {
  // State for each entity type
  const [images, setImages] = useState([]);
  const [variations, setVariations] = useState([]);
  const [tags, setTags] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [materials, setMaterials] = useState([]);

  // Loading states
  const [loading, setLoading] = useState({
    images: false,
    variations: false,
    tags: false,
    attributes: false,
    materials: false,
  });

  // Modal states
  const [modals, setModals] = useState({
    image: { isOpen: false, data: null },
    variation: { isOpen: false, data: null },
    tag: { isOpen: false, data: null },
    attribute: { isOpen: false, data: null },
    material: { isOpen: false, data: null },
  });

  // Fetch functions
  const fetchImages = async () => {
    setLoading((prev) => ({ ...prev, images: true }));
    try {
      const response = await fetch(
        `/api/admin/listing-images?listing_id=${listingId}&limit=100`
      );
      const result = await response.json();
      setImages(result.data || []);
    } catch (error) {
      toast.error("Failed to fetch images");
    } finally {
      setLoading((prev) => ({ ...prev, images: false }));
    }
  };

  const fetchVariations = async () => {
    setLoading((prev) => ({ ...prev, variations: true }));
    try {
      const response = await fetch(
        `/api/admin/listing-variations?listing_id=${listingId}&limit=100`
      );
      const result = await response.json();
      setVariations(result.data || []);
    } catch (error) {
      toast.error("Failed to fetch variations");
    } finally {
      setLoading((prev) => ({ ...prev, variations: false }));
    }
  };

  const fetchTags = async () => {
    setLoading((prev) => ({ ...prev, tags: true }));
    try {
      const response = await fetch(
        `/api/admin/listing-tags?listing_id=${listingId}&limit=100`
      );
      const result = await response.json();
      setTags(result.data || []);
    } catch (error) {
      toast.error("Failed to fetch tags");
    } finally {
      setLoading((prev) => ({ ...prev, tags: false }));
    }
  };

  const fetchAttributes = async () => {
    setLoading((prev) => ({ ...prev, attributes: true }));
    try {
      const response = await fetch(
        `/api/admin/listing-attributes?listing_id=${listingId}&limit=100`
      );
      const result = await response.json();
      setAttributes(result.data || []);
    } catch (error) {
      toast.error("Failed to fetch attributes");
    } finally {
      setLoading((prev) => ({ ...prev, attributes: false }));
    }
  };

  const fetchMaterials = async () => {
    setLoading((prev) => ({ ...prev, materials: true }));
    try {
      const response = await fetch(
        `/api/admin/listing-materials?listing_id=${listingId}&limit=100`
      );
      const result = await response.json();
      setMaterials(result.data || []);
    } catch (error) {
      toast.error("Failed to fetch materials");
    } finally {
      setLoading((prev) => ({ ...prev, materials: false }));
    }
  };

  // Initial fetch
  useEffect(() => {
    if (listingId) {
      fetchImages();
      fetchVariations();
      fetchTags();
      fetchAttributes();
      fetchMaterials();
    }
  }, [listingId]);

  // Delete functions
  const handleDelete = async (type, id) => {
    if (!confirm(`Are you sure you want to delete this ${type}?`)) return;

    try {
      const endpoint = {
        image: "listing-images",
        variation: "listing-variations",
        tag: "listing-tags",
        attribute: "listing-attributes",
        material: "listing-materials",
      }[type];

      const response = await fetch(`/api/admin/${endpoint}?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Delete failed");

      toast.success(`${type} deleted successfully`);

      // Refresh the appropriate list
      switch (type) {
        case "image":
          fetchImages();
          break;
        case "variation":
          fetchVariations();
          break;
        case "tag":
          fetchTags();
          break;
        case "attribute":
          fetchAttributes();
          break;
        case "material":
          fetchMaterials();
          break;
      }
    } catch (error) {
      toast.error(`Failed to delete ${type}`);
    }
  };

  // Modal handlers
  const openModal = (type, data = null) => {
    setModals((prev) => ({
      ...prev,
      [type]: { isOpen: true, data },
    }));
  };

  const closeModal = (type) => {
    setModals((prev) => ({
      ...prev,
      [type]: { isOpen: false, data: null },
    }));
  };

  const handleSuccess = (type) => {
    closeModal(type);
    // Refresh the appropriate list
    switch (type) {
      case "image":
        fetchImages();
        break;
      case "variation":
        fetchVariations();
        break;
      case "tag":
        fetchTags();
        break;
      case "attribute":
        fetchAttributes();
        break;
      case "material":
        fetchMaterials();
        break;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Listing Management</h1>
        <Badge variant="outline">Listing ID: {listingId}</Badge>
      </div>

      <Tabs defaultValue="images" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="images">
            <ImageIcon className="w-4 h-4 mr-2" />
            Images
          </TabsTrigger>
          <TabsTrigger value="variations">
            <Layers className="w-4 h-4 mr-2" />
            Variations
          </TabsTrigger>
          <TabsTrigger value="tags">
            <Tag className="w-4 h-4 mr-2" />
            Tags
          </TabsTrigger>
          <TabsTrigger value="attributes">
            <FileText className="w-4 h-4 mr-2" />
            Attributes
          </TabsTrigger>
          <TabsTrigger value="materials">
            <Leaf className="w-4 h-4 mr-2" />
            Materials
          </TabsTrigger>
        </TabsList>

        {/* Images Tab */}
        <TabsContent value="images">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Listing Images</CardTitle>
                <Button onClick={() => openModal("image")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Image
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Preview</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Alt Text</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead>Primary</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {images.map((image) => (
                    <TableRow key={image.id}>
                      <TableCell>
                        <img
                          src={image.image_url}
                          alt={image.alt_text}
                          className="w-16 h-16 object-cover rounded"
                        />
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {image.image_url}
                      </TableCell>
                      <TableCell>{image.alt_text}</TableCell>
                      <TableCell>{image.display_order}</TableCell>
                      <TableCell>
                        {image.is_primary && (
                          <Badge variant="success">Primary</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openModal("image", image)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete("image", image.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Variations Tab */}
        <TabsContent value="variations">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Product Variations</CardTitle>
                <Button onClick={() => openModal("variation")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Variation
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Price Adj.</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Available</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {variations.map((variation) => (
                    <TableRow key={variation.id}>
                      <TableCell>{variation.variation_name}</TableCell>
                      <TableCell>{variation.variation_value}</TableCell>
                      <TableCell>${variation.price_adjustment}</TableCell>
                      <TableCell>{variation.stock}</TableCell>
                      <TableCell>{variation.sku}</TableCell>
                      <TableCell>
                        {variation.is_available ? (
                          <Badge variant="success">Yes</Badge>
                        ) : (
                          <Badge variant="destructive">No</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openModal("variation", variation)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                              handleDelete("variation", variation.id)
                            }
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tags Tab */}
        <TabsContent value="tags">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Tags</CardTitle>
                <Button onClick={() => openModal("tag")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Tag
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Badge key={tag.id} variant="secondary" className="text-sm">
                    {tag.tag_name}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-2 h-4 w-4 p-0"
                      onClick={() => handleDelete("tag", tag.id)}
                    >
                      ×
                    </Button>
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Attributes Tab */}
        <TabsContent value="attributes">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Attributes</CardTitle>
                <Button onClick={() => openModal("attribute")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Attribute
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Filterable</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attributes.map((attr) => (
                    <TableRow key={attr.id}>
                      <TableCell>{attr.attribute_name}</TableCell>
                      <TableCell>{attr.attribute_value}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{attr.attribute_type}</Badge>
                      </TableCell>
                      <TableCell>
                        {attr.is_filterable && <Badge>Yes</Badge>}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openModal("attribute", attr)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete("attribute", attr.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Materials Tab */}
        <TabsContent value="materials">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Materials</CardTitle>
                <Button onClick={() => openModal("material")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Material
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Material</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead>Primary</TableHead>
                    <TableHead>Sustainable</TableHead>
                    <TableHead>Certification</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {materials.map((material) => (
                    <TableRow key={material.id}>
                      <TableCell>{material.material_name}</TableCell>
                      <TableCell>
                        {material.percentage ? `${material.percentage}%` : "-"}
                      </TableCell>
                      <TableCell>
                        {material.is_primary && <Badge>Primary</Badge>}
                      </TableCell>
                      <TableCell>
                        {material.is_sustainable && (
                          <Badge variant="success">
                            <Leaf className="w-3 h-3 mr-1" />
                            Yes
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{material.certification}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openModal("material", material)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete("material", material.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <ListingImageModal
        isOpen={modals.image.isOpen}
        onClose={() => closeModal("image")}
        onSuccess={() => handleSuccess("image")}
        listingId={listingId}
        image={modals.image.data}
      />

      <ListingVariationModal
        isOpen={modals.variation.isOpen}
        onClose={() => closeModal("variation")}
        onSuccess={() => handleSuccess("variation")}
        listingId={listingId}
        variation={modals.variation.data}
      />

      <ListingTagModal
        isOpen={modals.tag.isOpen}
        onClose={() => closeModal("tag")}
        onSuccess={() => handleSuccess("tag")}
        listingId={listingId}
        tag={modals.tag.data}
      />

      <ListingAttributeModal
        isOpen={modals.attribute.isOpen}
        onClose={() => closeModal("attribute")}
        onSuccess={() => handleSuccess("attribute")}
        listingId={listingId}
        attribute={modals.attribute.data}
      />

      <ListingMaterialModal
        isOpen={modals.material.isOpen}
        onClose={() => closeModal("material")}
        onSuccess={() => handleSuccess("material")}
        listingId={listingId}
        material={modals.material.data}
      />
    </div>
  );
};

export default ListingManagementPage;
