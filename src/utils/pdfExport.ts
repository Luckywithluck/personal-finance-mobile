// src/utils/pdfExport.ts
// Generates and downloads a clean, un-slopped PDF financial statement.
// Supports native Android/iOS download & sharing as well as web print/download.

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { localDb } from '../storage/localDatabase';
import { formatINR } from './formatters';
import { format } from 'date-fns';

export async function exportTransactionsToPDF(): Promise<string> {
  const [txs, user, summary] = await Promise.all([
    localDb.getTransactions(),
    localDb.getUser(),
    localDb.getDashboardSummary(),
  ]);

  const generatedDate = format(new Date(), 'dd MMMM yyyy, hh:mm a');

  // Sort descending by date
  const sortedTxs = [...txs].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const tableRowsHtml = sortedTxs
    .map((t, idx) => {
      const isIncome = t.type === 'income';
      const formattedDate = format(new Date(t.date), 'dd MMM yyyy');
      const amountStr = (isIncome ? '+' : '−') + formatINR(t.amount, { showSign: false });
      const amountColor = isIncome ? '#16A34A' : '#111827';
      const badgeBg = isIncome ? '#DCFCE7' : '#F3F4F6';
      const badgeColor = isIncome ? '#166534' : '#4B5563';

      return `
        <tr style="border-bottom: 1px solid #E5E7EB; ${idx % 2 === 1 ? 'background-color: #F9FAFB;' : ''}">
          <td style="padding: 10px 14px; font-size: 13px; color: #4B5563; white-space: nowrap;">${formattedDate}</td>
          <td style="padding: 10px 14px;">
            <div style="font-weight: 600; font-size: 14px; color: #111827;">${t.title}</div>
            ${t.notes ? `<div style="font-size: 11px; color: #6B7280; margin-top: 2px;">${t.notes}</div>` : ''}
          </td>
          <td style="padding: 10px 14px; font-size: 13px; color: #374151;">${t.category?.name ?? 'General'}</td>
          <td style="padding: 10px 14px; text-align: center;">
            <span style="display: inline-block; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; background-color: ${badgeBg}; color: ${badgeColor}; text-transform: uppercase; letter-spacing: 0.5px;">
              ${t.type}
            </span>
          </td>
          <td style="padding: 10px 14px; text-align: right; font-weight: 700; font-size: 14px; font-family: monospace; color: ${amountColor}; white-space: nowrap;">
            ${amountStr}
          </td>
        </tr>
      `;
    })
    .join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8" />
      <title>Personal Financial Statement</title>
      <style>
        @page {
          margin: 15mm 15mm 20mm 15mm;
          size: A4 portrait;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #111827;
          margin: 0;
          padding: 24px;
          background-color: #FFFFFF;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #111827;
          padding-bottom: 18px;
          margin-bottom: 24px;
        }
        .title {
          font-size: 24px;
          font-weight: 800;
          letter-spacing: -0.5px;
          color: #111827;
          margin: 0;
        }
        .subtitle {
          font-size: 13px;
          color: #6B7280;
          margin-top: 4px;
        }
        .meta-right {
          text-align: right;
          font-size: 12px;
          color: #4B5563;
        }
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 28px;
        }
        .summary-card {
          background-color: #F9FAFB;
          border: 1px solid #E5E7EB;
          border-radius: 10px;
          padding: 14px 16px;
        }
        .summary-label {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          color: #6B7280;
          letter-spacing: 0.5px;
        }
        .summary-val {
          font-size: 18px;
          font-weight: 800;
          margin-top: 6px;
          font-family: monospace;
          color: #111827;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 8px;
        }
        th {
          background-color: #111827;
          color: #FFFFFF;
          padding: 10px 14px;
          font-size: 12px;
          font-weight: 600;
          text-align: left;
          letter-spacing: 0.5px;
        }
        th.text-right {
          text-align: right;
        }
        th.text-center {
          text-align: center;
        }
        .footer {
          margin-top: 32px;
          padding-top: 16px;
          border-top: 1px solid #E5E7EB;
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: #9CA3AF;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1 class="title">Personal Expense Statement</h1>
          <div class="subtitle">Personal ledger report for ${user.full_name}</div>
        </div>
        <div class="meta-right">
          <div><strong>Generated:</strong> ${generatedDate}</div>
          <div><strong>Records:</strong> ${sortedTxs.length} items</div>
          <div><strong>Currency:</strong> ${user.currency} (INR)</div>
        </div>
      </div>

      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-label">Total Income</div>
          <div class="summary-val" style="color: #16A34A;">${formatINR(summary.total_income)}</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Total Expenses</div>
          <div class="summary-val" style="color: #DC2626;">${formatINR(summary.total_expense)}</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Net Savings</div>
          <div class="summary-val">${formatINR(summary.savings)}</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Total Entries</div>
          <div class="summary-val">${sortedTxs.length}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Merchant / Description</th>
            <th>Category</th>
            <th class="text-center">Type</th>
            <th class="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
      </table>

      <div class="footer">
        <div>Expense Tracker · Offline Personal Mobile Edition</div>
        <div>Confidential & Personal</div>
      </div>
    </body>
    </html>
  `;

  // 1. Generate local PDF file
  const { uri } = await Print.printToFileAsync({
    html: htmlContent,
    base64: false,
  });

  // 2. Open native download/share dialog
  if (Platform.OS === 'web') {
    // Web: open in new tab or download
    if (typeof window !== 'undefined') {
      window.open(uri, '_blank');
    }
  } else {
    // Android / iOS: invoke native share sheet allowing "Save to Downloads / Files"
    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: 'Download Transaction History PDF',
      });
    }
  }

  return uri;
}

