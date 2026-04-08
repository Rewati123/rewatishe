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
import { useState } from "react"
import { toast } from "sonner"

export default function ShopDeleteConfirmDialog({ open, onOpenChange, shop, onSuccess }) {
    const [deleting, setDeleting] = useState(false)

    const handleDelete = async () => {
        if (!shop?.id) return

        setDeleting(true)
        try {
            const response = await fetch(`/api/admin/shop?id=${shop.id}`, {
                method: "DELETE",
            })

            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to delete shop")
            }

            toast.success(result.message || "Shop deleted successfully!")
            onSuccess?.()
            onOpenChange(false)
        } catch (error) {
            console.error("Error deleting shop:", error)
            toast.error(error.message || "Failed to delete shop")
        } finally {
            setDeleting(false)
        }
    }

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete{" "}
                        <span className="font-semibold text-foreground">
                            {shop?.shop_name || "this shop"}
                        </span>{" "}
                        and remove all associated data including products, orders, and listings from the database.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleDelete}
                        disabled={deleting}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                        {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Delete Permanently
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
