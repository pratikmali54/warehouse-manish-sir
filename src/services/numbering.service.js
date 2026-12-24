import DocumentSequence from '@/models/DocumentSequence';
import { DOCUMENT_TYPES, DEFAULT_COMPANY_ID } from '@/lib/constants';
import { getCurrentFinancialYear } from '@/lib/utilities/api';

/**
 * Concurrently safe atomic document number generator using MongoDB findOneAndUpdate + $inc.
 * Prevents duplicate sequence numbers even under parallel requests.
 */
export async function generateDocumentNumber(docType, options = {}) {
  const {
    companyId = DEFAULT_COMPANY_ID,
    session = null,
    financialYear = getCurrentFinancialYear(),
  } = options;

  const upper = String(docType).toUpperCase();
  const meta = DOCUMENT_TYPES[upper] || { prefix: upper };

  const seq = await DocumentSequence.findOneAndUpdate(
    { companyId, docType: upper, financialYear },
    {
      $setOnInsert: {
        prefix: meta.prefix,
        padding: 6,
        includeFinancialYear: false,
        separator: '-',
        status: 'Active',
      },
      $inc: { nextNumber: 1 },
    },
    {
      upsert: true,
      new: true,
      session: session || undefined,
    }
  );

  // Subtract 1 because $inc returned the incremented value (first doc gets 1)
  const currentNum = seq.nextNumber - 1;
  const padded = String(currentNum).padStart(seq.padding || 6, '0');
  const sep = seq.separator || '-';
  if (seq.includeFinancialYear) {
    return `${seq.prefix}${sep}${financialYear}${sep}${padded}`;
  }
  return `${seq.prefix}${sep}${padded}`;
}
