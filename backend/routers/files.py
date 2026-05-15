from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi.responses import FileResponse
from typing import List
from datetime import datetime
import aiofiles, uuid, os

from database import get_db
import models
from auth import get_current_user

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx", ".zip", ".png", ".jpg", ".jpeg", ".mp4", ".txt"}
MAX_SIZE = 50 * 1024 * 1024  # 50MB


class FileOut(BaseModel):
    id: int
    filename: str
    original_name: str
    file_size: int
    file_type: str
    url: str
    uploader_id: int
    order_id: int
    created_at: datetime

    class Config:
        from_attributes = True


from pydantic import BaseModel


@router.post("/upload/{order_id}")
async def upload_file(
    order_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # Validate order access
    result = await db.execute(select(models.Order).where(models.Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.client_id != current_user.id and order.freelancer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    # Validate extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"File type not allowed")

    content = await file.read()
    if len(content) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 50MB)")

    filename = f"order_{order_id}_{uuid.uuid4().hex}{ext}"
    path = f"uploads/{filename}"
    async with aiofiles.open(path, "wb") as f:
        await f.write(content)

    shared = models.SharedFile(
        filename=filename,
        original_name=file.filename,
        file_size=len(content),
        file_type=file.content_type,
        url=f"/uploads/{filename}",
        uploader_id=current_user.id,
        order_id=order_id,
    )
    db.add(shared)
    await db.commit()
    await db.refresh(shared)
    return shared


@router.get("/order/{order_id}")
async def list_order_files(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(
        select(models.SharedFile).where(models.SharedFile.order_id == order_id)
    )
    return result.scalars().all()
