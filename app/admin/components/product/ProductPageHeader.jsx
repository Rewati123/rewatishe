"use client"

import { ArrowLeft, Loader2, Save } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function ProductPageHeader({
    listingId,
    saving,
    onBack,
    onSave,
}) {
    return (
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={onBack}>
                    <ArrowLeft className="w-4 h-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold">
                        Edit Product
                    </h1>
                    <p className="text-muted-foreground">
                        {`Product ID: ${listingId}`}
                    </p>
                </div>
            </div>

            <Button onClick={onSave} disabled={saving}>
                {saving ? (
                    <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                    </>
                ) : (
                    <>
                        <Save className="w-4 h-4 mr-2" />
                        Save Changes
                    </>
                )}
            </Button>
        </div>
    )
}
