from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
import uuid

from database import get_db
import models
from auth import get_current_user

router = APIRouter()


class OrderCreate(BaseModel):
    gig_id: int
    requirements: str


class OrderOut(BaseModel):
    id: int
    order_number: str
    status: str
    requirements: Optional[str]
    amount: float
    gig_id: int
    client_id: int
    freelancer_id: int
    created_at: datetime

    class Config:
        from_attributes = True


@router.post("/", response_model=OrderOut)
async def create_order(
    data: OrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Gig).where(models.Gig.id == data.gig_id))
    gig = result.scalar_one_or_none()
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")

    order = models.Order(
        order_number=f"ORD-{uuid.uuid4().hex[:8].upper()}",
        requirements=data.requirements,
        amount=gig.price,
        gig_id=gig.id,
        client_id=current_user.id,
        freelancer_id=gig.freelancer_id,
        delivery_deadline=datetime.utcnow() + timedelta(days=gig.delivery_days),
    )
    db.add(order)
    await db.commit()
    await db.refresh(order)
    return order


@router.get("/", response_model=List[OrderOut])
async def list_orders(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    q = select(models.Order).where(
        (models.Order.client_id == current_user.id) |
        (models.Order.freelancer_id == current_user.id)
    )
    result = await db.execute(q)
    return result.scalars().all()


@router.get("/{order_id}", response_model=OrderOut)
async def get_order(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Order).where(models.Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.client_id != current_user.id and order.freelancer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return order


@router.put("/{order_id}/status")
async def update_order_status(
    order_id: int,
    status: str,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Order).where(models.Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    valid_statuses = [s.value for s in models.OrderStatus]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Valid: {valid_statuses}")

    order.status = models.OrderStatus(status)
    if status == "completed":
        order.completed_at = datetime.utcnow()
    await db.commit()
    return {"status": order.status}
