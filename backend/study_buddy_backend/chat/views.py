from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import ChatSession, Message
from .serializers import ChatSessionSerializer, MessageSerializer, ChatRequestSerializer
from rag.services import rag_service


class ChatSessionViewSet(viewsets.ModelViewSet):
    queryset = ChatSession.objects.all()
    serializer_class = ChatSessionSerializer

    @action(detail=False, methods=["post"])
    def send_message(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        message_content = serializer.validated_data["message"]
        session_id = serializer.validated_data.get("session_id")

        # Get or create session
        if session_id:
            session = ChatSession.objects.get(id=session_id)
        else:
            session = ChatSession.objects.create(title=message_content[:50])

        # Save user message
        user_message = Message.objects.create(
            session=session,
            role=Message.Role.USER,
            content=message_content
        )

        # Get RAG response
        response_content = rag_service.chat(message_content)

        # Save assistant message
        assistant_message = Message.objects.create(
            session=session,
            role=Message.Role.ASSISTANT,
            content=response_content
        )

        return Response({
            "session_id": str(session.id),
            "user_message": MessageSerializer(user_message).data,
            "assistant_message": MessageSerializer(assistant_message).data,
        })
