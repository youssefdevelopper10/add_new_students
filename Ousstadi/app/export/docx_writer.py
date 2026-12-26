"""Minimal .docx writer using only the Python standard library.

The file is a valid Office Open XML package: Word and LibreOffice open it
correctly, with Arabic RTL support, tables and headings.
"""

import io
import zipfile
from xml.sax.saxutils import escape

from .. import i18n

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"

CONTENT_TYPES = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>"""

RELS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>"""

DOC_RELS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>"""

STYLES = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="{W_NS}">
<w:docDefaults>
<w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="120"/></w:pPr></w:pPrDefault>
</w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
</w:styles>"""

CORE = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>Oustadi</dc:title><dc:creator>Oustadi</dc:creator>
</cp:coreProperties>"""

APP = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
<Application>Oustadi</Application>
</Properties>"""


def _label(lang, key, default=""):
    value = i18n.DICTS.get(lang, {}).get(key)
    if value is None:
        value = i18n.DICTS.get("en", {}).get(key)
    return value or default


def _clean(text):
    text = str(text or "")
    text = "".join(
        ch for ch in text if ch in ("\n", "\t") or ord(ch) >= 32
    )
    return text.replace("\n", " ").replace("\t", " ")


def _esc(text):
    return escape(_clean(text))


def _run(text, bold=False, size=22, rtl=False, color=None):
    props = ['<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>']
    if bold:
        props.append("<w:b/>")
    if color:
        props.append(f'<w:color w:val="{color}"/>')
    props.append(f'<w:sz w:val="{size}"/><w:szCs w:val="{size}"/>')
    if rtl:
        props.append("<w:rtl/>")
    return (
        f'<w:r><w:rPr>{"".join(props)}</w:rPr>'
        f'<w:t xml:space="preserve">{_esc(text)}</w:t></w:r>'
    )


def _para(text="", bold=False, size=22, align=None, rtl=False, color=None, after=120):
    if align is None:
        align = "right" if rtl else "left"
    props = []
    if rtl:
        props.append("<w:bidi/>")
    props.append(f'<w:spacing w:after="{after}"/>')
    props.append(f'<w:jc w:val="{align}"/>')
    runs = _run(text, bold=bold, size=size, rtl=rtl, color=color) if text != "" else ""
    return f'<w:p><w:pPr>{"".join(props)}</w:pPr>{runs}</w:p>'


def _cell(text, width, bold=False, shade=None, rtl=False, size=20, color=None):
    props = [f'<w:tcW w:w="{width}" w:type="dxa"/>']
    if shade:
        props.append(f'<w:shd w:val="clear" w:color="auto" w:fill="{shade}"/>')
    props.append('<w:vAlign w:val="center"/>')
    return (
        f'<w:tc><w:tcPr>{"".join(props)}</w:tcPr>'
        f'{_para(text, bold=bold, size=size, rtl=rtl, color=color, after=0)}</w:tc>'
    )


def _table(rows, widths, rtl=False):
    borders = "".join(
        f'<w:{side} w:val="single" w:sz="4" w:space="0" w:color="C9C2B4"/>'
        for side in ("top", "left", "bottom", "right", "insideH", "insideV")
    )
    grid = "".join(f'<w:gridCol w:w="{width}"/>' for width in widths)
    body = []
    for row in rows:
        cells = []
        for index, cell in enumerate(row):
            if isinstance(cell, dict):
                cells.append(
                    _cell(
                        cell.get("text", ""),
                        widths[index],
                        bold=cell.get("bold", False),
                        shade=cell.get("shade"),
                        rtl=rtl,
                        size=cell.get("size", 20),
                        color=cell.get("color"),
                    )
                )
            else:
                cells.append(_cell(cell, widths[index], rtl=rtl))
        body.append(f'<w:tr>{"".join(cells)}</w:tr>')
    bidi = "<w:bidiVisual/>" if rtl else ""
    return (
        "<w:tbl><w:tblPr>"
        + bidi
        + '<w:tblW w:w="9600" w:type="dxa"/>'
        + f"<w:tblBorders>{borders}</w:tblBorders>"
        + '<w:tblLayout w:type="fixed"/>'
        + "</w:tblPr>"
        + f"<w:tblGrid>{grid}</w:tblGrid>"
        + "".join(body)
        + "</w:tbl>"
    )


def _heading(text, rtl):
    return _para(text, bold=True, size=24, rtl=rtl, color="0B6E5F", after=60)


def build_docx(sheet):
    content = sheet.get("content") or {}
    meta = content.get("meta") or {}
    lang = meta.get("language") if meta.get("language") in ("ar", "fr", "en") else "ar"
    rtl = lang == "ar"
    title = meta.get("title") or ""
    author = sheet.get("author_name") or "Oustadi"
    subject = _label(lang, "subjects." + (meta.get("subject") or ""), meta.get("subject") or "")
    level = _label(lang, "levels." + (meta.get("level") or ""), meta.get("level") or "")
    minutes = _label(lang, "common.minutes", "min")

    parts = [
        _para(
            f'{_label(lang, "sheet.title", "Lesson plan")} : {title}',
            bold=True,
            size=32,
            align="center",
            rtl=rtl,
            color="0B6E5F",
            after=160,
        )
    ]

    label_style = {"bold": True, "shade": "F1E8D8"}
    meta_rows = [
        [
            dict(label_style, text=_label(lang, "sheet.meta_level")),
            level,
            dict(label_style, text=_label(lang, "sheet.meta_subject")),
            subject,
        ],
        [
            dict(label_style, text=_label(lang, "sheet.meta_unit")),
            meta.get("unit") or "—",
            dict(label_style, text=_label(lang, "sheet.meta_duration")),
            f'{meta.get("duration_min", 45)} {minutes}',
        ],
        [
            dict(label_style, text=_label(lang, "sheet.meta_language")),
            (meta.get("language") or "").upper(),
            dict(label_style, text=_label(lang, "sheet.meta_date")),
            meta.get("date") or "",
        ],
    ]
    parts.append(_table(meta_rows, [2200, 2600, 2200, 2600], rtl=rtl))
    parts.append(
        _para(
            f'{_label(lang, "sheet.meta_author")} : {author}',
            size=18,
            rtl=rtl,
            color="6B7280",
            after=160,
        )
    )

    for key in ("competence", "prerequis", "materiel"):
        if content.get(key):
            parts.append(_heading(_label(lang, "sheet." + key), rtl))
            parts.append(_para(content[key], rtl=rtl))

    if content.get("objectifs"):
        parts.append(_heading(_label(lang, "sheet.objectifs"), rtl))
        for item in content["objectifs"]:
            parts.append(_para("• " + item, rtl=rtl, after=60))

    parts.append(_heading(_label(lang, "sheet.phases"), rtl))
    header = {
        "bold": True,
        "shade": "0B6E5F",
        "color": "FFFFFF",
    }
    for phase in content.get("phases") or []:
        phase_title = phase.get("titre") or ""
        if phase.get("duree"):
            phase_title += f' ({phase["duree"]} {minutes})'
        parts.append(
            _para(phase_title, bold=True, size=24, rtl=rtl, color="0B6E5F", after=80)
        )
        rows = [
            [
                dict(header, text=_label(lang, "sheet.steps")),
                dict(header, text=_label(lang, "sheet.teacher")),
                dict(header, text=_label(lang, "sheet.learner")),
            ]
        ]
        for step in phase.get("etapes") or []:
            rows.append(
                [step.get("nom") or "", step.get("prof") or "", step.get("eleve") or ""]
            )
        parts.append(_table(rows, [2600, 3500, 3500], rtl=rtl))
        parts.append(_para("", after=80))

    for key in ("evaluation", "remediation", "prolongement"):
        if content.get(key):
            parts.append(_heading(_label(lang, "sheet." + key), rtl))
            parts.append(_para(content[key], rtl=rtl))

    if content.get("notes"):
        parts.append(_heading(_label(lang, "sheet.notes"), rtl))
        parts.append(_para(content["notes"], rtl=rtl))

    parts.append(
        _para(
            _label(lang, "sheet.generated_by"),
            size=16,
            align="center",
            rtl=rtl,
            color="6B7280",
            after=0,
        )
    )

    sect = (
        "<w:sectPr>"
        '<w:pgSz w:w="11906" w:h="16838"/>'
        '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" '
        'w:header="708" w:footer="708" w:gutter="0"/>'
        + ("<w:bidi/>" if rtl else "")
        + "</w:sectPr>"
    )

    document = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<w:document xmlns:w="{W_NS}">'
        "<w:body>" + "".join(parts) + sect + "</w:body></w:document>"
    )

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", CONTENT_TYPES)
        archive.writestr("_rels/.rels", RELS)
        archive.writestr("word/document.xml", document)
        archive.writestr("word/styles.xml", STYLES)
        archive.writestr("word/_rels/document.xml.rels", DOC_RELS)
        archive.writestr("docProps/core.xml", CORE)
        archive.writestr("docProps/app.xml", APP)
    return buffer.getvalue()
