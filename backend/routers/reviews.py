from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

from database import get_db
import models
from auth import get_current_user

router = APIRouter()


class ReviewCreate(BaseModel):
    order_id: int
    rating: float
    comment: Optional[str] = None


class ReviewOut(BaseModel):
    id: int
    rating: float
    comment: Optional[str]
    reviewer_id: int
    reviewee_id: int
    gig_id: int
    created_at: datetime

    class Config:
        from_attributes = True


@router.post("/", response_model=ReviewOut)
async def create_review(
    data: ReviewCreate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Order).where(models.Order.id == data.order_id))
    order = result.scalar_one_or_none()
    if not order or order.client_id != current_user.id:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status != models.OrderStatus.completed:
        raise HTTPException(status_code=400, detail="Order must be completed")

    review = models.Review(
        rating=data.rating,
        comment=data.comment,
        reviewer_id=current_user.id,
        reviewee_id=order.freelancer_id,
        gig_id=order.gig_id,
        order_id=order.id,
    )
    db.add(review)

    # Update freelancer rating
    freelancer_result = await db.execute(
        select(models.User).where(models.User.id == order.freelancer_id)
    )
    freelancer = freelancer_result.scalar_one_or_none()
    if freelancer:
        new_total = freelancer.total_reviews + 1
        freelancer.rating = ((freelancer.rating * freelancer.total_reviews) + data.rating) / new_total
        freelancer.total_reviews = new_total

    # Update gig rating
    gig_result = await db.execute(select(models.Gig).where(models.Gig.id == order.gig_id))
    gig = gig_result.scalar_one_or_none()
    if gig:
        gig.orders_count += 1

    await db.commit()
    await db.refresh(review)
    return review


@router.get("/gig/{gig_id}", response_model=List[ReviewOut])
async def get_gig_reviews(gig_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(models.Review).where(models.Review.gig_id == gig_id)
    )
    return result.scalars().all()


@router.get("/user/{user_id}", response_model=List[ReviewOut])
async def get_user_reviews(user_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(models.Review).where(models.Review.reviewee_id == user_id)
    )
    return result.scalars().all()
