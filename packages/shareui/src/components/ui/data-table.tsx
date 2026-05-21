"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnOrderState,
  type Header,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  GripVertical,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { cn } from "../../lib/utils";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Input } from "./input";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "./pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import { Skeleton } from "./skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

export type DataTableFilterVariant = "text" | "select";

export type DataTableFilterOption = { label: string; value: string };

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends unknown, TValue> {
    filterVariant?: DataTableFilterVariant;
    filterOptions?: DataTableFilterOption[];
    filterPlaceholder?: string;
  }
}

function ColumnFilter<TData, TValue>({ column }: { column: Column<TData, TValue> }) {
  const meta = column.columnDef.meta;
  const variant = meta?.filterVariant;
  const value = column.getFilterValue();
  const placeholder = meta?.filterPlaceholder ?? "Filter...";

  if (variant === "select") {
    const explicit = meta?.filterOptions;
    const options: DataTableFilterOption[] =
      explicit ??
      Array.from(column.getFacetedUniqueValues().keys())
        .filter((v): v is string | number => v !== null && v !== undefined)
        .map((v) => ({ label: String(v), value: String(v) }))
        .sort((a, b) => a.label.localeCompare(b.label));

    return (
      <Select
        value={(value as string) ?? "__all__"}
        onValueChange={(next) =>
          column.setFilterValue(next === "__all__" ? undefined : next)
        }
      >
        <SelectTrigger className="h-8 w-full min-w-[8rem]" aria-label={`Filter ${column.id}`}>
          <SelectValue placeholder="All" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">All</SelectItem>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (variant === "text") {
    return (
      <Input
        value={(value as string) ?? ""}
        onChange={(e) => column.setFilterValue(e.target.value || undefined)}
        placeholder={placeholder}
        className="h-8"
        aria-label={`Filter ${column.id}`}
      />
    );
  }

  return null;
}

function headerLabel<TData, TValue>(header: Header<TData, TValue> | { column: { id: string; columnDef: { header: unknown } } }) {
  const def = header.column.columnDef.header;
  return typeof def === "string" ? def : header.column.id;
}

function SortableHeaderLabel<TData, TValue>({
  header,
}: {
  header: Header<TData, TValue>;
}) {
  if (header.isPlaceholder) return null;

  const content = flexRender(header.column.columnDef.header, header.getContext());

  if (!header.column.getCanSort()) {
    return <>{content}</>;
  }

  const dir = header.column.getIsSorted();
  const sortIndex = header.column.getSortIndex();
  const isMultiSorted = sortIndex >= 0 && header.column.getCanMultiSort();
  const Icon = dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ArrowUpDown;

  return (
    <button
      type="button"
      onClick={header.column.getToggleSortingHandler()}
      title="Click to sort. Shift+click to add to multi-sort."
      className={cn(
        "-ml-2 inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-muted",
        dir && "text-foreground",
      )}
    >
      <span>{content}</span>
      <Icon
        className={cn("size-3.5", dir ? "opacity-100" : "opacity-50")}
        aria-hidden
      />
      {isMultiSorted ? (
        <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
          {sortIndex + 1}
        </span>
      ) : null}
      <span className="sr-only">
        {dir === "asc"
          ? "sorted ascending"
          : dir === "desc"
            ? "sorted descending"
            : "not sorted"}
      </span>
    </button>
  );
}

function DraggableTableHeader<TData, TValue>({
  header,
  reorderable,
}: {
  header: Header<TData, TValue>;
  reorderable: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: header.column.id });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition: transition ?? "transform 0.2s ease",
    opacity: isDragging ? 0.6 : 1,
    position: "relative",
    whiteSpace: "nowrap",
  };

  return (
    <TableHead ref={setNodeRef} style={style} colSpan={header.colSpan}>
      <div className="flex items-center gap-2">
        {reorderable ? (
          <button
            type="button"
            className="-ml-1 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
            {...attributes}
            {...listeners}
            aria-label="Reorder column"
          >
            <GripVertical className="size-3.5" />
          </button>
        ) : null}
        <SortableHeaderLabel header={header} />
      </div>
    </TableHead>
  );
}

export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  searchPlaceholder?: string;
  enableGlobalFilter?: boolean;
  enableColumnVisibility?: boolean;
  enableColumnReorder?: boolean;
  enableColumnFilters?: boolean;
  pageSize?: number;
  className?: string;
  loading?: boolean;
  loadingRows?: number;
  emptyMessage?: string;
  pageSizeOptions?: number[];
}

function getColumnId<TData, TValue>(c: ColumnDef<TData, TValue>): string {
  const anyCol = c as ColumnDef<TData, TValue> & {
    id?: string;
    accessorKey?: string;
  };
  return (anyCol.id ?? anyCol.accessorKey ?? "") as string;
}

const NO_GRAB_SELECTOR =
  "button, a, input, select, textarea, [role='button'], [role='combobox'], [role='menuitem'], [aria-haspopup], [data-no-grab]";

function useGrabScroll<T extends HTMLElement>() {
  const ref = React.useRef<T | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let active = false;
    let startX = 0;
    let startScroll = 0;
    let pointerId: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (e.button !== 0) return;
      const target = e.target as Element | null;
      if (target && target.closest(NO_GRAB_SELECTOR)) return;

      active = true;
      startX = e.clientX;
      startScroll = el.scrollLeft;
      pointerId = e.pointerId;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // ignore — some browsers/elements reject capture
      }
      el.classList.add("cursor-grabbing");
      el.classList.remove("cursor-grab");
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!active) return;
      el.scrollLeft = startScroll - (e.clientX - startX);
    };

    const endDrag = (e: PointerEvent) => {
      if (!active) return;
      active = false;
      if (pointerId !== null) {
        try {
          el.releasePointerCapture(pointerId);
        } catch {
          // already released
        }
        pointerId = null;
      }
      el.classList.remove("cursor-grabbing");
      el.classList.add("cursor-grab");
      // suppress click that follows a drag (so a drag-stop doesn't fire row clicks)
      if (Math.abs(e.clientX - startX) > 3) {
        const suppress = (ev: MouseEvent) => {
          ev.stopPropagation();
          ev.preventDefault();
        };
        window.addEventListener("click", suppress, { capture: true, once: true });
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", endDrag);
      el.removeEventListener("pointercancel", endDrag);
    };
  }, []);

  return ref;
}

function getPageItems(current: number, total: number): Array<number | "ellipsis-left" | "ellipsis-right"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const sibling = 1;
  const leftBound = Math.max(2, current - sibling);
  const rightBound = Math.min(total - 1, current + sibling);
  const items: Array<number | "ellipsis-left" | "ellipsis-right"> = [1];

  if (leftBound > 2) {
    items.push("ellipsis-left");
  } else {
    for (let i = 2; i < leftBound; i++) items.push(i);
  }
  for (let i = leftBound; i <= rightBound; i++) items.push(i);
  if (rightBound < total - 1) {
    items.push("ellipsis-right");
  } else {
    for (let i = rightBound + 1; i < total; i++) items.push(i);
  }
  items.push(total);
  return items;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  searchPlaceholder = "Search...",
  enableGlobalFilter = true,
  enableColumnVisibility = true,
  enableColumnReorder = true,
  enableColumnFilters = true,
  pageSize = 10,
  className,
  loading = false,
  loadingRows = 5,
  emptyMessage = "No records.",
  pageSizeOptions = [10, 50, 100],
}: DataTableProps<TData, TValue>) {
  const [globalFilter, setGlobalFilter] = React.useState("");
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const initialOrder = React.useMemo<ColumnOrderState>(
    () => columns.map(getColumnId).filter(Boolean),
    [columns],
  );
  const [columnOrder, setColumnOrder] = React.useState<ColumnOrderState>(initialOrder);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);
  const reorderActive = enableColumnReorder && mounted;
  const grabScrollRef = useGrabScroll<HTMLDivElement>();

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
      columnFilters,
      columnVisibility,
      columnOrder,
    },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnOrderChange: setColumnOrder,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableSorting: true,
    enableMultiSort: true,
    isMultiSortEvent: (e) => (e as unknown as MouseEvent | KeyboardEvent).shiftKey,
    enableColumnFilters: true,
    initialState: { pagination: { pageSize } },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setColumnOrder((prev) => {
        const oldIndex = prev.indexOf(String(active.id));
        const newIndex = prev.indexOf(String(over.id));
        if (oldIndex === -1 || newIndex === -1) return prev;
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  }

  const rows = table.getRowModel().rows;
  const visibleLeafColumns = table.getVisibleLeafColumns();
  const visibleColumnCount = visibleLeafColumns.length;

  const filterRowVisible =
    enableColumnFilters &&
    !loading &&
    table.getAllLeafColumns().some((c) => c.columnDef.meta?.filterVariant);
  const hasActiveFilters =
    columnFilters.length > 0 || globalFilter.length > 0 || sorting.length > 0;

  const tableBodyContent = loading ? (
    Array.from({ length: loadingRows }).map((_, i) => (
      <TableRow key={`skeleton-${i}`}>
        {visibleLeafColumns.map((col) => (
          <TableCell key={col.id}>
            <Skeleton className="h-4 w-full" />
          </TableCell>
        ))}
      </TableRow>
    ))
  ) : rows.length ? (
    rows.map((row) => (
      <TableRow key={row.id}>
        {row.getVisibleCells().map((cell) => (
          <TableCell key={cell.id} className="whitespace-nowrap">
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </TableCell>
        ))}
      </TableRow>
    ))
  ) : (
    <TableRow>
      <TableCell
        colSpan={visibleColumnCount}
        className="h-24 text-center text-sm text-muted-foreground"
      >
        {emptyMessage}
      </TableCell>
    </TableRow>
  );

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {enableGlobalFilter ? (
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8"
            />
          </div>
        ) : (
          <div />
        )}
        <div className="flex items-center gap-2">
          {hasActiveFilters ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setColumnFilters([]);
                setGlobalFilter("");
                setSorting([]);
              }}
            >
              <X className="size-4" /> Clear
            </Button>
          ) : null}
          {enableColumnVisibility ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <SlidersHorizontal className="size-4" /> Columns
                <ChevronDown className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {table.getAllLeafColumns().map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(!!value)}
                  onSelect={(e) => e.preventDefault()}
                  className="capitalize"
                >
                  {headerLabel(
                    { column: { id: column.id, columnDef: column.columnDef } } as never,
                  )}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        </div>
      </div>

      {/* Table inside a grab-to-scroll horizontal wrapper (all breakpoints) */}
      <div className="rounded-md border">
        <div
          ref={grabScrollRef}
          className="overflow-x-auto cursor-grab select-none [&_button]:cursor-pointer [&_a]:cursor-pointer [&_input]:cursor-text"
        >
          {reorderActive ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      <SortableContext
                        items={columnOrder}
                        strategy={horizontalListSortingStrategy}
                      >
                        {headerGroup.headers.map((header) => (
                          <DraggableTableHeader
                            key={header.id}
                            header={header}
                            reorderable
                          />
                        ))}
                      </SortableContext>
                    </TableRow>
                  ))}
                  {filterRowVisible
                    ? table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={`f-${headerGroup.id}`}>
                          {headerGroup.headers.map((header) => (
                            <TableHead
                              key={`f-${header.id}`}
                              colSpan={header.colSpan}
                              className="whitespace-nowrap py-1.5 align-top"
                            >
                              {header.column.getCanFilter() ? (
                                <ColumnFilter column={header.column} />
                              ) : null}
                            </TableHead>
                          ))}
                        </TableRow>
                      ))
                    : null}
                </TableHeader>
                <TableBody>{tableBodyContent}</TableBody>
              </Table>
            </DndContext>
          ) : (
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id} colSpan={header.colSpan} className="whitespace-nowrap">
                        <SortableHeaderLabel header={header} />
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
                {filterRowVisible
                  ? table.getHeaderGroups().map((headerGroup) => (
                      <TableRow key={`f-${headerGroup.id}`}>
                        {headerGroup.headers.map((header) => (
                          <TableHead
                            key={`f-${header.id}`}
                            colSpan={header.colSpan}
                            className="whitespace-nowrap py-1.5 align-top"
                          >
                            {header.column.getCanFilter() ? (
                              <ColumnFilter column={header.column} />
                            ) : null}
                          </TableHead>
                        ))}
                      </TableRow>
                    ))
                  : null}
              </TableHeader>
              <TableBody>{tableBodyContent}</TableBody>
            </Table>
          )}
        </div>
      </div>

      {(() => {
        const pageIndex = table.getState().pagination.pageIndex;
        const currentPageSize = table.getState().pagination.pageSize;
        const pageCount = table.getPageCount();
        const currentPage = pageIndex + 1;
        const canPrev = !loading && table.getCanPreviousPage();
        const canNext = !loading && table.getCanNextPage();
        const showPagination = pageCount > 1;
        const items = showPagination ? getPageItems(currentPage, pageCount) : [];

        return (
          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>
                {loading
                  ? "Loading..."
                  : `${table.getFilteredRowModel().rows.length} row${
                      table.getFilteredRowModel().rows.length === 1 ? "" : "s"
                    }${pageCount > 1 ? ` · page ${currentPage} of ${pageCount}` : ""}`}
              </span>
              <div className="flex items-center gap-2">
                <span>Rows per page</span>
                <Select
                  value={String(currentPageSize)}
                  onValueChange={(v) => {
                    table.setPageSize(Number(v));
                    table.setPageIndex(0);
                  }}
                  disabled={loading}
                >
                  <SelectTrigger className="h-8 w-[78px]" aria-label="Rows per page">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pageSizeOptions.map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {showPagination ? (
              <Pagination className="mx-0 w-auto justify-end">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      aria-disabled={!canPrev}
                      tabIndex={canPrev ? 0 : -1}
                      className={cn(
                        !canPrev && "pointer-events-none opacity-50",
                      )}
                      onClick={(e) => {
                        e.preventDefault();
                        if (canPrev) table.previousPage();
                      }}
                    />
                  </PaginationItem>
                  {items.map((item, i) =>
                    item === "ellipsis-left" || item === "ellipsis-right" ? (
                      <PaginationItem key={`${item}-${i}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={item}>
                        <PaginationLink
                          href="#"
                          isActive={item === currentPage}
                          aria-disabled={loading}
                          className={cn(loading && "pointer-events-none opacity-50")}
                          onClick={(e) => {
                            e.preventDefault();
                            if (!loading) table.setPageIndex(item - 1);
                          }}
                        >
                          {item}
                        </PaginationLink>
                      </PaginationItem>
                    ),
                  )}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      aria-disabled={!canNext}
                      tabIndex={canNext ? 0 : -1}
                      className={cn(
                        !canNext && "pointer-events-none opacity-50",
                      )}
                      onClick={(e) => {
                        e.preventDefault();
                        if (canNext) table.nextPage();
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            ) : null}
          </div>
        );
      })()}
    </div>
  );
}
