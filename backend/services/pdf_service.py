import io
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor


def generate_report_pdf(report_obj) -> io.BytesIO:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=54,
        leftMargin=54,
        topMargin=54,
        bottomMargin=54,
    )

    styles = getSampleStyleSheet()

    # Custom styles to look premium
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=28,
        textColor=HexColor("#0d8a72"),
        spaceAfter=15,
    )

    h1_style = ParagraphStyle(
        "ReportH1",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=16,
        leading=20,
        textColor=HexColor("#1e1a17"),
        spaceBefore=15,
        spaceAfter=10,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        "ReportH2",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=16,
        textColor=HexColor("#1e1a17"),
        spaceBefore=12,
        spaceAfter=8,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        "ReportBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10.5,
        leading=15,
        textColor=HexColor("#2f2923"),
        spaceAfter=8,
    )

    critique_style = ParagraphStyle(
        "ReportCritique",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=10,
        leading=14,
        textColor=HexColor("#6d6257"),
        spaceAfter=8,
    )

    story = []

    # Title header
    story.append(Paragraph("ResearchFlow AI Report", title_style))
    story.append(Paragraph(f"<b>Query:</b> {report_obj.query}", body_style))
    story.append(
        Paragraph(
            f"<b>Date:</b> {report_obj.created_at.strftime('%Y-%m-%d %H:%M:%S')}",
            body_style,
        )
    )
    story.append(Spacer(1, 15))

    # Render Report Content
    story.append(Paragraph("Research Findings", h1_style))
    story.append(Spacer(1, 5))

    # Simple markdown parser
    if report_obj.report:
        for line in report_obj.report.split("\n"):
            line = line.strip()
            if not line:
                story.append(Spacer(1, 5))
                continue

            # Headings
            if line.startswith("###"):
                story.append(Paragraph(line.replace("###", "").strip(), h2_style))
            elif line.startswith("##"):
                story.append(Paragraph(line.replace("##", "").strip(), h1_style))
            elif line.startswith("#"):
                story.append(Paragraph(line.replace("#", "").strip(), title_style))
            else:
                # Basic bold parser (**text** -> <b>text</b>)
                formatted_line = line
                while "**" in formatted_line:
                    formatted_line = formatted_line.replace(
                        "**", "<b>", 1
                    ).replace("**", "</b>", 1)
                story.append(Paragraph(formatted_line, body_style))

    if report_obj.critique:
        story.append(PageBreak())
        story.append(Paragraph("Expert Critique & Review", h1_style))
        story.append(Spacer(1, 10))
        for line in report_obj.critique.split("\n"):
            line = line.strip()
            if not line:
                story.append(Spacer(1, 5))
                continue
            story.append(Paragraph(line, critique_style))

    doc.build(story)
    buffer.seek(0)
    return buffer
