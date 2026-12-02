const PDFDocument = require("pdfkit");
const path = require("path");

const LOGO_PATH = path.resolve(
    __dirname,
    "../../../frontend/src/assets/images/logoH.png"
);

function cleanText(value) {
    return String(value ?? "—")
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function formatMoney(value) {
    const formatted = new Intl.NumberFormat("fr-FR", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(Number(value || 0));
    return `${formatted.replace(/[\u00a0\u202f]/g, " ")} MGA`;
}

function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return cleanText(value).slice(0, 10);
    return date.toLocaleDateString("fr-FR", { dateStyle: "long" });
}

function pageWidth(doc) {
    return doc.page.width - doc.page.margins.left - doc.page.margins.right;
}

function reportTitle(report, type) {
    if (type === "seance") {
        return `RAPPORT DE LA SÉANCE ${cleanText(report.numero_seance)} POUR ${cleanText(report.voamami_code)} — ${cleanText(report.voamami_nom)}`;
    }
    return `RAPPORT DE CLÔTURE DU CYCLE ${cleanText(report.numero_cycle)} POUR ${cleanText(report.voamami_code)} — ${cleanText(report.voamami_nom)}`;
}

function drawHeader(doc, report, type, sectionTitle = null) {
    const left = doc.page.margins.left;
    const width = pageWidth(doc);
    const rightColumnWidth = 250;
    const logoWidth = 165;
    const meta = type === "seance"
        ? [
            `VOAMAMI : ${cleanText(report.voamami_code)} — ${cleanText(report.voamami_nom)}`,
            `Cycle : ${cleanText(report.numero_cycle)}`,
            `Séance : S${cleanText(report.numero_seance)}`,
            `Date : ${formatDate(report.date_seance)}`
        ]
        : [
            `VOAMAMI : ${cleanText(report.voamami_code)} — ${cleanText(report.voamami_nom)}`,
            `Cycle : ${cleanText(report.numero_cycle)}`,
            `Clôturé le : ${formatDate(report.date_cloture)}`
        ];

    doc.image(LOGO_PATH, left, 30, { width: logoWidth });
    doc.font("Helvetica").fontSize(9).fillColor("black")
        .text(meta.join("\n"), left + width - rightColumnWidth, 28, {
            width: rightColumnWidth,
            align: "right",
            lineGap: 3
        });
    doc.font("Helvetica-Bold").fontSize(16).fillColor("black")
        .text(reportTitle(report, type), left, 91, {
            width,
            align: "center",
            lineBreak: false,
            ellipsis: true
        });

    if (sectionTitle) {
        doc.font("Helvetica-Bold").fontSize(12).fillColor("black")
            .text(cleanText(sectionTitle), left, 121, {
                width,
                align: "center"
            });
    }

    doc.strokeColor("#64748b")
        .moveTo(left, 151)
        .lineTo(left + width, 151)
        .stroke();
    doc.y = 165;
}

function createDocument(res, filename, title, report, type) {
    const doc = new PDFDocument({
        size: "A4",
        layout: "landscape",
        margins: { top: 165, right: 36, bottom: 42, left: 36 },
        bufferPages: true,
        info: { Title: title, Author: "VOAMAMI" }
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`
    );
    res.setHeader("Cache-Control", "private, no-store");
    doc.pipe(res);

    drawHeader(doc, report, type);
    return doc;
}

function startSectionPage(doc, report, type, title) {
    doc.addPage();
    drawHeader(doc, report, type, title);
}

function ensureSpace(doc, height = 72) {
    if (doc.y + height > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        doc.y = doc.page.margins.top;
    }
}

function drawSection(doc, title) {
    ensureSpace(doc, 55);
    doc.moveDown(0.5)
        .fillColor("black")
        .font("Helvetica-Bold")
        .fontSize(12)
        .text(cleanText(title));
    doc.moveDown(0.4);
}

function drawSummary(doc, entries) {
    const width = pageWidth(doc);
    doc.font("Helvetica").fontSize(9).fillColor("black").table({
        data: entries.map(([label, value]) => [
            {
                text: cleanText(label),
                type: "TH",
                scope: "row",
                font: { src: "Helvetica-Bold", family: "Helvetica-Bold" }
            },
            { text: cleanText(value), align: "right" }
        ]),
        columnStyles: [{ width: width * 0.52 }, { width: width * 0.48 }],
        maxWidth: width,
        defaultStyle: {
            backgroundColor: "white",
            border: 0.5,
            borderColor: "black",
            padding: 5,
            textColor: "black"
        }
    });
    doc.moveDown(0.25);
}

function drawTable(doc, columns, rows) {
    const availableWidth = pageWidth(doc);
    if (!rows?.length) {
        doc.fillColor("black").font("Helvetica").fontSize(9).text("Aucune opération enregistrée.");
        doc.moveDown(0.4);
        return;
    }

    const header = columns.map((column) => ({
        text: cleanText(column.label),
        type: "TH",
        scope: "column",
        font: { src: "Helvetica-Bold", family: "Helvetica-Bold" }
    }));
    const data = rows.map((row) => columns.map((column) => {
        const raw = row[column.key];
        const value = column.format ? column.format(raw, row) : cleanText(raw);
        return { text: cleanText(value) };
    }));
    const declaredWidth = columns.reduce((total, column) => total + column.width, 0);
    const widthScale = availableWidth / declaredWidth;

    doc.font("Helvetica").fontSize(8).fillColor("black").table({
        data: [header, ...data],
        columnStyles: columns.map((column) => ({ width: column.width * widthScale })),
        maxWidth: availableWidth,
        defaultStyle: {
            backgroundColor: "white",
            border: 0.5,
            borderColor: "black",
            padding: 4,
            textColor: "black"
        }
    });
    doc.moveDown(0.5);
}

function addPageNumbers(doc) {
    const range = doc.bufferedPageRange();
    for (let index = range.start; index < range.start + range.count; index += 1) {
        doc.switchToPage(index);
        const y = doc.page.height - 52;
        const left = doc.page.margins.left;
        const width = pageWidth(doc);
        doc.strokeColor("#64748b")
            .moveTo(left, y - 8)
            .lineTo(left + width, y - 8)
            .stroke();
        doc.fillColor("black").font("Helvetica").fontSize(8)
            .text(`VOAMAMI — ${index + 1} / ${range.count}`, left, y, {
                width,
                align: "right"
            });
    }
}

function sendPdf(doc) {
    addPageNumbers(doc);
    doc.end();
}

function generateSeancePdf(res, report) {
    const doc = createDocument(
        res,
        `rapport-seance-${report.seance_id}.pdf`,
        reportTitle(report, "seance"),
        report,
        "seance"
    );

    drawSection(doc, "Résumé financier et présence");
    drawSummary(doc, [
        ["Présents / absents / excusés", `${report.total_presents || 0} / ${report.total_absents || 0} / ${report.total_excuses || 0}`],
        ["Épargne collectée", formatMoney(report.total_epargne)],
        ["Cotisations sociales", formatMoney(report.total_cotisations_sociales)],
        ["Crédits accordés", formatMoney(report.total_credits)],
        ["Remboursements reçus", formatMoney(report.total_remboursements)],
        ["Pénalités encaissées", formatMoney(report.total_penalites)],
        ["Total des entrées de caisse", formatMoney(report.total_entrees)],
        ["Total des sorties de caisse", formatMoney(report.total_sorties)],
        ["Solde total de caisse du VOAMAMI après cette séance", formatMoney(report.solde_caisse_apres_seance)]
    ]);

    startSectionPage(doc, report, "seance", "Présences");
    drawTable(doc, [
        { key: "numero_membre", label: "N°", width: 40 },
        { key: "nom", label: "Membre", width: 230, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "statut", label: "Statut", width: 85 },
        { key: "observation", label: "Observation", width: 350 }
    ], report.presences);

    startSectionPage(doc, report, "seance", "Épargnes par membre");
    drawTable(doc, [
        { key: "numero_membre", label: "N°", width: 50 },
        { key: "nom", label: "Membre", width: 240, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "nombre_parts", label: "Parts", width: 90 },
        { key: "montant_total", label: "Montant de l’opération", width: 180, format: formatMoney },
        { key: "total_epargne_membre", label: "Total épargne du membre", width: 200, format: formatMoney }
    ], report.epargnes);

    startSectionPage(doc, report, "seance", "Cotisations sociales");
    drawTable(doc, [
        { key: "numero_membre", label: "N°", width: 50 },
        { key: "nom", label: "Membre", width: 230, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "mois_concerne", label: "Mois concerné", width: 120, format: (value) => formatDate(value) },
        { key: "montant", label: "Montant", width: 140, format: formatMoney },
        { key: "date_paiement", label: "Date de paiement", width: 150, format: formatDate },
        { key: "observation", label: "Observation", width: 170 }
    ], report.cotisations_sociales);

    startSectionPage(doc, report, "seance", "Crédits");
    drawTable(doc, [
        { key: "nom", label: "Membre", width: 240, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "montant_capital", label: "Capital", width: 160, format: formatMoney },
        { key: "montant_interet", label: "Intérêts", width: 160, format: formatMoney },
        { key: "statut", label: "Statut", width: 180 }
    ], report.credits);

    startSectionPage(doc, report, "seance", "Remboursements");
    drawTable(doc, [
        { key: "nom", label: "Membre", width: 240, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "montant_principal", label: "Capital", width: 160, format: formatMoney },
        { key: "montant_interet", label: "Intérêts", width: 160, format: formatMoney },
        { key: "montant", label: "Total", width: 180, format: formatMoney }
    ], report.remboursements);

    startSectionPage(doc, report, "seance", "Pénalités");
    drawTable(doc, [
        { key: "nom", label: "Membre", width: 220, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "type_penalite", label: "Type", width: 140 },
        { key: "montant", label: "Montant", width: 140, format: formatMoney },
        { key: "statut", label: "Statut", width: 120 },
        { key: "motif", label: "Motif", width: 250 }
    ], report.penalites);

    sendPdf(doc);
}

function generateCyclePdf(res, report) {
    const doc = createDocument(
        res,
        `rapport-cloture-cycle-${report.id}.pdf`,
        reportTitle(report, "cycle"),
        report,
        "cycle"
    );

    drawSection(doc, "Synthèse du cycle");
    drawSummary(doc, [
        ["Statut du cycle", report.statut],
        ["Nombre de séances", report.nombre_seances],
        ["Membres actifs", report.nombre_membres],
        ["Épargne totale", formatMoney(report.total_epargne)],
        ["Cotisations sociales", formatMoney(report.total_cotisations_sociales)],
        ["Crédits accordés", formatMoney(report.total_credits)],
        ["Remboursements reçus", formatMoney(report.total_remboursements)],
        ["Intérêts encaissés", formatMoney(report.total_interets)],
        ["Pénalités encaissées", formatMoney(report.total_penalites)],
        ["Solde de caisse", formatMoney(report.solde_caisse)]
    ]);

    startSectionPage(doc, report, "cycle", "Épargnes cumulées par membre");
    drawTable(doc, [
        { key: "numero_membre", label: "N°", width: 70 },
        { key: "nom", label: "Membre", width: 360, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "montant_total", label: "Épargne totale du cycle", width: 270, format: formatMoney }
    ], report.epargnes);

    startSectionPage(doc, report, "cycle", "Cotisations sociales par membre");
    drawTable(doc, [
        { key: "numero_membre", label: "N°", width: 70 },
        { key: "nom", label: "Membre", width: 360, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "montant_total", label: "Cotisations totales", width: 270, format: formatMoney }
    ], report.cotisations_sociales);

    startSectionPage(doc, report, "cycle", "Partage des bénéfices par membre");
    drawTable(doc, [
        { key: "numero_membre", label: "N°", width: 70 },
        { key: "nom", label: "Membre", width: 250, format: (_, row) => `${row.nom || ""} ${row.prenom || ""}` },
        { key: "capital_membre", label: "Capital", width: 110, format: formatMoney },
        { key: "part_interets", label: "Intérêts", width: 110, format: formatMoney },
        { key: "part_penalites", label: "Pénalités", width: 110, format: formatMoney },
        { key: "montant_total_partage", label: "Total partagé", width: 150, format: formatMoney }
    ], report.partage);

    sendPdf(doc);
}

module.exports = { generateCyclePdf, generateSeancePdf };
