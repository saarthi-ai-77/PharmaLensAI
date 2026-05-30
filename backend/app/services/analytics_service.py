from sqlalchemy.orm import Session
from typing import Dict, Any, Optional
from backend.app.repositories.sales_repository import SalesRepository

class AnalyticsService:
    @classmethod
    def get_dashboard_analytics(
        cls,
        db: Session,
        upload_id: str,
        product: Optional[str] = None,
        region: Optional[str] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> Dict[str, Any]:
        # 1. Fetch KPI totals (aggregated on DB side)
        kpis = SalesRepository.get_aggregated_kpis(db, upload_id, product, region, start_date, end_date)
        total_revenue = kpis["revenue"]

        # 2. Fetch rankings (aggregated on DB side)
        prod_rank = SalesRepository.get_product_rankings(db, upload_id, product, region, start_date, end_date)
        reg_rank = SalesRepository.get_region_rankings(db, upload_id, product, region, start_date, end_date)
        monthly_trends = SalesRepository.get_monthly_trends(db, upload_id, product, region, start_date, end_date)

        # 3. Calculate percentage shares for products
        products_ranking = []
        for p in prod_rank:
            percentage = (p["revenue"] / total_revenue * 100) if total_revenue > 0 else 0.0
            products_ranking.append({
                "product": p["product"],
                "revenue": p["revenue"],
                "quantity": p["quantity"],
                "percentage": round(percentage, 2)
            })

        # 4. Calculate percentage shares for regions
        regions_ranking = []
        for r in reg_rank:
            percentage = (r["revenue"] / total_revenue * 100) if total_revenue > 0 else 0.0
            regions_ranking.append({
                "region": r["region"],
                "revenue": r["revenue"],
                "percentage": round(percentage, 2)
            })

        # 5. Calculate monthly timeline growth trends
        trends = []
        for idx, m in enumerate(monthly_trends):
            rev = m["revenue"]
            qty = m["quantity"]
            growth = 0.0
            
            if idx > 0:
                prev_rev = monthly_trends[idx - 1]["revenue"]
                if prev_rev > 0:
                    growth = ((rev - prev_rev) / prev_rev) * 100
            
            trends.append({
                "month": m["month"],
                "revenue": rev,
                "quantity": qty,
                "growth": round(growth, 2)
            })

        # Calculate overall MoM growth (comparing last month to second-to-last month)
        overall_growth = 0.0
        if len(trends) >= 2:
            overall_growth = trends[-1]["growth"]

        # Update kpi structure
        kpis["growth_rate"] = round(overall_growth, 2)

        # Get unique dropdown products and regions
        all_products = SalesRepository.get_distinct_products(db, upload_id)
        all_regions = SalesRepository.get_distinct_regions(db, upload_id)

        return {
            "kpis": kpis,
            "products": products_ranking,
            "regions": regions_ranking,
            "trends": trends,
            "all_products": all_products,
            "all_regions": all_regions
        }
