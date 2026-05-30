import csv
import codecs
from datetime import datetime
from typing import List, Dict, Any, Tuple
from fastapi import UploadFile, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.repositories.upload_repository import UploadRepository
from backend.app.repositories.sales_repository import SalesRepository
from backend.app import schemas

class UploadService:
    # 20MB limit (double check)
    MAX_FILE_SIZE = 20 * 1024 * 1024
    REQUIRED_COLUMNS = ["Date", "Product", "Quantity", "Revenue", "Region"]
    DATE_FORMATS = ["%Y-%m-%d", "%d-%m-%Y", "%m/%d/%Y", "%d/%m/%Y", "%Y/%m/%d", "%Y-%m-%d %H:%M:%S"]

    @classmethod
    async def process_upload(cls, db: Session, file: UploadFile, user_id: str) -> schemas.ValidationReport:
        # Check filename extension
        if not file.filename.endswith('.csv'):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file format. Only CSV files (.csv) are supported."
            )

        # 1. Read in chunks to check size dynamically (memory-safe size enforcement)
        size = 0
        file_buffer = []
        
        while chunk := await file.read(1024 * 1024):  # Read 1MB chunks
            size += len(chunk)
            if size > cls.MAX_FILE_SIZE:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="File size exceeds the maximum limit of 20 MB."
                )
            file_buffer.append(chunk)

        # Combine chunks
        full_content = b"".join(file_buffer)
        
        # Determine encoding
        try:
            decoded = full_content.decode("utf-8-sig")
        except UnicodeDecodeError:
            try:
                decoded = full_content.decode("latin-1")
            except Exception as e:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Character encoding error: Unable to parse file as UTF-8 or Latin-1. {str(e)}"
                )

        lines = decoded.splitlines()
        if not lines:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The uploaded CSV file is empty."
            )

        # Parse CSV lines
        csv_reader = csv.reader(lines)
        
        # Read headers
        try:
            headers = next(csv_reader)
        except StopIteration:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Empty CSV file or missing headers."
            )

        cleaned_headers = [h.strip() for h in headers]
        header_indices = {}
        errors = []

        # Map headers
        for col in cls.REQUIRED_COLUMNS:
            found = False
            for idx, h in enumerate(cleaned_headers):
                if h.lower() == col.lower():
                    header_indices[col] = idx
                    found = True
                    break
            if not found:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Validation Failed: Missing required column header '{col}'."
                )

        valid_records = []
        seen_rows = set()
        max_idx = max(header_indices.values())

        # Create Upload Record beforehand (only metadata)
        upload = UploadRepository.create(db, user_id, file.filename)
        upload_id = upload.id

        # Validate rows
        for row_idx, row in enumerate(csv_reader, start=2):
            if not row:
                continue
            
            if len(row) <= max_idx:
                errors.append({
                    "row": row_idx,
                    "column": "Row structure",
                    "value": str(row),
                    "error": "Row contains fewer columns than the required headers."
                })
                continue

            # Extract fields
            date_str = row[header_indices["Date"]].strip()
            product_str = row[header_indices["Product"]].strip()
            quantity_str = row[header_indices["Quantity"]].strip()
            revenue_str = row[header_indices["Revenue"]].strip()
            region_str = row[header_indices["Region"]].strip()

            # Duplicate Check
            row_tuple = (date_str, product_str, quantity_str, revenue_str, region_str)
            if row_tuple in seen_rows:
                errors.append({
                    "row": row_idx,
                    "column": "Duplicate",
                    "value": f"Date: {date_str}, Product: {product_str}",
                    "error": "Duplicate row transaction detected in CSV."
                })
                continue
            seen_rows.add(row_tuple)

            row_has_error = False

            # Cell-level checks
            if not product_str:
                errors.append({"row": row_idx, "column": "Product", "value": "", "error": "Product name cannot be empty."})
                row_has_error = True
            if not region_str:
                errors.append({"row": row_idx, "column": "Region", "value": "", "error": "Region cannot be empty."})
                row_has_error = True

            # Date Parse
            parsed_date = None
            if not date_str:
                errors.append({"row": row_idx, "column": "Date", "value": "", "error": "Date field cannot be empty."})
                row_has_error = True
            else:
                for fmt in cls.DATE_FORMATS:
                    try:
                        val = date_str.split(" ")[0] if " " in date_str and fmt == "%Y-%m-%d" else date_str
                        parsed_date = datetime.strptime(val.strip(), fmt).date()
                        break
                    except ValueError:
                        continue
                if not parsed_date:
                    errors.append({
                        "row": row_idx,
                        "column": "Date",
                        "value": date_str,
                        "error": "Invalid date format. Expected standard formats like YYYY-MM-DD or MM/DD/YYYY."
                    })
                    row_has_error = True

            # Quantity Parse
            parsed_quantity = None
            if not quantity_str:
                errors.append({"row": row_idx, "column": "Quantity", "value": "", "error": "Quantity cannot be empty."})
                row_has_error = True
            else:
                try:
                    clean_qty = quantity_str.replace(",", "")
                    parsed_quantity = int(clean_qty)
                    if parsed_quantity <= 0:
                        errors.append({"row": row_idx, "column": "Quantity", "value": quantity_str, "error": "Quantity must be a positive integer."})
                        row_has_error = True
                except ValueError:
                    errors.append({"row": row_idx, "column": "Quantity", "value": quantity_str, "error": "Quantity must be a valid integer."})
                    row_has_error = True

            # Revenue Parse
            parsed_revenue = None
            if not revenue_str:
                errors.append({"row": row_idx, "column": "Revenue", "value": "", "error": "Revenue cannot be empty."})
                row_has_error = True
            else:
                try:
                    clean_rev = revenue_str.replace(",", "").replace("$", "")
                    parsed_revenue = float(clean_rev)
                    if parsed_revenue < 0:
                        errors.append({"row": row_idx, "column": "Revenue", "value": revenue_str, "error": "Revenue cannot be negative."})
                        row_has_error = True
                except ValueError:
                    errors.append({"row": row_idx, "column": "Revenue", "value": revenue_str, "error": "Revenue must be a valid decimal number."})
                    row_has_error = True

            if not row_has_error:
                valid_records.append({
                    "upload_id": upload_id,
                    "date": parsed_date,
                    "product": product_str,
                    "quantity": parsed_quantity,
                    "revenue": parsed_revenue,
                    "region": region_str
                })

        # Insert valid rows in database batches (highly memory-safe)
        if valid_records:
            SalesRepository.bulk_create(db, valid_records)
        else:
            # If no valid rows, delete the empty upload record to keep DB clean
            db.delete(upload)
            db.commit()
            upload_id = None

        return schemas.ValidationReport(
            filename=file.filename,
            total_rows=len(valid_records) + len(errors),
            valid_rows=len(valid_records),
            invalid_rows=len(errors),
            errors=errors,
            upload_id=upload_id
        )
