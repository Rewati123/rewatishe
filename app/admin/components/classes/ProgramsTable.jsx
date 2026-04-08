"use client";

import { AlertCircle } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ProgramTableRow from "./ProgramTableRow";
import TablePagination from "./TablePagination";

export default function ProgramsTable({
  programs,
  totalPrograms,
  totalFilteredPrograms,
  currentPage,
  itemsPerPage,
  totalPages,
  onPageChange,
  onEdit,
  onDelete,
  onToggleFeatured,
  onTogglePublished,
}) {
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  return (
    <Card className="flex flex-col">
      <CardContent className="flex-1 overflow-hidden p-0">
        <div className="h-full overflow-hidden flex flex-col">
          <div className="flex-1 overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 ">
                <TableRow>
                  <TableHead className="whitespace-nowrap">Title</TableHead>
                  <TableHead className="whitespace-nowrap">Type</TableHead>
                  <TableHead className="whitespace-nowrap">Category</TableHead>
                  <TableHead className="whitespace-nowrap">Language</TableHead>
                  <TableHead className="whitespace-nowrap">Stats</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="whitespace-nowrap">Created</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {programs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500">No programs found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  programs.map((program) => (
                    <ProgramTableRow
                      key={program.id}
                      program={program}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onToggleFeatured={onToggleFeatured}
                      onTogglePublished={onTogglePublished}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
      
      {totalFilteredPrograms > itemsPerPage && (
        <CardFooter className="flex-shrink-0 border-t pt-4 px-6">
          <TablePagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
            // Pass the showing items info
            showingFrom={totalFilteredPrograms > 0 ? indexOfFirstItem + 1 : 0}
            showingTo={Math.min(indexOfLastItem, totalFilteredPrograms)}
            totalItems={totalFilteredPrograms}
          />
        </CardFooter>
      )}
    </Card>
  );
}