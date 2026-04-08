"use client"

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Loader2 } from "lucide-react"
import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useListingsStore } from "@/stores/listingsStore"

export default function DeleteConfirmDialog({ open, onOpenChange, product, onSuccess }) {
    const [deleting, setDeleting] = useState(false)
    const { deleteListing } = useListingsStore()

    const handleDelete = useCallback(async () => {
        if (!product?.id) {
            toast.error("Invalid product")
            return
        }

        setDeleting(true)
        const productTitle = product?.title || "Product"

        try {
            // The store's deleteListing method handles optimistic updates internally
            const result = await deleteListing(product.id)

            if (result.success) {
                toast.success(`"${productTitle}" deleted successfully`)
                onSuccess?.()
                onOpenChange(false)
            } else {
                toast.error(result.error || "Failed to delete product")
            }
        } catch (error) {
            console.error("Error deleting product:", error)
            toast.error(error.message || "Failed to delete product")
        } finally {
            setDeleting(false)
        }
    }, [product, deleteListing, onSuccess, onOpenChange])

    const handleCancel = useCallback(() => {
        if (!deleting) {
            onOpenChange(false)
        }
    }, [deleting, onOpenChange])

    return (
        <AlertDialog open={open} onOpenChange={handleCancel}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete Product</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete{" "}
                        <span className="font-semibold text-foreground">
                            "{product?.title || "this product"}"
                        </span>{" "}
                        and remove all associated data including images, variations, and tags.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={deleting} onClick={handleCancel}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleDelete}
                        disabled={deleting}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                        {deleting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Deleting...
                            </>
                        ) : (
                            "Delete"
                        )}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
