"use client";

import { useState, useRef, useCallback } from "react";
import { Trash2, Plus, Download, Upload, Pen } from "lucide-react";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface LineItem {
  id: string;
  description: string;
  qty: number;
  price: number;
}

interface InvoiceData {
  fromCompany: string;
  fromAddress: string;
  toName: string;
  toEmail: string;
  toAddress: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  items: LineItem[];
  taxRate: number;
  discountPercent: number;
  notes: string;
  paidAmount: number;
  signatureUrl: string | null;
  signerName: string;
  signerTitle: string;
}

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(amount);

const DISCOUNT_OPTIONS = [0, 5, 10, 15];

const initialData: InvoiceData = {
  fromCompany: "PT Nusantara Digital",
  fromAddress: "Jl. Sudirman No. 45, Lantai 12\nJakarta Selatan, DKI Jakarta 12190",
  toName: "CV Maju Bersama",
  toEmail: "finance@majubersama.co.id",
  toAddress: "Jl. Gatot Subroto No. 88\nBandung, Jawa Barat 40262",
  invoiceNumber: "INV-2026-0042",
  issueDate: "2026-05-28",
  dueDate: "2026-06-28",
  items: [
    { id: "1", description: "Desain & Pengembangan Website Company Profile", qty: 1, price: 15000000 },
    { id: "2", description: "Paket SEO Optimasi 3 Bulan", qty: 1, price: 7500000 },
    { id: "3", description: "Hosting & Domain (.co.id) - 1 Tahun", qty: 1, price: 1200000 },
    { id: "4", description: "Desain Logo & Brand Identity", qty: 1, price: 5000000 },
    { id: "5", description: "Maintenance Bulanan Website", qty: 6, price: 750000 },
  ],
  taxRate: 11,
  discountPercent: 5,
  notes: "Pembayaran dilakukan dalam 30 hari setelah invoice diterbitkan.\nTransfer ke: Bank BCA | No. Rek: 123-456-7890\nA/N: PT Nusantara Digital",
  paidAmount: 15000000,
  signatureUrl: null,
  signerName: "Ahmad Wijaya",
  signerTitle: "Direktur Utama",
};

export default function Home() {
  const [data, setData] = useState<InvoiceData>(initialData);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);

  const update = (field: keyof InvoiceData, value: string | number | null) =>
    setData((prev) => ({ ...prev, [field]: value }));

  const updateItem = (id: string, field: keyof LineItem, value: string | number) =>
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));

  const addItem = () => {
    if (data.items.length >= 50) return; // Prevent memory exhaustion
    setData((prev) => ({
      ...prev,
      items: [...prev.items, { id: Date.now().toString(), description: "", qty: 1, price: 0 }],
    }));
  };

  const removeItem = (id: string) =>
    setData((prev) => ({ ...prev, items: prev.items.filter((i) => i.id !== id) }));

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type — only raster images allowed (no SVG to prevent XSS)
    const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
    if (!ALLOWED_TYPES.includes(file.type)) {
      alert("Format tidak didukung. Gunakan PNG, JPG, atau WebP.");
      return;
    }

    // Validate file size — max 2MB
    const MAX_SIZE = 2 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      alert("Ukuran file maksimal 2MB.");
      return;
    }

    // Revoke previous object URL to prevent memory leak
    if (data.signatureUrl) URL.revokeObjectURL(data.signatureUrl);

    // Use object URL (safer than data URL, no base64 in DOM)
    const url = URL.createObjectURL(file);
    update("signatureUrl", url);
  };

  const downloadPdf = useCallback(async () => {
    if (!invoiceRef.current) return;
    const canvas = await html2canvas(invoiceRef.current, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const w = pdf.internal.pageSize.getWidth();
    const h = (canvas.height * w) / canvas.width;
    pdf.addImage(imgData, "PNG", 0, 0, w, h);
    // Sanitize filename: strip path traversal chars, limit length
    const safeName = (data.invoiceNumber || "invoice")
      .replace(/[^a-zA-Z0-9\-_]/g, "_")
      .slice(0, 50);
    pdf.save(`${safeName}.pdf`);
  }, [data.invoiceNumber]);

  const subtotal = data.items.reduce((sum, i) => sum + i.qty * i.price, 0);
  const discount = subtotal * (data.discountPercent / 100);
  const tax = (subtotal - discount) * (data.taxRate / 100);
  const total = subtotal - discount + tax;
  const balance = total - data.paidAmount;

  return (
    <div className="flex flex-col lg:flex-row min-h-screen lg:h-screen" suppressHydrationWarning>
      {/* LEFT PANEL - Editor */}
      <div className="w-full lg:w-1/2 lg:overflow-y-auto bg-slate-50 p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-teal-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">IN</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Buat Invoice</h1>
        </div>

        {/* Dari (Penerbit) */}
        <Card className="border-l-4 border-l-teal-500">
          <CardHeader>
            <CardTitle className="text-teal-800">Dari (Penerbit)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Nama Perusahaan</label>
              <Input value={data.fromCompany} onChange={(e) => update("fromCompany", e.target.value)} maxLength={100} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Alamat</label>
              <Textarea value={data.fromAddress} onChange={(e) => update("fromAddress", e.target.value)} rows={2} maxLength={300} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Unggah Logo</label>
              <div className="h-16 rounded-lg border-2 border-dashed border-teal-200 bg-teal-50/50 flex items-center justify-center text-xs text-teal-500">
                Seret & lepas logo di sini (segera hadir)
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Kepada (Klien) */}
        <Card className="border-l-4 border-l-sky-500">
          <CardHeader>
            <CardTitle className="text-sky-800">Kepada (Klien)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Nama Klien</label>
              <Input value={data.toName} onChange={(e) => update("toName", e.target.value)} maxLength={100} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Email</label>
              <Input type="email" value={data.toEmail} onChange={(e) => update("toEmail", e.target.value)} maxLength={254} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Alamat</label>
              <Textarea value={data.toAddress} onChange={(e) => update("toAddress", e.target.value)} rows={2} maxLength={300} />
            </div>
          </CardContent>
        </Card>

        {/* Detail */}
        <Card className="border-l-4 border-l-indigo-500">
          <CardHeader>
            <CardTitle className="text-indigo-800">Detail Invoice</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Nomor Invoice</label>
              <Input value={data.invoiceNumber} onChange={(e) => update("invoiceNumber", e.target.value)} maxLength={50} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Tanggal Terbit</label>
              <Input type="date" value={data.issueDate} onChange={(e) => update("issueDate", e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Jatuh Tempo</label>
              <Input type="date" value={data.dueDate} onChange={(e) => update("dueDate", e.target.value)} />
            </div>
          </CardContent>
        </Card>

        {/* Daftar Produk */}
        <Card className="border-l-4 border-l-emerald-500">
          <CardHeader>
            <CardTitle className="text-emerald-800">Daftar Produk / Layanan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.items.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-center gap-2 p-2 sm:p-0 rounded-lg sm:rounded-none bg-slate-50 sm:bg-transparent">
                <Input
                  className="flex-1"
                  placeholder="Deskripsi produk"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, "description", e.target.value)}
                  maxLength={150}
                />
                <div className="flex items-center gap-2">
                  <Input
                    className="w-20 sm:w-16"
                    type="number"
                    placeholder="Qty"
                    min={0}
                    max={99999}
                    value={item.qty}
                    onChange={(e) => updateItem(item.id, "qty", Math.max(0, Number(e.target.value)))}
                  />
                  <Input
                    className="flex-1 sm:w-32 sm:flex-none"
                    type="number"
                    placeholder="Harga"
                    min={0}
                    value={item.price}
                    onChange={(e) => updateItem(item.id, "price", Math.max(0, Number(e.target.value)))}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 shrink-0"
                    onClick={() => removeItem(item.id)}
                    aria-label="Hapus item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            <Button variant="outline" size="sm" className="mt-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50" onClick={addItem}>
              <Plus className="h-4 w-4 mr-1" /> Tambah Produk
            </Button>
          </CardContent>
        </Card>

        {/* Total & Catatan */}
        <Card className="border-l-4 border-l-amber-500">
          <CardHeader>
            <CardTitle className="text-amber-800">Total & Catatan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-500">Tarif PPN (%)</label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={data.taxRate}
                  onChange={(e) => update("taxRate", Math.min(100, Math.max(0, Number(e.target.value))))}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500">Diskon (%)</label>
                <div className="flex gap-1.5 mt-0.5">
                  {DISCOUNT_OPTIONS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => update("discountPercent", pct)}
                      className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                        data.discountPercent === pct
                          ? "bg-amber-500 text-white shadow-sm"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Jumlah Sudah Dibayar (Rp)</label>
              <Input
                type="number"
                min={0}
                value={data.paidAmount}
                onChange={(e) => update("paidAmount", Math.max(0, Number(e.target.value)))}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Syarat Pembayaran / Catatan</label>
              <Textarea
                value={data.notes}
                onChange={(e) => update("notes", e.target.value)}
                rows={3}
                maxLength={500}
              />
            </div>
          </CardContent>
        </Card>

        {/* Tanda Tangan */}
        <Card className="border-l-4 border-l-violet-500">
          <CardHeader>
            <CardTitle className="text-violet-800">Tanda Tangan Pemilik</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-500">Nama Penandatangan</label>
                <Input value={data.signerName} onChange={(e) => update("signerName", e.target.value)} maxLength={80} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500">Jabatan</label>
                <Input value={data.signerTitle} onChange={(e) => update("signerTitle", e.target.value)} maxLength={80} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Unggah Tanda Tangan</label>
              <input
                ref={signatureInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleSignatureUpload}
              />
              {data.signatureUrl ? (
                <div className="relative mt-1 group">
                  <div className="h-20 rounded-lg border border-violet-200 bg-violet-50/30 flex items-center justify-center p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={data.signatureUrl} alt="Tanda tangan" className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="absolute inset-0 bg-black/40 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button size="sm" variant="secondary" className="text-xs" onClick={() => signatureInputRef.current?.click()}>
                      Ganti
                    </Button>
                    <Button size="sm" variant="destructive" className="text-xs" onClick={() => update("signatureUrl", null)}>
                      Hapus
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => signatureInputRef.current?.click()}
                  className="mt-1 w-full h-20 rounded-lg border-2 border-dashed border-violet-200 bg-violet-50/50 flex flex-col items-center justify-center gap-1 text-violet-500 hover:border-violet-400 hover:bg-violet-50 transition-colors"
                >
                  <Upload className="h-5 w-5" />
                  <span className="text-xs font-medium">Klik untuk unggah tanda tangan</span>
                  <span className="text-[10px] text-violet-400">PNG transparan disarankan</span>
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* RIGHT PANEL - Live Preview */}
      <div className="w-full lg:w-1/2 bg-slate-200 p-4 sm:p-6 lg:p-10 lg:overflow-y-auto flex flex-col items-center">
        <div className="lg:sticky lg:top-0 w-full max-w-[595px]">
          {/* A4 Paper */}
          <div ref={invoiceRef} className="bg-white shadow-xl aspect-[1/1.414] w-full p-8 sm:p-10 flex flex-col text-[10px] sm:text-xs leading-relaxed rounded-sm">
            {/* Teal header bar */}
            <div className="h-1.5 bg-gradient-to-r from-teal-500 to-emerald-400 -mx-8 sm:-mx-10 -mt-8 sm:-mt-10 rounded-t-sm mb-6" />

            {/* Header */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-sm sm:text-base font-bold text-slate-900">{data.fromCompany || "Nama Perusahaan"}</p>
                <p className="text-slate-500 whitespace-pre-line mt-1">{data.fromAddress}</p>
              </div>
              <div className="text-right">
                <h2 className="text-xl sm:text-2xl font-bold text-teal-700 tracking-tight">INVOICE</h2>
                <p className="text-slate-600 font-medium mt-1">{data.invoiceNumber}</p>
                <p className="text-slate-500">Terbit: {data.issueDate}</p>
                <p className="text-slate-500">Jatuh Tempo: {data.dueDate}</p>
              </div>
            </div>

            {/* Tagihan Kepada */}
            <div className="mb-6 bg-slate-50 rounded-md p-3 -mx-1">
              <p className="text-teal-600 uppercase text-[9px] font-semibold tracking-wider mb-1">Tagihan Kepada</p>
              <p className="font-medium text-slate-900">{data.toName}</p>
              <p className="text-slate-500">{data.toEmail}</p>
              <p className="text-slate-500 whitespace-pre-line">{data.toAddress}</p>
            </div>

            {/* Table */}
            <div className="flex-1">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-teal-100">
                    <th className="text-left py-2 font-semibold text-teal-700">Deskripsi</th>
                    <th className="text-right py-2 font-semibold text-teal-700 w-10">Qty</th>
                    <th className="text-right py-2 font-semibold text-teal-700 w-24">Harga</th>
                    <th className="text-right py-2 font-semibold text-teal-700 w-24">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item, idx) => (
                    <tr key={item.id} className={idx % 2 === 0 ? "bg-slate-50/50" : ""}>
                      <td className="py-2 text-slate-800">{item.description || "—"}</td>
                      <td className="py-2 text-right text-slate-600">{item.qty}</td>
                      <td className="py-2 text-right text-slate-600">{formatRupiah(item.price)}</td>
                      <td className="py-2 text-right text-slate-900 font-medium">
                        {formatRupiah(item.qty * item.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer: Signature + Totals */}
            <div className="flex justify-between items-end mt-4 pt-4 border-t border-slate-200">
              {/* Signature area — Kledo style */}
              <div className="flex flex-col items-center">
                {data.signatureUrl ? (
                  <div className="h-12 sm:h-14 mb-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={data.signatureUrl} alt="Tanda tangan" className="h-full object-contain" />
                  </div>
                ) : (
                  <div className="h-12 sm:h-14 mb-1 flex items-center justify-center">
                    <Pen className="h-5 w-5 text-slate-300" />
                  </div>
                )}
                <div className="border-t border-slate-400 pt-0.5 px-4 text-center">
                  <p className="font-semibold text-slate-800">{data.signerName}</p>
                  <p className="text-slate-500">{data.signerTitle}</p>
                </div>
              </div>

              {/* Totals */}
              <div className="text-right space-y-0.5">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="text-slate-800">{formatRupiah(subtotal)}</span>
                </div>
                {data.discountPercent > 0 && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Diskon ({data.discountPercent}%)</span>
                    <span className="text-rose-500">-{formatRupiah(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">PPN ({data.taxRate}%)</span>
                  <span className="text-slate-800">{formatRupiah(tax)}</span>
                </div>
                <div className="flex justify-between gap-4 pt-1.5 mt-1 border-t-2 border-teal-200 font-bold text-sm">
                  <span className="text-slate-700">Total</span>
                  <span className="text-teal-700">{formatRupiah(total)}</span>
                </div>
                {data.paidAmount > 0 && (
                  <div className="flex justify-between gap-4 pt-1">
                    <span className="text-slate-500">Sudah Dibayar</span>
                    <span className="text-emerald-600">-{formatRupiah(data.paidAmount)}</span>
                  </div>
                )}
                {data.paidAmount > 0 && (
                  <div className="flex justify-between gap-4 pt-1.5 mt-1 border-t-2 border-amber-300 font-bold text-sm">
                    <span className="text-slate-700">Sisa Tagihan</span>
                    <span className={balance <= 0 ? "text-emerald-600" : "text-amber-600"}>{formatRupiah(Math.max(0, balance))}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Notes at bottom */}
            {data.notes && (
              <div className="mt-3 pt-3 border-t border-dashed border-slate-200">
                <p className="text-teal-600 uppercase text-[9px] font-semibold tracking-wider mb-0.5">Catatan</p>
                <p className="text-slate-500 whitespace-pre-line">{data.notes}</p>
              </div>
            )}
          </div>

          {/* Download Button */}
          <div className="mt-4 flex justify-center">
            <Button className="bg-amber-500 hover:bg-amber-600 text-white font-semibold shadow-md" onClick={downloadPdf}>
              <Download className="h-4 w-4 mr-2" /> Unduh PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
