import jsPDF from "jspdf";
import logoSrc from "@/assets/logo.jpeg";

export interface TicketPdfData {
  bookingRef: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventImageUrl: string | null;
  tierName: string | null;
  price: number;
  currency: string;
  ticketCodes: string[];
  buyerName: string;
}

async function loadImageAsBase64(url: string): Promise<string> {
  const res = await fetch(url, { mode: "cors" });
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function loadLocalImage(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/jpeg", 0.9));
    };
    img.onerror = reject;
    img.src = src;
  });
}

function qrUrl(code: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(code)}&format=png&margin=8`;
}

export async function generateTicketPdf(data: TicketPdfData): Promise<void> {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" });
  const pageW = doc.internal.pageSize.getWidth();   // 210
  const pageH = doc.internal.pageSize.getHeight();   // 148

  // Load assets
  const logoBase64 = await loadLocalImage(logoSrc);

  let eventImgBase64: string | null = null;
  if (data.eventImageUrl) {
    try { eventImgBase64 = await loadImageAsBase64(data.eventImageUrl); } catch { /* skip */ }
  }

  const qrImages: string[] = [];
  for (const code of data.ticketCodes) {
    try { qrImages.push(await loadImageAsBase64(qrUrl(code))); } catch { qrImages.push(""); }
  }

  const GREEN = "#22c55e";
  const DARK = "#111827";
  const GRAY = "#6b7280";
  const LIGHT_BG = "#f9fafb";
  const now = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

  for (let i = 0; i < data.ticketCodes.length; i++) {
    if (i > 0) doc.addPage();

    // ── Background
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageW, pageH, "F");

    // ── Top green bar
    doc.setFillColor(34, 197, 94);
    doc.rect(0, 0, pageW, 3, "F");

    // ── Logo (top-left)
    try { doc.addImage(logoBase64, "JPEG", 8, 7, 28, 10); } catch { /* skip */ }

    // ── Order ref (top-right)
    doc.setFontSize(7);
    doc.setTextColor(GRAY);
    doc.text(`COMMANDE N°`, pageW - 8, 10, { align: "right" });
    doc.setFontSize(9);
    doc.setTextColor(DARK);
    doc.setFont("helvetica", "bold");
    doc.text(data.bookingRef.slice(0, 8).toUpperCase(), pageW - 8, 15, { align: "right" });
    doc.setFontSize(7);
    doc.setTextColor(GRAY);
    doc.setFont("helvetica", "normal");
    doc.text(`Billet ${i + 1} / ${data.ticketCodes.length}`, pageW - 8, 19, { align: "right" });

    // ── Separator
    const sepY = 23;
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.3);
    doc.line(8, sepY, pageW - 8, sepY);

    // ── Main content area
    const contentY = 27;
    const leftColW = 80;
    const rightColX = leftColW + 16;

    // ── Event Image (left)
    if (eventImgBase64) {
      const imgH = 68;
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.5);
      doc.roundedRect(8, contentY, leftColW, imgH, 3, 3);
      try {
        doc.addImage(eventImgBase64, "JPEG", 8.5, contentY + 0.5, leftColW - 1, imgH - 1);
      } catch { /* skip */ }

      // Title overlay on image
      doc.setFillColor(0, 0, 0);
      doc.setGState(new (doc as any).GState({ opacity: 0.55 }));
      doc.roundedRect(8, contentY + imgH - 18, leftColW, 18, 0, 0, "F");
      doc.setGState(new (doc as any).GState({ opacity: 1 }));
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      const titleLines = doc.splitTextToSize(data.eventTitle, leftColW - 6);
      doc.text(titleLines.slice(0, 2), 11, contentY + imgH - 7);
    } else {
      // No image: green box with title
      doc.setFillColor(34, 197, 94);
      doc.roundedRect(8, contentY, leftColW, 68, 3, 3, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      const titleLines = doc.splitTextToSize(data.eventTitle, leftColW - 10);
      doc.text(titleLines.slice(0, 3), 13, contentY + 25);
    }

    // ── QR Code (right)
    const qrSize = 52;
    const qrX = rightColX + ((pageW - rightColX - 8) / 2) - (qrSize / 2);
    const qrY = contentY + 2;
    if (qrImages[i]) {
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.5);
      doc.roundedRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, 2, 2);
      try { doc.addImage(qrImages[i], "PNG", qrX, qrY, qrSize, qrSize); } catch { /* skip */ }
    }

    // Ticket code below QR
    doc.setFontSize(5.5);
    doc.setFont("courier", "normal");
    doc.setTextColor(GRAY);
    const codeX = rightColX + (pageW - rightColX - 8) / 2;
    doc.text(data.ticketCodes[i], codeX, qrY + qrSize + 6, { align: "center" });

    // ── Details Table
    const tableY = contentY + 74;
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.3);
    doc.line(8, tableY, pageW - 8, tableY);

    // Title bar
    doc.setFillColor(249, 250, 251);
    doc.rect(8, tableY + 0.5, pageW - 16, 8, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(DARK);
    const titleBarText = [data.eventTitle, data.tierName, data.eventDate].filter(Boolean).join(" — ");
    doc.text(doc.splitTextToSize(titleBarText, pageW - 24)[0] || "", 12, tableY + 5.5);

    // Details grid
    const gridY = tableY + 11;
    const col1X = 12;
    const col2X = 58;
    const col3X = pageW / 2 + 8;
    const col4X = pageW / 2 + 54;
    const rowH = 7;

    const details: [string, string, string, string][] = [
      ["Catégorie", data.tierName || "Standard", "Billet N°", `${(i + 1).toString().padStart(3, "0")}`],
      ["Prix", data.price === 0 ? "Gratuit" : `${data.price} ${data.currency}`, "Lieu", data.eventLocation || "—"],
      ["Date", data.eventDate || "—", "Date d'achat", now],
      ["Acheteur", data.buyerName, "", ""],
    ];

    details.forEach(([l1, v1, l2, v2], row) => {
      const y = gridY + row * rowH;
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(GRAY);
      doc.text(l1, col1X, y);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(DARK);
      doc.text(doc.splitTextToSize(v1, 42)[0] || "", col2X, y);
      if (l2) {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(GRAY);
        doc.text(l2, col3X, y);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(DARK);
        doc.text(doc.splitTextToSize(v2, 42)[0] || "", col4X, y);
      }
    });

    // ── Footer
    doc.setFillColor(34, 197, 94);
    doc.rect(0, pageH - 6, pageW, 6, "F");
    doc.setFontSize(6);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text("SOLUTION BILLETTERIE © GO212.MA", pageW / 2, pageH - 2, { align: "center" });
  }

  doc.save(`go212-billets-${data.bookingRef.slice(0, 8).toUpperCase()}.pdf`);
}
