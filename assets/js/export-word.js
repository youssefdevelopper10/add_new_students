/* ============================================================
   export-word.js — export Word .docx réel (OOXML zippé)
   Compatible Word PC / Word mobile / WPS / Google Docs.
   Inclut le RTL arabe, les tableaux et la couleur de la fiche.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  function safeName(value) {
    return String(value || "joudada")
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "_")
      .slice(0, 60);
  }

  function listText(value) {
    if (Array.isArray(value)) return value.join(", ");
    return value == null ? "" : String(value);
  }

  function contentPhases(c, lang) {
    if (Array.isArray(c.phases) && c.phases.length) return c.phases;
    if (Array.isArray(c.deroulement) && c.deroulement.length) {
      return c.deroulement.map(function (p) {
        const label = NS.i18n.t("phases." + p.phase, null, lang);
        return {
          titre: label + " (" + p.duree + " " + NS.i18n.t("common.minutes", null, lang) + ")",
          etapes: [
            {
              nom: label,
              prof: p.role_enseignant || "",
              eleve: p.activite_apprenant || ""
            }
          ]
        };
      });
    }
    return [];
  }

  function escXml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function hexColor(value, fallback) {
    const h = String(value || "").replace("#", "").toUpperCase();
    return /^[0-9A-F]{6}$/.test(h) ? h : fallback || "6A3D9A";
  }

  function runXml(text, o) {
    o = o || {};
    const rPr = ['<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Tahoma"/>'];
    if (o.bold) rPr.push("<w:b/><w:bCs/>");
    if (o.italic) rPr.push("<w:i/><w:iCs/>");
    if (o.color) rPr.push('<w:color w:val="' + hexColor(o.color, "222222") + '"/>');
    if (o.size) rPr.push('<w:sz w:val="' + Math.round(o.size * 2) + '"/><w:szCs w:val="' + Math.round(o.size * 2) + '"/>');
    if (o.rtl) rPr.push("<w:rtl/>");
    const raw = String(text == null ? "" : text);
    const lines = raw.split(/\r?\n/);
    let body = "";
    lines.forEach(function (line, idx) {
      if (idx > 0) body += "<w:br/>";
      body += '<w:t xml:space="preserve">' + escXml(line) + "</w:t>";
    });
    return "<w:r><w:rPr>" + rPr.join("") + "</w:rPr>" + body + "</w:r>";
  }

  function pXml(runs, o) {
    o = o || {};
    const pPr = [];
    if (o.keepNext) pPr.push("<w:keepNext/>");
    if (o.borderLeft) {
      pPr.push(
        '<w:pBdr><w:left w:val="single" w:sz="' + (o.borderLeft.size || 24) +
          '" w:space="6" w:color="' + hexColor(o.borderLeft.color, "6A3D9A") + '"/></w:pBdr>'
      );
    } else if (o.borderBottom) {
      pPr.push(
        '<w:pBdr><w:bottom w:val="single" w:sz="' + (o.borderBottom.size || 12) +
          '" w:space="4" w:color="' + hexColor(o.borderBottom.color, "6A3D9A") + '"/></w:pBdr>'
      );
    }
    if (o.shading) pPr.push('<w:shd w:val="clear" w:color="auto" w:fill="' + hexColor(o.shading, "FFFFFF") + '"/>');
    if (o.rtl) pPr.push("<w:bidi/>");
    if (o.spacingBefore || o.spacingAfter) {
      pPr.push('<w:spacing w:before="' + Math.round((o.spacingBefore || 0) * 20) + '" w:after="' + Math.round((o.spacingAfter || 0) * 20) + '" w:line="300" w:lineRule="auto"/>');
    }
    if (o.align) pPr.push('<w:jc w:val="' + o.align + '"/>');
    const runsXml = Array.isArray(runs) ? runs.join("") : runs;
    return "<w:p><w:pPr>" + pPr.join("") + "</w:pPr>" + runsXml + "</w:p>";
  }

  function cellXml(contentXml, o) {
    o = o || {};
    const tcPr = ['<w:tcW w:w="' + (o.width || 1500) + '" w:type="dxa"/>'];
    if (o.gridSpan) tcPr.push('<w:gridSpan w:val="' + o.gridSpan + '"/>');
    if (o.shading) tcPr.push('<w:shd w:val="clear" w:color="auto" w:fill="' + hexColor(o.shading, "FFFFFF") + '"/>');
    tcPr.push('<w:vAlign w:val="top"/>');
    return "<w:tc><w:tcPr>" + tcPr.join("") + "</w:tcPr>" + (contentXml || pXml("")) + "</w:tc>";
  }

  function tableXml(rowsXml, cols, o) {
    o = o || {};
    const total = cols.reduce(function (s, w) { return s + w; }, 0);
    const tblPr =
      "<w:tblPr>" +
      (o.rtl ? "<w:bidiVisual/>" : "") +
      '<w:tblW w:w="' + total + '" w:type="dxa"/>' +
      '<w:tblInd w:w="0" w:type="dxa"/>' +
      '<w:tblBorders>' +
      ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
        .map(function (side) {
          return '<w:' + side + ' w:val="single" w:sz="4" w:space="0" w:color="' + hexColor(o.border, "D9CCEA") + '"/>';
        })
        .join("") +
      "</w:tblBorders>" +
      '<w:tblLayout w:type="fixed"/>' +
      '<w:tblCellMar>' +
      '<w:top w:w="60" w:type="dxa"/><w:left w:w="90" w:type="dxa"/>' +
      '<w:bottom w:w="60" w:type="dxa"/><w:right w:w="90" w:type="dxa"/>' +
      "</w:tblCellMar>" +
      "</w:tblPr>";
    const grid =
      "<w:tblGrid>" +
      cols.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join("") +
      "</w:tblGrid>";
    return "<w:tbl>" + tblPr + grid + rowsXml + "</w:tbl>";
  }

  /* ---------- ZIP (méthode store, sans dépendance externe) ---------- */
  let crcTable = null;
  function makeCrcTable() {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  }
  function crc32(bytes) {
    if (!crcTable) crcTable = makeCrcTable();
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function zipStore(files) {
    const enc = new TextEncoder();
    const now = new Date();
    const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((Math.floor(now.getSeconds() / 2)) & 31);
    const dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
    const parts = [];
    const central = [];
    let offset = 0;
    files.forEach(function (file) {
      const name = enc.encode(file.name);
      const data = typeof file.data === "string" ? enc.encode(file.data) : file.data;
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      lv.setUint16(28, 0, true);
      local.set(name, 30);
      parts.push(local, data);

      const cd = new Uint8Array(46 + name.length);
      const cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cd.set(name, 46);
      central.push(cd);
      offset += local.length + data.length;
    });
    const centralSize = central.reduce(function (s, b) { return s + b.length; }, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);
    return new Blob(parts.concat(central, [eocd]), {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    });
  }

  NS.exportWord = function (fiche) {
    if (!fiche || !fiche.content) return;
    const c = fiche.content;
    const m = c.meta || {};
    const lang = m.language || "ar";
    const isRtl = (NS.i18n.dir(lang) || "ltr") === "rtl";
    const tr = function (key) {
      return NS.i18n.t(key, null, lang);
    };
    const subject = tr("subjects." + m.subject);
    const level = tr("levels." + m.level);
    const duration = m.duration_min + " " + tr("common.minutes");
    const unit = NS.localizeUnit ? NS.localizeUnit(m.unit || "—", lang) || "—" : m.unit || "—";
    const lecon = c.lecon || m.title || "";
    const materiel = listText(c.materiel) || "—";

    const st =
      NS.affiche && NS.affiche.resolveStyle
        ? NS.affiche.resolveStyle(fiche)
        : {
            design: "classic",
            accent: "#3b5bfd",
            strong: "#4c2c6f",
            soft: "#F3EEFA",
            softer: "#FAF8FD",
            border: "#E2D4EF",
            contrast: "#ffffff"
          };
    const accent = st.accent;
    const strong = st.strong;
    const soft = st.soft;
    const softer = st.softer;
    const border = st.border;
    const contrast = st.contrast;
    const design = st.design || "classic";

    const isModern = design === "modern";
    const isMinimal = design === "minimal";
    const isRoyal = design === "royal";
    const lblFill = isModern ? accent : isMinimal ? "FFFFFF" : soft;
    const lblColor = isModern ? contrast : strong;

    const bodyParts = [];
    bodyParts.push(
      pXml(runXml("Fiches.ma — " + tr("brand.parent"), { size: 9, bold: true, color: accent, rtl: isRtl }), {
        rtl: isRtl,
        spacingAfter: 4
      })
    );
    bodyParts.push(
      pXml(runXml(tr("joudada.ficheTitle") + " : " + (m.title || ""), { size: 20, bold: true, color: "1B1525", rtl: isRtl }), {
        rtl: isRtl,
        align: isRoyal ? "center" : "",
        spacingAfter: 10,
        borderBottom: isRoyal || isMinimal ? { color: accent, size: 12 } : null
      })
    );

    const objLines = [];
    if (Array.isArray(c.objectifs) && c.objectifs.length) {
      c.objectifs.forEach(function (item, i) {
        objLines.push(pXml(runXml((i + 1) + ". " + item, { size: 11, color: "352D42", rtl: isRtl }), { rtl: isRtl, spacingAfter: 2 }));
      });
    } else if (c.objectifs && String(c.objectifs).trim()) {
      objLines.push(pXml(runXml(String(c.objectifs), { size: 11, color: "352D42", rtl: isRtl }), { rtl: isRtl }));
    } else {
      objLines.push(pXml(runXml("—", { size: 11, color: "352D42", rtl: isRtl }), { rtl: isRtl }));
    }

    function metaCell(text, opts) {
      return cellXml(
        pXml(runXml(text, Object.assign({ size: 10.5, color: "352D42", rtl: isRtl }, opts.run || {})), { rtl: isRtl }),
        Object.assign({ width: opts.width }, opts.cell || {})
      );
    }
    function lblCell(text, width) {
      return cellXml(
        pXml(runXml(text, { size: 10, bold: true, color: lblColor, rtl: isRtl }), { rtl: isRtl }),
        { width: width, shading: lblFill }
      );
    }
    const metaCols = [1800, 3300, 1800, 3306];
    const metaRow1 =
      "<w:tr><w:trPr><w:cantSplit/></w:trPr>" +
      lblCell(tr("joudada.domaine"), metaCols[0]) +
      metaCell(subject, { width: metaCols[1] }) +
      lblCell(tr("filters.level"), metaCols[2]) +
      metaCell(level, { width: metaCols[3] }) +
      "</w:tr>";
    const metaRow2 =
      "<w:tr><w:trPr><w:cantSplit/></w:trPr>" +
      lblCell(tr("generator.unit"), metaCols[0]) +
      metaCell(unit, { width: metaCols[1] }) +
      lblCell(tr("joudada.duree"), metaCols[2]) +
      metaCell(duration, { width: metaCols[3] }) +
      "</w:tr>";
    const metaRow3 =
      "<w:tr><w:trPr><w:cantSplit/></w:trPr>" +
      lblCell(tr("joudada.lecon"), metaCols[0]) +
      metaCell(lecon, { width: metaCols[1] }) +
      lblCell(tr("joudada.materiel"), metaCols[2]) +
      metaCell(materiel, { width: metaCols[3] }) +
      "</w:tr>";
    const metaRow4 =
      "<w:tr><w:trPr><w:cantSplit/></w:trPr>" +
      lblCell(tr("joudada.objectifs"), metaCols[0]) +
      cellXml(objLines.join(""), { width: metaCols[1] + metaCols[2] + metaCols[3], gridSpan: 3 }) +
      "</w:tr>";
    bodyParts.push(tableXml(metaRow1 + metaRow2 + metaRow3 + metaRow4, metaCols, { rtl: isRtl, border: border }));

    const phases = contentPhases(c, lang);
    phases.forEach(function (phase) {
      const titleStyle = isModern
        ? { rtl: isRtl, shading: accent, spacingBefore: 10, spacingAfter: 5, keepNext: true }
        : isMinimal
        ? { rtl: isRtl, spacingBefore: 10, spacingAfter: 5, borderBottom: { color: accent, size: 12 }, keepNext: true }
        : isRoyal
        ? { rtl: isRtl, shading: soft, spacingBefore: 10, spacingAfter: 5, align: "center", keepNext: true }
        : { rtl: isRtl, shading: soft, spacingBefore: 10, spacingAfter: 5, borderLeft: { color: accent, size: 24 }, keepNext: true };
      bodyParts.push(
        pXml(runXml(phase.titre || "", { size: 11.5, bold: true, color: isModern ? contrast : strong, rtl: isRtl }), titleStyle)
      );
      const etapes = Array.isArray(phase.etapes) ? phase.etapes : [];
      function stepCell(text, width, opts) {
        return cellXml(
          pXml(runXml(text || "", { size: 10, color: "352D42", rtl: isRtl }), { rtl: isRtl }),
          Object.assign({ width: width }, opts || {})
        );
      }
      const stepCols = [2100, 4053, 4053];
      const headerRow =
        "<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>" +
        cellXml(pXml(runXml(tr("joudada.steps"), { size: 10, bold: true, color: strong, rtl: isRtl }), { rtl: isRtl }), { width: stepCols[0], shading: isMinimal ? "FFFFFF" : soft }) +
        cellXml(pXml(runXml(tr("joudada.teacherActivities"), { size: 10, bold: true, color: strong, rtl: isRtl }), { rtl: isRtl }), { width: stepCols[1], shading: isMinimal ? "FFFFFF" : soft }) +
        cellXml(pXml(runXml(tr("joudada.learnerActivities"), { size: 10, bold: true, color: strong, rtl: isRtl }), { rtl: isRtl }), { width: stepCols[2], shading: isMinimal ? "FFFFFF" : soft }) +
        "</w:tr>";
      const rows = etapes
        .map(function (step) {
          return (
            "<w:tr><w:trPr><w:cantSplit/></w:trPr>" +
            cellXml(pXml(runXml(step.nom || "", { size: 10, bold: true, color: "1B1525", rtl: isRtl }), { rtl: isRtl }), { width: stepCols[0] }) +
            stepCell(step.prof || "", stepCols[1], {}) +
            stepCell(step.eleve || "", stepCols[2], {}) +
            "</w:tr>"
          );
        })
        .join("");
      bodyParts.push(tableXml(headerRow + rows, stepCols, { rtl: isRtl, border: border }));
    });

    if (c.notes && String(c.notes).trim()) {
      bodyParts.push(
        pXml(
          runXml(tr("joudada.notes") + " : ", { size: 10, bold: true, color: strong, rtl: isRtl }) +
            runXml(String(c.notes), { size: 10, color: "352D42", rtl: isRtl }),
          { rtl: isRtl, shading: softer, borderLeft: { color: accent, size: 18 }, spacingBefore: 10, spacingAfter: 4 }
        )
      );
    }

    const footText =
      tr("joudada.generatedBy") +
      " — " +
      (fiche.author || "Fiches.ma") +
      (fiche.school ? " — " + fiche.school : "");
    bodyParts.push(
      pXml(runXml(footText, { size: 8, color: "777777", rtl: isRtl }), { rtl: isRtl, spacingBefore: 10 })
    );

    const docXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      "<w:body>" +
      bodyParts.join("") +
      "<w:sectPr>" +
      '<w:pgSz w:w="11906" w:h="16838" w:orient="portrait"/>' +
      '<w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="708" w:footer="708" w:gutter="0"/>' +
      '<w:cols w:num="1" w:space="708"/>' +
      (isRtl ? "<w:bidi/>" : "") +
      "</w:sectPr>" +
      "</w:body></w:document>";

    const contentTypes =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      "</Types>";

    const rootRels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      "</Relationships>";

    const docRels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      "</Relationships>";

    const stylesXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      "<w:docDefaults><w:rPrDefault><w:rPr>" +
      '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Tahoma"/>' +
      '<w:sz w:val="22"/><w:szCs w:val="22"/>' +
      "</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr>" +
      '<w:spacing w:after="80" w:line="276" w:lineRule="auto"/>' +
      "</w:pPr></w:pPrDefault></w:docDefaults>" +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' +
      "</w:styles>";

    const blob = zipStore([
      { name: "[Content_Types].xml", data: contentTypes },
      { name: "_rels/.rels", data: rootRels },
      { name: "word/document.xml", data: docXml },
      { name: "word/_rels/document.xml.rels", data: docRels },
      { name: "word/styles.xml", data: stylesXml }
    ]);
    const filename = safeName(m.title) + ".docx";
    if (NS.deliverFile) {
      NS.deliverFile(blob, filename, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    } else {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    }
  };
})();
