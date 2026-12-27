"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Rows3,
  Search,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFleetStore } from "@/stores/fleet-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AnimatedCheckbox,
  AnimatedDropdownPanel,
  ClearableInput,
} from "@/components/motion";

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  filters?: React.ReactNode;
  onExport?: () => void;
  exportLabel?: string;
  onImportCsv?: (file: File) => void;
  pageSize?: number;
  onRowClick?: (row: TData) => void;
  emptyMessage?: string;
  enableRowSelection?: boolean;
  getRowId?: (row: TData) => string;
  bulkActions?: (selectedRows: TData[], clearSelection: () => void) => React.ReactNode;
  savedFilterModule?: string;
  currentFilterState?: Record<string, string>;
  onApplySavedFilter?: (search: string, filters: Record<string, string>) => void;
}

export function SortableHeader({
  label,
  onClick,
}: {
  label: string;
  onClick?: (event: unknown) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 text-[11.5px] font-heading font-medium text-[#737982] hover:text-[#17191C] cursor-pointer whitespace-nowrap"
    >
      {label}
      <ArrowUpDown className="size-3 text-[#9AA0A8]" strokeWidth={1.75} />
    </button>
  );
}

export function DataTable<TData>({
  data,
  columns,
  searchPlaceholder = "Search...",
  searchValue,
  onSearchChange,
  filters,
  onExport,
  exportLabel = "Export CSV",
  onImportCsv,
  pageSize = 12,
  onRowClick,
  emptyMessage = "No matching records found.",
  enableRowSelection = false,
  getRowId,
  bulkActions,
  savedFilterModule,
  currentFilterState,
  onApplySavedFilter,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [colsOpen, setColsOpen] = React.useState(false);
  const [savedOpen, setSavedOpen] = React.useState(false);
  const [presetName, setPresetName] = React.useState("");
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const tableDensity = useFleetStore((s) => s.tableDensity);
  const setTableDensity = useFleetStore((s) => s.setTableDensity);
  const savedFilters = useFleetStore((s) => s.savedFilters);
  const addSavedFilter = useFleetStore((s) => s.addSavedFilter);
  const deleteSavedFilter = useFleetStore((s) => s.deleteSavedFilter);

  const tableColumns = React.useMemo(() => {
    if (!enableRowSelection) return columns;
    const selectCol: ColumnDef<TData, unknown> = {
      id: "__select",
      header: ({ table }) => (
        <AnimatedCheckbox
          ariaLabel="Select all rows on page"
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <AnimatedCheckbox
            ariaLabel="Select row"
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        </div>
      ),
    };
    return [selectCol, ...columns];
  }, [columns, enableRowSelection]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    getRowId,
    state: { sorting, columnVisibility, rowSelection },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    enableRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);
  const modulePresets = savedFilterModule
    ? savedFilters.filter((f) => f.module === savedFilterModule)
    : [];

  const currentPage = table.getState().pagination.pageIndex + 1;
  const pageCount = Math.max(1, table.getPageCount());
  const totalRows = data.length;
  const startRow = totalRows === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(totalRows, currentPage * pageSize);

  return (
    <div className="rounded-lg border border-[#E6EAF0] bg-white shadow-[var(--fx-shadow-xs)] overflow-hidden">
      {/* Toolbar */}
      {(onSearchChange || filters || onExport || onImportCsv) && (
        <div className="flex flex-col gap-2.5 p-4 lg:flex-row lg:items-center lg:justify-between border-b border-[#E9EBEF]">
          <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
            {onSearchChange && (
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#9AA0A8]"
                  strokeWidth={1.75}
                />
                <ClearableInput
                  value={searchValue ?? ""}
                  onValueChange={(nextVal) => {
                    onSearchChange(nextVal);
                    table.setPageIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="pl-8 h-8 text-[12.5px]"
                />
              </div>
            )}
            {filters}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0 relative">
            {/* Saved Filters */}
            {savedFilterModule && onApplySavedFilter && (
              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSavedOpen((o) => !o);
                    setColsOpen(false);
                  }}
                >
                  <Bookmark className="size-3.5" strokeWidth={1.75} />
                  Saved views
                </Button>
                <AnimatedDropdownPanel open={savedOpen} className="w-64 p-2.5 z-30">
                    <p className="font-heading text-[11.5px] font-medium text-[#737982] mb-2">
                      Saved Filter Views
                    </p>
                    <div className="flex flex-col gap-1 max-h-40 overflow-y-auto mb-2">
                      {modulePresets.length === 0 ? (
                        <p className="text-[11.5px] text-[#9AA0A8] py-1">No saved views yet.</p>
                      ) : (
                        modulePresets.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-1 rounded px-2 py-1 hover:bg-[#F4F5F7]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onApplySavedFilter(p.search, p.filters);
                                setSavedOpen(false);
                              }}
                              className="text-left text-[12px] font-medium text-[#17191C] truncate flex-1 cursor-pointer"
                            >
                              {p.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSavedFilter(p.id)}
                              className="text-[11px] text-[#8F2424] hover:underline cursor-pointer px-1"
                            >
                              Remove
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 pt-2 border-t border-[#E9EBEF]">
                      <Input
                        value={presetName}
                        onChange={(e) => setPresetName(e.target.value)}
                        placeholder="View name..."
                        className="h-7 text-[12px]"
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 px-2 text-[11.5px]"
                        onClick={() => {
                          if (!presetName.trim()) return;
                          addSavedFilter({
                            module: savedFilterModule,
                            name: presetName.trim(),
                            search: searchValue ?? "",
                            filters: currentFilterState ?? {},
                          });
                          setPresetName("");
                        }}
                      >
                        Save
                      </Button>
                    </div>
                </AnimatedDropdownPanel>
              </div>
            )}

            {/* Column Toggle */}
            <div className="relative">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setColsOpen((o) => !o);
                  setSavedOpen(false);
                }}
              >
                <Columns3 className="size-3.5" strokeWidth={1.75} />
                Columns
              </Button>
              <AnimatedDropdownPanel open={colsOpen} className="w-48 p-2 z-30">
                  <p className="font-heading text-[11.5px] font-medium text-[#737982] mb-1.5">
                    Toggle columns
                  </p>
                  {table
                    .getAllLeafColumns()
                    .filter((col) => col.id !== "__select" && col.id !== "actions")
                    .map((col) => (
                      <label
                        key={col.id}
                        className="flex items-center gap-2 rounded px-1.5 py-1 text-[12px] text-[#17191C] hover:bg-[#F4F5F7] cursor-pointer"
                      >
                        <AnimatedCheckbox
                          checked={col.getIsVisible()}
                          onChange={col.getToggleVisibilityHandler()}
                        />
                        <span className="truncate capitalize">
                          {typeof col.columnDef.header === "string"
                            ? col.columnDef.header
                            : col.id.replace(/([A-Z])/g, " $1")}
                        </span>
                      </label>
                    ))}
              </AnimatedDropdownPanel>
            </div>

            {/* Density Toggle */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setTableDensity(tableDensity === "compact" ? "comfortable" : "compact")
              }
              title="Toggle table row density"
            >
              <Rows3 className="size-3.5" strokeWidth={1.75} />
              {tableDensity === "compact" ? "Compact" : "Standard"}
            </Button>

            {/* CSV Import */}
            {onImportCsv && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImportCsv(file);
                      e.target.value = "";
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="size-3.5" strokeWidth={1.75} />
                  Import CSV
                </Button>
              </>
            )}

            {/* CSV Export */}
            {onExport && (
              <Button variant="outline" size="sm" onClick={onExport}>
                <Download className="size-3.5" strokeWidth={1.75} />
                {exportLabel}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Bulk Selection Bar */}
      {enableRowSelection && selectedRows.length > 0 && bulkActions && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EEF2F7] px-4 py-2 border-b border-[#D7E0EC] text-[12.5px]">
          <span className="font-heading font-medium text-[#172B4D] tabular-nums">
            {selectedRows.length} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {bulkActions(selectedRows, () => setRowSelection({}))}
          </div>
        </div>
      )}

      {/* Table wrapper */}
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="bg-[#F4F6F9] border-b border-[#E6EAF0]">
                {hg.headers.map((header) => {
                  const align = (header.column.columnDef.meta as { align?: "left" | "right" } | undefined)?.align;
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        "h-9 px-4 font-heading text-[11.5px] font-medium text-[#646E7D] whitespace-nowrap",
                        align === "right" && "text-right"
                      )}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={tableColumns.length}
                  className="px-4 py-12 text-center text-[13px] text-[#737982]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={() => onRowClick?.(row.original)}
                  onKeyDown={(e) => {
                    if (onRowClick && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      onRowClick(row.original);
                    }
                  }}
                  className={cn(
                    "border-b border-[#F0F2F5] last:border-b-0 transition-colors hover:bg-[#F8F9FB] focus-visible:outline-none focus-visible:bg-[#EEF2F7]",
                    onRowClick && "cursor-pointer",
                    row.getIsSelected() && "bg-[#F4F7FB]"
                  )}
                >
                  {row.getVisibleCells().map((cell) => {
                    const align = (cell.column.columnDef.meta as { align?: "left" | "right" } | undefined)?.align;
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          "px-4 text-[#17191C] align-middle whitespace-nowrap",
                          align === "right" && "text-right tabular-nums",
                          tableDensity === "compact" ? "py-1.5" : "py-2.5"
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-4 py-3 border-t border-[#E9EBEF] bg-white text-[12px] text-[#737982]">
        <span className="tabular-nums">
          Showing {startRow}–{endRow} of {totalRows} records
        </span>
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Page {currentPage} of {pageCount}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="size-3.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="size-3.5" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
