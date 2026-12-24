import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function ok(data, init = {}) {
  return NextResponse.json({ ok: true, data }, { status: init.status || 200, ...init });
}

export function fail(message, status = 400, details = undefined) {
  return NextResponse.json(
    { ok: false, error: message, ...(details ? { details } : {}) },
    { status }
  );
}

export function handleApiError(err) {
  if (err instanceof ZodError) {
    const issues = err.issues.map((i) => ({
      path: i.path.join('.'),
      message: i.message,
    }));
    return fail(issues[0]?.message || 'Validation failed', 400, issues);
  }
  if (err?.statusCode) {
    return fail(err.message || 'Request failed', err.statusCode);
  }
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    return fail(`Duplicate ${field}: a record with this value already exists.`, 409);
  }
  if (err?.name === 'CastError') {
    return fail('Invalid identifier provided.', 400);
  }
  if (err?.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return fail(first?.message || 'Database validation failed', 400);
  }
  console.error('[WMS API Error]', err);
  return fail(
    process.env.NODE_ENV === 'production'
      ? 'An internal server error occurred.'
      : err?.message || 'Internal server error',
    500
  );
}

export function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function sanitizeString(str = '') {
  return String(str).replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export function parsePagination(searchParams) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '20', 10) || 20));
  const skip = (page - 1) * limit;
  const search = sanitizeString(searchParams.get('search') || '');
  const sortBy = sanitizeString(searchParams.get('sortBy') || 'createdAt');
  const sortDir = searchParams.get('sortDir') === 'asc' ? 1 : -1;
  return { page, limit, skip, search, sortBy, sortDir };
}

export function formatCurrency(amount = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function formatNumber(num = 0, decimals = 0) {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(num) || 0);
}

export function getCurrentFinancialYear(date = new Date()) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  if (month >= 4) {
    return `${year}-${String(year + 1).slice(-2)}`;
  }
  return `${year - 1}-${String(year).slice(-2)}`;
}

export function calculateLineTotals(items = []) {
  let subtotal = 0;
  let discountTotal = 0;
  let taxTotal = 0;

  const computed = items.map((item) => {
    const qty = Number(item.quantity ?? item.quotedQty ?? 0);
    const price = Number(item.unitPrice ?? 0);
    const gross = qty * price;
    const discountPct = Number(item.discountPercent ?? 0);
    const discountAmount = Number(((gross * discountPct) / 100).toFixed(2));
    const taxable = gross - discountAmount;
    const taxPct = Number(item.taxPercent ?? 0);
    const taxAmount = Number(((taxable * taxPct) / 100).toFixed(2));
    const lineTotal = Number((taxable + taxAmount).toFixed(2));

    subtotal += gross;
    discountTotal += discountAmount;
    taxTotal += taxAmount;

    return {
      ...item,
      discountAmount,
      taxAmount,
      lineTotal,
    };
  });

  return {
    items: computed,
    subtotal: Number(subtotal.toFixed(2)),
    discountTotal: Number(discountTotal.toFixed(2)),
    taxTotal: Number(taxTotal.toFixed(2)),
    grandTotal: Number((subtotal - discountTotal + taxTotal).toFixed(2)),
  };
}
