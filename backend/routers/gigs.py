from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional, List
import aiofiles, uuid

from database import get_db
import models
from auth import get_current_user

router = APIRouter()


class GigCreate(BaseModel):
    title: str
    description: str
    price: float
    delivery_days: int = 3
    revisions: int = 1
    tags: List[str] = []
    category_id: Optional[int] = None


class GigOut(BaseModel):
    id: int
    title: str
    description: str
    price: float
    delivery_days: int
    revisions: int
    tags: List[str]
    images: List[str]
    is_active: bool
    views: int
    orders_count: int
    rating: float
    freelancer_id: int
    category_id: Optional[int]

    class Config:
        from_attributes = True


@router.get("/", response_model=List[GigOut])
async def list_gigs(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sort: str = "created_at",
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, le=50),
    db: AsyncSession = Depends(get_db),
):
    q = select(models.Gig).where(models.Gig.is_active == True)
    if search:
        q = q.where(models.Gig.title.ilike(f"%{search}%"))
    if category_id:
        q = q.where(models.Gig.category_id == category_id)
    if min_price:
        q = q.where(models.Gig.price >= min_price)
    if max_price:
        q = q.where(models.Gig.price <= max_price)
    q = q.offset((page - 1) * limit).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/", response_model=GigOut)
async def create_gig(
    data: GigCreate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role != models.UserRole.freelancer:
        raise HTTPException(status_code=403, detail="Only freelancers can create gigs")
    gig = models.Gig(**data.model_dump(), freelancer_id=current_user.id)
    db.add(gig)
    await db.commit()
    await db.refresh(gig)
    return gig


@router.get("/{gig_id}", response_model=GigOut)
async def get_gig(gig_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(models.Gig).where(models.Gig.id == gig_id))
    gig = result.scalar_one_or_none()
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    gig.views += 1
    await db.commit()
    return gig


@router.put("/{gig_id}", response_model=GigOut)
async def update_gig(
    gig_id: int,
    data: GigCreate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Gig).where(models.Gig.id == gig_id))
    gig = result.scalar_one_or_none()
    if not gig or gig.freelancer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Gig not found")
    for k, v in data.model_dump().items():
        setattr(gig, k, v)
    await db.commit()
    await db.refresh(gig)
    return gig


@router.delete("/{gig_id}")
async def delete_gig(
    gig_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Gig).where(models.Gig.id == gig_id))
    gig = result.scalar_one_or_none()
    if not gig or gig.freelancer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Gig not found")
    gig.is_active = False
    await db.commit()
    return {"detail": "Gig deactivated"}


@router.post("/{gig_id}/images")
async def upload_gig_image(
    gig_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Gig).where(models.Gig.id == gig_id))
    gig = result.scalar_one_or_none()
    if not gig or gig.freelancer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Gig not found")

    ext = file.filename.split(".")[-1]
    filename = f"gig_{gig_id}_{uuid.uuid4().hex}.{ext}"
    async with aiofiles.open(f"uploads/{filename}", "wb") as f:
        await f.write(await file.read())

    images = gig.images or []
    images.append(f"/uploads/{filename}")
    gig.images = images
    await db.commit()
    return {"images": gig.images}
