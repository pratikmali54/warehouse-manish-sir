'use client';

import { useState, useMemo } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, PackageOpen, Search } from 'lucide-react';
import styles from '@/components/layout/wms.module.css';

export default function DataTable({
  data = [],
  columns = [],
  loading = false,
  searchPlaceholder = 'Search records...',
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your filters or create a new record.',
  toolbarExtra = null,
  pageSize = 15,
  onSearchChange = null,
}) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState([]);

  const memoData = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const memoCols = useMemo(() => columns, [columns]);

  const table = useReactTable({
    data: memoData,
    columns: memoCols,
    state: {
      globalFilter,
      sorting,
    },
    onGlobalFilterChange: (val) => {
      setGlobalFilter(val);
      onSearchChange?.(val);
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize },
    },
  });

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableToolbar}>
        <div className={styles.searchInputWrap}>
          <Search size={14} className={styles.searchInputIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder={searchPlaceholder}
            value={globalFilter ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              setGlobalFilter(v);
              onSearchChange?.(v);
            }}
          />
        </div>
        {toolbarExtra && <div className={styles.toolbarGroup}>{toolbarExtra}</div>}
      </div>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      style={{ cursor: canSort ? 'pointer' : 'default' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && header.column.columnDef.header !== '' && (
                          <ArrowUpDown size={11} style={{ opacity: 0.45 }} />
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`sk-${idx}`}>
                  <td colSpan={Math.max(columns.length, 1)}>
                    <div
                      style={{
                        height: 16,
                        width: `${65 + (idx % 3) * 10}%`,
                        borderRadius: 6,
                        background: 'var(--system-tertiary-bg)',
                        opacity: 0.55,
                      }}
                    />
                  </td>
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={Math.max(columns.length, 1)}>
                  <div className={styles.emptyState}>
                    <PackageOpen size={30} style={{ opacity: 0.45 }} />
                    <div className={styles.emptyTitle}>{emptyTitle}</div>
                    <div className={styles.emptyDesc}>{emptyDescription}</div>
                  </div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.tableFooter}>
        <span>
          Showing {table.getRowModel().rows.length} of {table.getFilteredRowModel().rows.length} records
        </span>
        <div className={styles.actionRow}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft size={14} /> Prev
          </button>
          <span style={{ padding: '0 6px' }}>
            Page {table.getState().pagination.pageIndex + 1} / {Math.max(table.getPageCount(), 1)}
          </span>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
