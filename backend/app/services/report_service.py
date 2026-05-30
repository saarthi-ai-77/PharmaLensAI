import io
from datetime import datetime
from sqlalchemy.orm import Session
from backend.app.services.analytics_service import AnalyticsService

# ReportLab imports for PDF generation
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

class ReportService:
    @classmethod
    def generate_pdf_report(cls, db: Session, upload_id: str, summary_text: str) -> bytes:
        """Generates a styled, corporate PDF sales report from data metrics"""
        buffer = io.BytesIO()
        
        # 1. Fetch metrics
        analytics = AnalyticsService.get_dashboard_analytics(db, upload_id)
        kpis = analytics["kpis"]
        top_prods = analytics["products"][:5]
        top_regs = analytics["regions"][:5]
        
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40
        )
        
        styles = getSampleStyleSheet()
        
        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontSize=24,
            leading=28,
            textColor=colors.HexColor('#1E1B4B'),
            spaceAfter=15
        )
        
        subtitle_style = ParagraphStyle(
            'DocSubtitle',
            parent=styles['Normal'],
            fontSize=10,
            leading=14,
            textColor=colors.HexColor('#475569'),
            spaceAfter=25
        )
        
        h2_style = ParagraphStyle(
            'SectionH2',
            parent=styles['Heading2'],
            fontSize=14,
            leading=18,
            textColor=colors.HexColor('#0F172A'),
            spaceAfter=10,
            keepWithNext=True
        )
        
        body_style = ParagraphStyle(
            'ReportBody',
            parent=styles['Normal'],
            fontSize=10,
            leading=15,
            textColor=colors.HexColor('#334155'),
            spaceAfter=12
        )

        tbl_header_style = ParagraphStyle(
            'TblHeader',
            parent=styles['Normal'],
            fontSize=9,
            leading=11,
            fontName='Helvetica-Bold',
            textColor=colors.white
        )
        
        tbl_body_style = ParagraphStyle(
            'TblBody',
            parent=styles['Normal'],
            fontSize=9,
            leading=11,
            textColor=colors.HexColor('#0F172A')
        )

        story = []
        
        # Title
        story.append(Paragraph("PharmaLens AI - Executive Sales Report", title_style))
        story.append(Paragraph(f"Generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} | Target Upload: {upload_id[:8]}", subtitle_style))
        story.append(Spacer(1, 10))
        
        # KPI Table
        story.append(Paragraph("1. KPI Executive Summary", h2_style))
        kpi_data = [
            [
                Paragraph("<b>Total Revenue</b>", tbl_body_style),
                Paragraph("<b>Total Orders</b>", tbl_body_style),
                Paragraph("<b>Quantity Sold</b>", tbl_body_style),
                Paragraph("<b>Growth Rate (MoM)</b>", tbl_body_style)
            ],
            [
                Paragraph(f"${kpis['revenue']:,.2f}", tbl_body_style),
                Paragraph(f"{kpis['orders']:,}", tbl_body_style),
                Paragraph(f"{kpis['quantity_sold']:,}", tbl_body_style),
                Paragraph(f"{kpis['growth_rate']:+.2f}%", tbl_body_style)
            ]
        ]
        
        kpi_table = Table(kpi_data, colWidths=[1.8*inch, 1.8*inch, 1.8*inch, 1.8*inch])
        kpi_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F8FAFC')),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#E2E8F0')),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
            ('TOPPADDING', (0,0), (-1,-1), 8),
            ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ]))
        story.append(kpi_table)
        story.append(Spacer(1, 20))
        
        # Summary
        story.append(Paragraph("2. AI Business Analysis & Insights", h2_style))
        formatted_summary = summary_text.replace("\n", "<br/>").replace("**", "<b>").replace("*", "•")
        story.append(Paragraph(formatted_summary, body_style))
        story.append(Spacer(1, 20))
        
        # Product & Region Leaderboards
        story.append(Paragraph("3. Product & Regional Leaderboards", h2_style))
        
        prod_rows = [[Paragraph("Product", tbl_header_style), Paragraph("Revenue", tbl_header_style), Paragraph("Share", tbl_header_style)]]
        for p in top_prods:
            prod_rows.append([
                Paragraph(p["product"], tbl_body_style),
                Paragraph(f"${p['revenue']:,.2f}", tbl_body_style),
                Paragraph(f"{p['percentage']}%", tbl_body_style)
            ])
            
        prod_table = Table(prod_rows, colWidths=[1.6*inch, 1.1*inch, 0.7*inch])
        prod_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#4338CA')),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#E2E8F0')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
            ('TOPPADDING', (0,0), (-1,-1), 6),
            ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ]))

        reg_rows = [[Paragraph("Region", tbl_header_style), Paragraph("Revenue", tbl_header_style), Paragraph("Share", tbl_header_style)]]
        for r in top_regs:
            reg_rows.append([
                Paragraph(r["region"], tbl_body_style),
                Paragraph(f"${r['revenue']:,.2f}", tbl_body_style),
                Paragraph(f"{r['percentage']}%", tbl_body_style)
            ])
            
        reg_table = Table(reg_rows, colWidths=[1.6*inch, 1.1*inch, 0.7*inch])
        reg_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0F766E')),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#E2E8F0')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
            ('TOPPADDING', (0,0), (-1,-1), 6),
            ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ]))

        layout_table = Table([[prod_table, Spacer(1, 10), reg_table]], colWidths=[3.4*inch, 0.4*inch, 3.4*inch])
        layout_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('LEFTPADDING', (0,0), (-1,-1), 0),
            ('RIGHTPADDING', (0,0), (-1,-1), 0),
        ]))
        story.append(layout_table)
        
        doc.build(story)
        pdf_bytes = buffer.getvalue()
        buffer.close()
        return pdf_bytes
