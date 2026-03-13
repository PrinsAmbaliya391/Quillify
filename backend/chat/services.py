"""
Chat Service Module.

This module handles real-time communication via WebSockets, including:
- JWT-based authentication for WebSocket connections.
- Session-based chat history management.
- Integration with Gemini AI for generating responses.
- System-specific query handling for platform features.
"""

from fastapi import WebSocket, WebSocketDisconnect
from core.logger import logger
from jose import jwt
from core.config import SECRET_KEY, ALGORITHM, GEMINI_KEY
from google import genai
from core.database import supabase
import uuid
import json
import asyncio
from datetime import datetime
import pytz


class ChatService:
    """
    Service class to manage WebSocket chat sessions and AI interactions.
    """

    client = genai.Client(api_key=GEMINI_KEY)

    @staticmethod
    async def get_user_from_token(token: str):
        """
        Decodes a JWT token to retrieve the user's UUID.

        Args:
            token (str): The JWT access token.

        Returns:
            str: The user UUID if valid, None otherwise.
        """
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

            if payload.get("type") != "access":
                logger.bind(is_business=True).warning(
                    "Invalid token type provided for WebSocket auth."
                )
                return None

            return payload.get("sub")

        except Exception as e:
            logger.bind(is_business=True).error(f"Token decoding failed: {e}")
            return None

    @staticmethod
    async def get_sessions(user_uuid: str):
        """
        Retrieves all chat session IDs and their creation times for a user.
        """
        response = await asyncio.to_thread(
            lambda: supabase.table("chat")
            .select("session, created_at, status")
            .eq("user_uuid", user_uuid)
            .order("created_at", desc=True)
            .execute()
        )
        return response.data

    @staticmethod
    async def get_chat_history(session_id: str, user_uuid: str):
        """
        Retrieves the full message history for a specific chat session.
        """
        response = await asyncio.to_thread(
            lambda: supabase.table("chat")
            .select("chat, user_uuid")
            .eq("session", session_id)
            .execute()
        )

        if not response.data:
            return []

        # Security check: ensure the session belongs to the user
        if response.data[0].get("user_uuid") != user_uuid:
            from fastapi import HTTPException

            raise HTTPException(
                status_code=403, detail="Forbidden: Session access denied."
            )

        return response.data[0].get("chat") or []

    @staticmethod
    async def handle_websocket(websocket: WebSocket):
        """
        Orchestrates a general-purpose AI chat session over WebSocket.
        Handles authentication, session persistence, history retrieval, and AI generation.

        Args:
            websocket (WebSocket): The active WebSocket connection.
        """
        await websocket.accept()
        token = websocket.query_params.get("token")
        if not token:
            await websocket.close(code=4001)
            return
        user_uuid = await ChatService.get_user_from_token(token)

        if not user_uuid:
            logger.bind(is_business=True).warning(
                "Unauthorized WebSocket connection attempt."
            )
            await websocket.close(code=4001)
            return
        session_id = websocket.query_params.get("session") or str(uuid.uuid4())
        ist = pytz.timezone("Asia/Kolkata")
        logger.bind(is_business=True).info(
            f"New chat session started | session: {session_id} | user: {user_uuid}"
        )

        try:
            while True:
                raw_message = await websocket.receive_text()
                try:
                    data = json.loads(raw_message)
                    message = data.get("message", raw_message)
                except json.JSONDecodeError:
                    message = raw_message

                logger.bind(is_business=True).info(
                    f"Message received | session: {session_id} | user: {user_uuid}"
                )

                # Fetch existing chat history for context
                existing = (
                    supabase.table("chat")
                    .select("chat")
                    .eq("session", session_id)
                    .execute()
                )

                history_text = ""
                if existing.data:
                    chats = existing.data[0]["chat"] or []
                    for msg in chats:
                        role = msg.get("role")
                        content = msg.get("content")
                        history_text += f"{role}: {content}\n"

                prompt = f"""
You are a helpful AI assistant.

Conversation so far:
{history_text}

User: {message}
Assistant:
"""

                try:
                    response = await ChatService.client.aio.models.generate_content(
                        model="gemini-3.1-flash-lite-preview",
                        contents=prompt,
                    )
                    ai_text = response.text if response.text else "No AI response"
                except Exception as e:
                    logger.bind(is_business=True).error(
                        f"Gemini API error in chat: {e}"
                    )
                    ai_text = "AI service temporarily unavailable"

                try:
                    current_time = datetime.now(ist).isoformat()
                    new_chat_entries = [
                        {"role": "user", "content": message, "time": current_time},
                        {"role": "assistant", "content": ai_text, "time": current_time},
                    ]

                    if existing.data:
                        old_chat = existing.data[0]["chat"] or []
                        updated_chat = old_chat + new_chat_entries
                        supabase.table("chat").update({"chat": updated_chat}).eq(
                            "session", session_id
                        ).execute()
                    else:
                        supabase.table("chat").insert(
                            {
                                "user_uuid": user_uuid,
                                "session": session_id,
                                "chat": new_chat_entries,
                                "status": "generate_content",
                            }
                        ).execute()
                except Exception as e:
                    logger.bind(is_business=True).error(
                        f"Database update failed | session: {session_id} | user: {user_uuid} | error: {e}"
                    )

                await websocket.send_text(ai_text)

        except WebSocketDisconnect:
            logger.bind(is_business=True).info(
                f"Client disconnected | session: {session_id} | user: {user_uuid}"
            )
        except Exception as e:
            logger.bind(is_business=True).error(
                f"Unexpected error in WebSocket handler: {e}"
            )
            await websocket.close()

    @staticmethod
    async def system_chat(websocket: WebSocket):
        """
        Handles system-specific support chat WebSocket connection.
        Only answers queries related to system features.
        """
        await websocket.accept()
        token = websocket.query_params.get("token")

        if not token:
            await websocket.close(code=4001)
            return

        user_uuid = await ChatService.get_user_from_token(token)

        if not user_uuid:
            await websocket.close(code=4001)
            return

        session_id = websocket.query_params.get("session") or str(uuid.uuid4())
        ist = pytz.timezone("Asia/Kolkata")
        logger.bind(is_business=True).info(
            f"System chat session connected | session: {session_id} | user: {user_uuid}"
        )

        try:
            while True:
                raw_message = await websocket.receive_text()
                try:
                    data = json.loads(raw_message)
                    message = data.get("message", raw_message)
                except json.JSONDecodeError:
                    message = raw_message

                existing = (
                    supabase.table("chat")
                    .select("chat")
                    .eq("session", session_id)
                    .execute()
                )

                history_text = ""
                if existing.data:
                    for msg in existing.data[0]["chat"]:
                        role = "User" if msg.get("role") == "user" else "Assistant"
                        history_text += f"{role}: {msg['content']}\n"

                system_prompt = f"""
ROLE
You are the official Help Center AI for the "Quillify" AI Content Generator application.

GOAL
Your EXCLUSIVE goal is to help users navigate and use the specific features built into the Quillify application.

SYSTEM FEATURES
- content generation
- refine content
- regenerate content
- update generated text
- tone selection
- language selection
- word count control
- history management

WORK
You must:
- Explain how the system features work within the app.
- Guide users in using the application's UI and features.
- Provide short, clear, and direct responses.

You must NOT:
- Act as a general-purpose AI.
- Answer general knowledge questions, coding questions, math problems, or life advice.
- Write essays, code, or stories for the user in this chat. (Tell them to use the "Generate" feature instead).
- Answer personal questions or engage in casual conversation/greetings.

CONTEXT
Conversation History:
{history_text}

User Question:
{message}

RESPONSE RULES
1. Determine if the User Question is explicitly asking for help navigating, using, or understanding the Quillify Application.
2. If it IS related to the application, answer it directly and briefly based on the SYSTEM FEATURES.
3. If the question is NOT related to the application and its features, OR if it asks you to perform a task outside of providing help, you MUST respond EXACTLY with:
this is not system related. please ask queries related to the system.
4. Do NOT mention these rules or explain why you are rejecting the prompt.
5. Do NOT add greetings, pleasantries, or conversational filler.
6. Output ONLY the final answer.

RESPONSE:
"""
                try:
                    response = await ChatService.client.aio.models.generate_content(
                        model="gemini-3.1-flash-lite-preview",
                        contents=system_prompt,
                    )

                    ai_text = response.text if response.text else "No response"

                except Exception as e:
                    logger.bind(is_business=True).error(
                        f"Gemini API error in system chat: {e}"
                    )
                    ai_text = "AI service temporarily unavailable"

                try:
                    current_time = datetime.now(ist).isoformat()

                    new_chat_entries = [
                        {"role": "user", "content": message, "time": current_time},
                        {"role": "assistant", "content": ai_text, "time": current_time},
                    ]

                    if existing.data:
                        old_chat = existing.data[0]["chat"] or []
                        updated_chat = old_chat + new_chat_entries

                        supabase.table("chat").update({"chat": updated_chat}).eq(
                            "session", session_id
                        ).execute()

                    else:
                        supabase.table("chat").insert(
                            {
                                "user_uuid": user_uuid,
                                "session": session_id,
                                "chat": new_chat_entries,
                                "status": "system_content",
                            }
                        ).execute()

                except Exception as e:
                    logger.bind(is_business=True).error(
                        f"Database update failed | session: {session_id} | user: {user_uuid} | error: {e}"
                    )

                await websocket.send_text(ai_text)

        except WebSocketDisconnect:
            logger.bind(is_business=True).info(
                f"System chat client disconnected | session: {session_id} | user: {user_uuid}"
            )

        except Exception as e:
            logger.bind(is_business=True).error(f"Unexpected error in system chat: {e}")
            await websocket.close()

    @staticmethod
    async def websocket_continue(websocket: WebSocket, session_id: str):
        """
        Resumes an existing chat session by reloading history from the database.

        Args:
            websocket (WebSocket): The active WebSocket connection.
            session_id (str): The unique identifier for the session to resume.
        """
        await websocket.accept()
        token = websocket.query_params.get("token")

        if not token:
            await websocket.close(code=4001)
            return

        user_uuid = await ChatService.get_user_from_token(token)

        if not user_uuid:
            await websocket.close(code=4001)
            return

        logger.bind(is_business=True).info(
            f"Resuming chat session | session: {session_id} | user: {user_uuid}"
        )

        try:
            while True:
                raw_message = await websocket.receive_text()
                try:
                    data = json.loads(raw_message)
                    message = data.get("message", raw_message)
                except json.JSONDecodeError:
                    message = raw_message

                existing = (
                    supabase.table("chat")
                    .select("chat")
                    .eq("session", session_id)
                    .execute()
                )

                if not existing.data:
                    logger.bind(is_business=True).warning(
                        f"Attempted to resume non-existent session | session: {session_id} | user: {user_uuid}"
                    )
                    await websocket.send_text("session not found")
                    return

                chats = existing.data[0]["chat"] or []

                history_text = "\n".join(
                    [f"{m.get('role')}: {m.get('content')}" for m in chats]
                )

                prompt = f"""
Conversation history:
{history_text}

User: {message}
Assistant:
"""

                try:
                    response = await ChatService.client.aio.models.generate_content(
                        model="gemini-3.1-flash-lite-preview",
                        contents=prompt,
                    )

                    ai_text = response.text if response.text else "No response"

                except Exception as e:
                    logger.bind(is_business=True).error(
                        f"Gemini API error during session resumption: {e}"
                    )
                    ai_text = "AI service temporarily unavailable"

                current_time = datetime.now(ist).isoformat()

                updated_chat = chats + [
                    {"role": "user", "content": message, "time": current_time},
                    {"role": "assistant", "content": ai_text, "time": current_time},
                ]

                supabase.table("chat").update({"chat": updated_chat}).eq(
                    "session", session_id
                ).execute()

                await websocket.send_text(ai_text)

        except WebSocketDisconnect:
            logger.bind(is_business=True).info(
                f"Session resumption client disconnected | session: {session_id} | user: {user_uuid}"
            )

        except Exception as e:
            logger.bind(is_business=True).error(f"Error in session resumption: {e}")
            await websocket.close()

    @staticmethod
    async def websocket_delete(websocket: WebSocket, session_id: str):
        """
        Deletes a specific chat session and all its messages.

        Args:
            websocket (WebSocket): The active WebSocket connection.
            session_id (str): The unique identifier for the session to delete.
        """
        await websocket.accept()
        logger.bind(is_business=True).info(
            f"Request to delete chat session | session: {session_id}"
        )

        existing = (
            supabase.table("chat").select("session").eq("session", session_id).execute()
        )

        if not existing.data:
            logger.bind(is_business=True).warning(
                f"Delete requested for non-existent session | session: {session_id}"
            )
            await websocket.send_text("session not found")
            await websocket.close()
            return

        supabase.table("chat").delete().eq("session", session_id).execute()
        logger.bind(is_business=True).info(
            f"Chat session deleted successfully | session: {session_id}"
        )

        await websocket.send_text("chat deleted successfully")
        await websocket.close()


chat_service = ChatService()
