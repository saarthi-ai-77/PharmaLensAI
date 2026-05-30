from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import List, Dict, Any, Optional
from datetime import datetime
from decimal import Decimal
from backend.app import models

class SalesRepository:
    @staticmethod
    def bulk_create(db: Session, records_data: List[Dict[str, Any]], batch_size: int = 5000):
        """Inserts records in optimized database batches to prevent memory spikes"""
        for i in range(0, len(records_data), batch_size):
            batch = records_data[i : i + batch_size]
            db.bulk_insert_mappings(models.SalesRecord, batch)
        db.commit()

    @staticmethod
    def get_distinct_products(db: Session, upload_id: str) -> List[str]:
        results = db.query(models.SalesRecord.product).filter(
            models.SalesRecord.upload_id == upload_id
        ).distinct().order_by(models.SalesRecord.product).all()
        return [r[0] for r in results]

    @staticmethod
    def get_distinct_regions(db: Session, upload_id: str) -> List[str]:
        results = db.query(models.SalesRecord.region).filter(
            models.SalesRecord.upload_id == upload_id
        ).distinct().order_by(models.SalesRecord.region).all()
        return [r[0] for r in results]

    @staticmethod
    def get_aggregated_kpis(
        db: Session,
        upload_id: str,
        product: Optional[str] = None,
        region: Optional[str] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Calculates KPIs at the SQL level to protect server memory"""
        query = db.query(
            func.sum(models.SalesRecord.revenue).label("revenue"),
            func.sum(models.SalesRecord.quantity).label("quantity"),
            func.count(models.SalesRecord.id).label("orders")
        ).filter(models.SalesRecord.upload_id == upload_id)

        if product:
            query = query.filter(models.SalesRecord.product == product)
        if region:
            query = query.filter(models.SalesRecord.region == region)
        if start_date:
            query = query.filter(models.SalesRecord.date >= datetime.strptime(start_date, "%Y-%m-%d").date())
        if end_date:
            query = query.filter(models.SalesRecord.date <= datetime.strptime(end_date, "%Y-%m-%d").date())

        res = query.first()
        
        # Convert Decimals to float for schema serialization
        total_rev = float(res.revenue) if res and res.revenue is not None else 0.0
        total_qty = int(res.quantity) if res and res.quantity is not None else 0
        total_ord = int(res.orders) if res and res.orders is not None else 0
        avg_order = total_rev / total_ord if total_ord > 0 else 0.0

        return {
            "revenue": total_rev,
            "quantity_sold": total_qty,
            "orders": total_ord,
            "avg_order_value": avg_order
        }

    @staticmethod
    def get_product_rankings(
        db: Session,
        upload_id: str,
        product: Optional[str] = None,
        region: Optional[str] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Aggregates product performance using SQL group-by"""
        query = db.query(
            models.SalesRecord.product,
            func.sum(models.SalesRecord.revenue).label("revenue"),
            func.sum(models.SalesRecord.quantity).label("quantity")
        ).filter(models.SalesRecord.upload_id == upload_id)

        if product:
            query = query.filter(models.SalesRecord.product == product)
        if region:
            query = query.filter(models.SalesRecord.region == region)
        if start_date:
            query = query.filter(models.SalesRecord.date >= datetime.strptime(start_date, "%Y-%m-%d").date())
        if end_date:
            query = query.filter(models.SalesRecord.date <= datetime.strptime(end_date, "%Y-%m-%d").date())

        query = query.group_by(models.SalesRecord.product).order_by(func.sum(models.SalesRecord.revenue).desc())
        results = query.all()

        rankings = []
        for r in results:
            rankings.append({
                "product": r.product,
                "revenue": float(r.revenue) if r.revenue is not None else 0.0,
                "quantity": int(r.quantity) if r.quantity is not None else 0
            })
        return rankings

    @staticmethod
    def get_region_rankings(
        db: Session,
        upload_id: str,
        product: Optional[str] = None,
        region: Optional[str] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Aggregates regional performance using SQL group-by"""
        query = db.query(
            models.SalesRecord.region,
            func.sum(models.SalesRecord.revenue).label("revenue")
        ).filter(models.SalesRecord.upload_id == upload_id)

        if product:
            query = query.filter(models.SalesRecord.product == product)
        if region:
            query = query.filter(models.SalesRecord.region == region)
        if start_date:
            query = query.filter(models.SalesRecord.date >= datetime.strptime(start_date, "%Y-%m-%d").date())
        if end_date:
            query = query.filter(models.SalesRecord.date <= datetime.strptime(end_date, "%Y-%m-%d").date())

        query = query.group_by(models.SalesRecord.region).order_by(func.sum(models.SalesRecord.revenue).desc())
        results = query.all()

        rankings = []
        for r in results:
            rankings.append({
                "region": r.region,
                "revenue": float(r.revenue) if r.revenue is not None else 0.0
            })
        return rankings

    @staticmethod
    def get_monthly_trends(
        db: Session,
        upload_id: str,
        product: Optional[str] = None,
        region: Optional[str] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """
        Groups sales timeline records by month using dialect-neutral extract calls
        Ensuring absolute compatibility on PostgreSQL, SQLite, and MySQL
        """
        year_field = extract("year", models.SalesRecord.date).label("year")
        month_field = extract("month", models.SalesRecord.date).label("month")

        query = db.query(
            year_field,
            month_field,
            func.sum(models.SalesRecord.revenue).label("revenue"),
            func.sum(models.SalesRecord.quantity).label("quantity")
        ).filter(models.SalesRecord.upload_id == upload_id)

        if product:
            query = query.filter(models.SalesRecord.product == product)
        if region:
            query = query.filter(models.SalesRecord.region == region)
        if start_date:
            query = query.filter(models.SalesRecord.date >= datetime.strptime(start_date, "%Y-%m-%d").date())
        if end_date:
            query = query.filter(models.SalesRecord.date <= datetime.strptime(end_date, "%Y-%m-%d").date())

        query = query.group_by("year", "month").order_by("year", "month")
        results = query.all()

        trends = []
        for r in results:
            if r.year is not None and r.month is not None:
                month_str = f"{int(r.year):04d}-{int(r.month):02d}"
                trends.append({
                    "month": month_str,
                    "revenue": float(r.revenue) if r.revenue is not None else 0.0,
                    "quantity": int(r.quantity) if r.quantity is not None else 0
                })
        return trends
