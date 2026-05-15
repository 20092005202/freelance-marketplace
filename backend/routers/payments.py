from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
import stripe, os

from database import get_db
import models
from auth import get_current_user

router = APIRouter()
stripe.api_key = os.getenv("STRIPE_SECRET_KEY", "")
PLATFORM_FEE_PCT = 0.10  # 10%


class PaymentIntentCreate(BaseModel):
    order_id: int


@router.post("/create-intent")
async def create_payment_intent(
    data: PaymentIntentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Order).where(models.Order.id == data.order_id))
    order = result.scalar_one_or_none()
    if not order or order.client_id != current_user.id:
        raise HTTPException(status_code=404, detail="Order not found")

    intent = stripe.PaymentIntent.create(
        amount=int(order.amount * 100),  # cents
        currency="usd",
        metadata={"order_id": order.id},
    )

    payment = models.Payment(
        stripe_payment_intent_id=intent.id,
        amount=order.amount,
        platform_fee=order.amount * PLATFORM_FEE_PCT,
        order_id=order.id,
    )
    db.add(payment)
    await db.commit()

    return {"client_secret": intent.client_secret}


@router.post("/webhook")
async def stripe_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    payload = await request.body()
    sig = request.headers.get("stripe-signature", "")
    webhook_secret = os.getenv("STRIPE_WEBHOOK_SECRET", "")

    try:
        event = stripe.Webhook.construct_event(payload, sig, webhook_secret)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid webhook")

    if event["type"] == "payment_intent.succeeded":
        pi_id = event["data"]["object"]["id"]
        result = await db.execute(
            select(models.Payment).where(models.Payment.stripe_payment_intent_id == pi_id)
        )
        payment = result.scalar_one_or_none()
        if payment:
            payment.status = models.PaymentStatus.held
            order_result = await db.execute(
                select(models.Order).where(models.Order.id == payment.order_id)
            )
            order = order_result.scalar_one_or_none()
            if order:
                order.status = models.OrderStatus.active
            await db.commit()

    return {"received": True}


@router.post("/release/{order_id}")
async def release_payment(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(select(models.Order).where(models.Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order or order.client_id != current_user.id:
        raise HTTPException(status_code=404, detail="Order not found")

    pay_result = await db.execute(
        select(models.Payment).where(models.Payment.order_id == order_id)
    )
    payment = pay_result.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    # Release: update freelancer balance
    freelancer_result = await db.execute(
        select(models.User).where(models.User.id == order.freelancer_id)
    )
    freelancer = freelancer_result.scalar_one_or_none()
    if freelancer:
        freelancer.balance += payment.amount - payment.platform_fee

    payment.status = models.PaymentStatus.released
    order.status = models.OrderStatus.completed
    await db.commit()
    return {"detail": "Payment released successfully"}
