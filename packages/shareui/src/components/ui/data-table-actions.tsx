"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { cn } from "../../lib/utils";

export interface RowActionsProps<TData> {
  row: TData;
  onView?: (row: TData) => void;
  onUpdate?: (row: TData) => void;
  onDelete?: (row: TData) => void;
  label?: string;
  deleteTitle?: string;
  deleteDescription?: React.ReactNode | ((row: TData) => React.ReactNode);
  deleteConfirmLabel?: string;
  deleteCancelLabel?: string;
}

export function RowActions<TData>({
  row,
  onView,
  onUpdate,
  onDelete,
  label = "Actions",
  deleteTitle = "Are you sure?",
  deleteDescription = "This action cannot be undone. The record will be permanently removed.",
  deleteConfirmLabel = "Delete",
  deleteCancelLabel = "Cancel",
}: RowActionsProps<TData>) {
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  if (!onView && !onUpdate && !onDelete) return null;

  const description =
    typeof deleteDescription === "function"
      ? (deleteDescription as (r: TData) => React.ReactNode)(row)
      : deleteDescription;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-8" aria-label="Open row actions">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {onView ? (
            <DropdownMenuItem onSelect={() => onView(row)}>
              <Eye className="size-4" /> View
            </DropdownMenuItem>
          ) : null}
          {onUpdate ? (
            <DropdownMenuItem onSelect={() => onUpdate(row)}>
              <Pencil className="size-4" /> Update
            </DropdownMenuItem>
          ) : null}
          {onDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  setConfirmOpen(true);
                }}
                className="text-destructive focus:bg-destructive focus:text-destructive-foreground"
              >
                <Trash2 className="size-4" /> Delete
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {onDelete ? (
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{deleteTitle}</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{deleteCancelLabel}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => onDelete(row)}
                className={cn(
                  "bg-destructive text-destructive-foreground hover:bg-destructive/90",
                )}
              >
                {deleteConfirmLabel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </>
  );
}

export interface CreateActionsColumnOptions<TData> {
  onView?: (row: TData) => void;
  onUpdate?: (row: TData) => void;
  onDelete?: (row: TData) => void;
  header?: string;
  id?: string;
  deleteTitle?: string;
  deleteDescription?: React.ReactNode | ((row: TData) => React.ReactNode);
  deleteConfirmLabel?: string;
  deleteCancelLabel?: string;
}

export function createActionsColumn<TData>({
  onView,
  onUpdate,
  onDelete,
  header = "Actions",
  id = "actions",
  deleteTitle,
  deleteDescription,
  deleteConfirmLabel,
  deleteCancelLabel,
}: CreateActionsColumnOptions<TData>): ColumnDef<TData> {
  return {
    id,
    header,
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    cell: ({ row }) => (
      <div className="flex justify-end" data-no-grab>
        <RowActions
          row={row.original}
          onView={onView}
          onUpdate={onUpdate}
          onDelete={onDelete}
          deleteTitle={deleteTitle}
          deleteDescription={deleteDescription}
          deleteConfirmLabel={deleteConfirmLabel}
          deleteCancelLabel={deleteCancelLabel}
        />
      </div>
    ),
  };
}
