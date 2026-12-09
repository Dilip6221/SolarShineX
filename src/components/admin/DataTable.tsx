"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Download,
  ChevronLeft,
  ChevronRight,
  Filter,
  Check,
  X,
  RefreshCw,
} from "lucide-react";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  render?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  className?: string;
  width?: string;
}

export interface FilterTab<T> {
  key: string;
  label: string;
  count?: number;
  predicate?: (row: T) => boolean;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  rowKey?: (row: T, index: number) => string | number;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  filterTabs?: FilterTab<T>[];
  defaultFilterTab?: string;
  pageSizeOptions?: number[];
  defaultPageSize?: number;
  enableExport?: boolean;
  exportFileName?: string;
  enableSelection?: boolean;
  selectedRowKeys?: (string | number)[];
  onSelectionChange?: (selectedKeys: (string | number)[], selectedRows: T[]) => void;
  bulkActions?: (selectedKeys: (string | number)[], selectedRows: T[]) => React.ReactNode;
  headerActions?: React.ReactNode;
  isLoading?: boolean;
  emptyMessage?: string;
  title?: string;
  subtitle?: string;
  onRefresh?: () => void;
}

export default function DataTable<T extends Record<string, any>>({
  data,
  columns,
  rowKey = (row, idx) => (row.id !== undefined ? row.id : idx),
  searchPlaceholder = "Search records...",
  searchFilter,
  filterTabs,
  defaultFilterTab,
  pageSizeOptions = [10, 25, 50],
  defaultPageSize = 10,
  enableExport = true,
  exportFileName = "export-data.csv",
  enableSelection = false,
  selectedRowKeys: controlledSelectedKeys,
  onSelectionChange,
  bulkActions,
  headerActions,
  isLoading = false,
  emptyMessage = "No records found.",
  title,
  subtitle,
  onRefresh,
}: DataTableProps<T>) {
  // State
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState(defaultFilterTab || filterTabs?.[0]?.key || "ALL");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<(string | number)[]>([]);

  const selectedKeys = controlledSelectedKeys !== undefined ? controlledSelectedKeys : internalSelectedKeys;

  // 1. Tab Filtering
  const tabFilteredData = useMemo(() => {
    if (!filterTabs || filterTabs.length === 0 || activeTab === "ALL") {
      return data;
    }
    const currentTab = filterTabs.find((t) => t.key === activeTab);
    if (!currentTab || !currentTab.predicate) {
      return data;
    }
    return data.filter(currentTab.predicate);
  }, [data, filterTabs, activeTab]);

  // 2. Search Filtering
  const searchFilteredData = useMemo(() => {
    if (!searchQuery.trim()) return tabFilteredData;
    const query = searchQuery.toLowerCase().trim();

    if (searchFilter) {
      return tabFilteredData.filter((row) => searchFilter(row, query));
    }

    // Default global text search across primitive values
    return tabFilteredData.filter((row) => {
      return Object.values(row).some((val) => {
        if (val === null || val === undefined) return false;
        if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
          return String(val).toLowerCase().includes(query);
        }
        return false;
      });
    });
  }, [tabFilteredData, searchQuery, searchFilter]);

  // 3. Sorting
  const sortedData = useMemo(() => {
    if (!sortKey) return searchFilteredData;

    return [...searchFilteredData].sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];

      if (aVal === null || aVal === undefined) aVal = "";
      if (bVal === null || bVal === undefined) bVal = "";

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
      }

      // Date comparison check
      const aDate = Date.parse(aVal);
      const bDate = Date.parse(bVal);
      if (!isNaN(aDate) && !isNaN(bDate)) {
        return sortDirection === "asc" ? aDate - bDate : bDate - aDate;
      }

      const strA = String(aVal).toLowerCase();
      const strB = String(bVal).toLowerCase();
      if (strA < strB) return sortDirection === "asc" ? -1 : 1;
      if (strA > strB) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [searchFilteredData, sortKey, sortDirection]);

  // 4. Pagination Slices
  const totalItems = sortedData.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const validCurrentPage = Math.min(Math.max(currentPage, 1), totalPages);

  const paginatedData = useMemo(() => {
    const startIndex = (validCurrentPage - 1) * pageSize;
    return sortedData.slice(startIndex, startIndex + pageSize);
  }, [sortedData, validCurrentPage, pageSize]);

  // Selection logic
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newKeys: (string | number)[] = [];
    if (e.target.checked) {
      newKeys = paginatedData.map((row, idx) => rowKey(row, idx));
    }
    if (onSelectionChange) {
      const selectedRows = data.filter((row, idx) => newKeys.includes(rowKey(row, idx)));
      onSelectionChange(newKeys, selectedRows);
    } else {
      setInternalSelectedKeys(newKeys);
    }
  };

  const handleSelectRow = (key: string | number, row: T) => {
    let newKeys = [...selectedKeys];
    if (newKeys.includes(key)) {
      newKeys = newKeys.filter((k) => k !== key);
    } else {
      newKeys.push(key);
    }

    if (onSelectionChange) {
      const selectedRows = data.filter((r, idx) => newKeys.includes(rowKey(r, idx)));
      onSelectionChange(newKeys, selectedRows);
    } else {
      setInternalSelectedKeys(newKeys);
    }
  };

  const isAllSelected =
    paginatedData.length > 0 &&
    paginatedData.every((row, idx) => selectedKeys.includes(rowKey(row, idx)));

  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else {
        setSortKey(null);
        setSortDirection("asc");
      }
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  // CSV Export Handler
  const handleExportCSV = () => {
    if (!sortedData || sortedData.length === 0) {
      alert("No data available to export.");
      return;
    }

    const exportColumns = columns.filter((col) => col.key && typeof col.header === "string");
    const headers = exportColumns.map((col) => `"${String(col.header).replace(/"/g, '""')}"`).join(",");

    const rows = sortedData.map((row, idx) => {
      return exportColumns
        .map((col) => {
          let val = row[col.key];
          if (val === null || val === undefined) val = "";
          if (typeof val === "object") val = JSON.stringify(val);
          return `"${String(val).replace(/"/g, '""')}"`;
        })
        .join(",");
    });

    const csvContent = [headers, ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", exportFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedRows = useMemo(() => {
    return data.filter((row, idx) => selectedKeys.includes(rowKey(row, idx)));
  }, [data, selectedKeys, rowKey]);

  return (
    <div className="space-y-4 w-full">
      {/* Header Info & Actions */}
      {(title || headerActions || onRefresh) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          {title && (
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
                <span>{title}</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-900 text-amber-400 font-bold border border-amber-500/20 font-mono">
                  {totalItems} Total
                </span>
              </h2>
              {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
            </div>
          )}

          <div className="flex items-center gap-2 self-start sm:self-auto ml-auto">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="p-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-zinc-400 hover:text-white hover:bg-white/[0.08] transition"
                title="Refresh Data"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-amber-400" : ""}`} />
              </button>
            )}
            {enableExport && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F0F13] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-semibold transition"
                title="Export filtered records to CSV"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
            )}
            {headerActions}
          </div>
        </div>
      )}

      {/* Tabs Filter Bar */}
      {filterTabs && filterTabs.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-white/[0.08]">
          {filterTabs.map((tab) => {
            const count =
              tab.count !== undefined
                ? tab.count
                : tab.predicate
                ? data.filter(tab.predicate).length
                : data.length;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setCurrentPage(1);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTab === tab.key
                    ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-400/20"
                    : "text-zinc-400 hover:text-white hover:bg-[#141419]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    activeTab === tab.key
                      ? "bg-[#08080A]/20 text-zinc-950"
                      : "bg-zinc-900 text-zinc-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search & Bulk Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#101015]/90 border border-white/[0.08] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCurrentPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Selected Rows indicator & Bulk Actions */}
        {enableSelection && selectedKeys.length > 0 && (
          <div className="flex items-center gap-2.5 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl text-xs text-amber-300">
            <span className="font-bold">{selectedKeys.length} selected</span>
            {bulkActions && bulkActions(selectedKeys, selectedRows)}
          </div>
        )}

        <div className="text-xs text-zinc-400 flex items-center gap-2 ml-auto">
          <span>Show</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="bg-[#0F0F13] border border-white/[0.08] rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <span>per page</span>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="glass-card rounded-2xl border border-white/[0.08] overflow-hidden bg-[#101015]/50 shadow-2xl relative">
        {isLoading && (
          <div className="absolute inset-0 bg-[#08080A]/60 backdrop-blur-xs flex items-center justify-center z-20">
            <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs font-semibold text-amber-400 shadow-xl">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Updating dataset...</span>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#08080A]/90 text-zinc-400 uppercase tracking-wider border-b border-white/[0.08] select-none">
              <tr>
                {enableSelection && (
                  <th className="py-3.5 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={handleSelectAll}
                      className="rounded bg-zinc-900 border-white/[0.12] text-amber-400 focus:ring-0 cursor-pointer"
                    />
                  </th>
                )}

                {columns.map((col) => {
                  const isSorted = sortKey === col.key;
                  const alignClass =
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                      ? "text-center"
                      : "text-left";

                  return (
                    <th
                      key={col.key}
                      style={{ width: col.width }}
                      onClick={() => col.sortable && handleSort(col.key)}
                      className={`py-3.5 px-4 font-bold text-[11px] ${alignClass} ${
                        col.sortable ? "cursor-pointer hover:text-white transition" : ""
                      } ${col.className || ""}`}
                    >
                      <div
                        className={`inline-flex items-center gap-1.5 ${
                          col.align === "right" ? "justify-end" : col.align === "center" ? "justify-center" : ""
                        }`}
                      >
                        <span>{col.header}</span>
                        {col.sortable && (
                          <span className="text-zinc-500">
                            {isSorted ? (
                              sortDirection === "asc" ? (
                                <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
                              )
                            ) : (
                              <ChevronsUpDown className="w-3 h-3 opacity-40 hover:opacity-100" />
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-white/[0.08] font-normal">
              {paginatedData.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + (enableSelection ? 1 : 0)}
                    className="py-16 text-center text-zinc-500 text-xs"
                  >
                    <div className="max-w-xs mx-auto space-y-2">
                      <p className="font-semibold text-zinc-400">{emptyMessage}</p>
                      {searchQuery && (
                        <p className="text-[11px] text-zinc-600">
                          No matching records for &quot;{searchQuery}&quot;. Try adjusting your filters.
                        </p>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, index) => {
                  const key = rowKey(row, index);
                  const isSelected = selectedKeys.includes(key);

                  return (
                    <tr
                      key={key}
                      className={`hover:bg-white/[0.06] transition duration-150 ${
                        isSelected ? "bg-amber-500/[0.04]" : ""
                      }`}
                    >
                      {enableSelection && (
                        <td className="py-3.5 px-4 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleSelectRow(key, row)}
                            className="rounded bg-zinc-900 border-white/[0.12] text-amber-400 focus:ring-0 cursor-pointer"
                          />
                        </td>
                      )}

                      {columns.map((col) => {
                        const alignClass =
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                            ? "text-center"
                            : "text-left";

                        return (
                          <td
                            key={col.key}
                            className={`py-3.5 px-4 ${alignClass} ${col.className || ""}`}
                          >
                            {col.render ? col.render(row, index) : row[col.key]}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer / Pagination Controls */}
        <div className="p-4 border-t border-white/[0.08] bg-[#08080A]/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400">
          <div>
            Showing{" "}
            <strong className="text-white">
              {totalItems === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1}
            </strong>{" "}
            to{" "}
            <strong className="text-white">
              {Math.min(validCurrentPage * pageSize, totalItems)}
            </strong>{" "}
            of <strong className="text-white">{totalItems}</strong> entries
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={validCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              className="p-1.5 rounded-lg border border-white/[0.08] bg-[#0F0F13] text-zinc-300 hover:text-white hover:bg-white/[0.08] disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Compact page indicator */}
            <div className="px-3 py-1 rounded-lg bg-[#0F0F13] border border-white/[0.08] font-mono text-[11px] text-white">
              {validCurrentPage} / {totalPages}
            </div>

            <button
              type="button"
              disabled={validCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              className="p-1.5 rounded-lg border border-white/[0.08] bg-[#0F0F13] text-zinc-300 hover:text-white hover:bg-white/[0.08] disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
