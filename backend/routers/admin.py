from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List

from database import get_db
import models
from auth import get_current_admin

router = APIRouter()


@router.get("/stats")
async def get_stats(
    db: AsyncSession = Depends(get_db),
    admin=Depends(get_current_admin),
):
    users_count = await db.execute(select(func.count(models.User.id)))
    orders_count = await db.execute(select(func.count(models.Order.id)))
    gigs_count = await db.execute(select(func.count(models.Gig.id)))
    revenue = await db.execute(select(func.sum(models.Payment.platform_fee)).where(
        models.Payment.status == models.PaymentStatus.released
    ))

    return {
        "total_users": users_count.scalar(),
        "total_orders": orders_count.scalar(),
        "total_gigs": gigs_count.scalar(),
        "total_revenue": revenue.scalar() or 0,
    }


@router.get("/users")
async def list_users(
    db: AsyncSession = Depends(get_db),
    admin=Depends(get_current_admin),
):
    result = await db.execute(select(models.User))
    return result.scalars().all()


@router.put("/users/{user_id}/toggle")
async def toggle_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    admin=Depends(get_current_admin),
):
    result = await db.execute(select(models.User).where(models.User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    await db.commit()
    return {"is_active": user.is_active}


@router.get("/orders")
async def list_orders(
    status: str = None,
    db: AsyncSession = Depends(get_db),
    admin=Depends(get_current_admin),
):
    q = select(models.Order)
    if status:
        q = q.where(models.Order.status == models.OrderStatus(status))
    result = await db.execute(q)
    return result.scalars().all()


@router.put("/orders/{order_id}/dispute")
async def resolve_dispute(
    order_id: int,
    resolution: str,  # "client" or "freelancer"
    db: AsyncSession = Depends(get_db),
    admin=Depends(get_current_admin),
):
    result = await db.execute(select(models.Order).where(models.Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if resolution == "client":
        order.status = models.OrderStatus.cancelled
    else:
        order.status = models.OrderStatus.completed

    await db.commit()
    return {"detail": f"Dispute resolved in favor of {resolution}"}


@router.delete("/gigs/{gig_id}")
async def remove_gig(
    gig_id: int,
    db: AsyncSession = Depends(get_db),
    admin=Depends(get_current_admin),
):
    result = await db.execute(select(models.Gig).where(models.Gig.id == gig_id))
    gig = result.scalar_one_or_none()
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    gig.is_active = False
    await db.commit()
    return {"detail": "Gig removed"}
