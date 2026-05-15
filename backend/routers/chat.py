from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import List, Dict
from datetime import datetime

from database import get_db, AsyncSessionLocal
import models
from auth import get_current_user

router = APIRouter()

# In-memory connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, order_id: int, websocket: WebSocket):
        await websocket.accept()
        if order_id not in self.active_connections:
            self.active_connections[order_id] = []
        self.active_connections[order_id].append(websocket)

    def disconnect(self, order_id: int, websocket: WebSocket):
        if order_id in self.active_connections:
            self.active_connections[order_id].remove(websocket)

    async def broadcast(self, order_id: int, message: dict):
        if order_id in self.active_connections:
            for ws in self.active_connections[order_id]:
                await ws.send_json(message)


manager = ConnectionManager()


class MessageOut(BaseModel):
    id: int
    content: str
    sender_id: int
    order_id: int
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


@router.get("/orders/{order_id}/messages", response_model=List[MessageOut])
async def get_messages(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(
        select(models.Message).where(models.Message.order_id == order_id)
    )
    return result.scalars().all()


@router.websocket("/ws/{order_id}/{user_id}")
async def websocket_chat(websocket: WebSocket, order_id: int, user_id: int):
    await manager.connect(order_id, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            content = data.get("content", "")

            async with AsyncSessionLocal() as db:
                msg = models.Message(
                    content=content,
                    sender_id=user_id,
                    order_id=order_id,
                )
                db.add(msg)
                await db.commit()
                await db.refresh(msg)

            await manager.broadcast(order_id, {
                "id": msg.id,
                "content": msg.content,
                "sender_id": msg.sender_id,
                "order_id": msg.order_id,
                "created_at": msg.created_at.isoformat(),
            })
    except WebSocketDisconnect:
        manager.disconnect(order_id, websocket)
