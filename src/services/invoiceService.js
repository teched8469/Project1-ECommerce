import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { config } from '../config/index.js';
import { getSettings } from './settingsService.js';

// Built-in PDF fonts have no ₹ symbol, so the invoice uses "Rs."
const money = (n) => `Rs. ${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function streamInvoice(order, res) {
  const s = await getSettings();
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${order.invoice?.invoiceNumber || order.orderNumber}.pdf"`);
  doc.pipe(res);

  const blue = '#1d4ed8', grey = '#64748b', dark = '#0f172a';
  let y = 50;

  // Header: logo (if available) + business details
  let textX = 50;
  if (s.logoUrl?.startsWith('/uploads/')) {
    const file = path.join(config.uploadDir, path.basename(s.logoUrl));
    if (fs.existsSync(file) && !file.endsWith('.webp')) { // pdfkit supports JPG/PNG only
      try { doc.image(file, 50, y, { fit: [60, 60] }); textX = 120; } catch { /* ignore bad logo */ }
    }
  }
  doc.fillColor(blue).font('Helvetica-Bold').fontSize(20).text(s.businessName, textX, y);
  doc.fillColor(grey).font('Helvetica').fontSize(9);
  [s.address, s.phone && `Phone: ${s.phone}`, s.email, s.gstin && `GSTIN: ${s.gstin}`].filter(Boolean).forEach((l) => doc.text(l, textX));
  doc.fillColor(dark).font('Helvetica-Bold').fontSize(16).text('ORDER CONFIRMATION', 350, y, { width: 195, align: 'right' });
  doc.font('Helvetica').fontSize(9).fillColor(grey)
    .text(`Order No: ${order.orderNumber}`, 350, y + 24, { width: 195, align: 'right' })
    .text(`Slip No: ${order.invoice?.invoiceNumber || '-'}`, { width: 195, align: 'right' })
    .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`, { width: 195, align: 'right' });

  y = Math.max(doc.y, 130) + 15;
  doc.moveTo(50, y).lineTo(545, y).strokeColor('#cbd5e1').stroke();
  y += 15;

  // Customer + status
  doc.fillColor(blue).font('Helvetica-Bold').fontSize(10).text('Deliver to', 50, y);
  doc.fillColor(dark).font('Helvetica').fontSize(10)
    .text(`${order.customerName}\nPhone: ${order.customerPhone}\n${order.deliveryAddress}`, 50, y + 14, { width: 260 });
  const left = doc.y;
  doc.fillColor(blue).font('Helvetica-Bold').text('Status', 340, y);
  doc.fillColor(dark).font('Helvetica')
    .text(`Order status: ${order.status}`, 340, y + 14)
    .text(`Payment status: ${order.paymentStatus === 'PAID' ? 'PAID' : 'PENDING'}`);
  if (order.paymentStatus !== 'PAID')
    doc.fillColor('#b45309').fontSize(9).text('Payment is pending. Our team will contact you to discuss and confirm payment.', 340, doc.y + 4, { width: 205 });
  y = Math.max(left, doc.y) + 20;

  // Items table
  const cols = { n: 50, qty: 330, price: 385, total: 465 };
  const header = (yy) => {
    doc.rect(50, yy, 495, 22).fill(blue);
    doc.fillColor('#fff').font('Helvetica-Bold').fontSize(9)
      .text('Product', cols.n + 8, yy + 7).text('Qty', cols.qty, yy + 7, { width: 40, align: 'right' })
      .text('Price', cols.price, yy + 7, { width: 70, align: 'right' }).text('Subtotal', cols.total, yy + 7, { width: 72, align: 'right' });
    return yy + 28;
  };
  y = header(y);
  doc.font('Helvetica').fontSize(9.5).fillColor(dark);
  order.items.forEach((it, i) => {
    if (y > 740) { doc.addPage(); y = header(50); doc.font('Helvetica').fontSize(9.5).fillColor(dark); }
    const h = Math.max(18, doc.heightOfString(it.productName, { width: 265 }) + 6);
    if (i % 2 === 0) doc.rect(50, y - 3, 495, h).fill('#f1f5f9');
    doc.fillColor(dark).text(it.productName, cols.n + 8, y, { width: 265 })
      .text(String(it.quantity), cols.qty, y, { width: 40, align: 'right' })
      .text(money(it.unitPrice), cols.price, y, { width: 70, align: 'right' })
      .text(money(it.lineTotal), cols.total, y, { width: 72, align: 'right' });
    y += h;
  });

  if (y > 700) { doc.addPage(); y = 50; }
  y += 8;
  doc.moveTo(330, y).lineTo(545, y).strokeColor('#cbd5e1').stroke();
  doc.font('Helvetica').fillColor(grey).text('Subtotal', 330, y + 8).text(money(order.subtotal), 465, y + 8, { width: 72, align: 'right' });
  doc.font('Helvetica-Bold').fontSize(12).fillColor(dark).text('Total', 330, y + 26).text(money(order.total), 440, y + 26, { width: 97, align: 'right' });
  doc.font('Helvetica').fontSize(8.5).fillColor(grey).text('Delivery charges (if any) are confirmed by our team.', 330, y + 46, { width: 215, align: 'right' });

  if (order.notes) doc.fontSize(9).fillColor(dark).text(`Order instructions: ${order.notes}`, 50, y + 70, { width: 495 });
  doc.fontSize(8.5).fillColor(grey).text(s.invoiceNote, 50, Math.max(doc.y + 20, y + 100), { width: 495 });
  doc.end();
}
