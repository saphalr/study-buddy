from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import Document
from .serializers import DocumentSerializer, DocumentUploadSerializer
from rag.services import rag_service
import shutil
from pathlib import Path


class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer

    def create(self, request, *args, **kwargs):
        files = request.FILES.getlist('file')

        if not files:
            return Response(
                {"error": "No files provided"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # First, save all files to the database
        documents = []
        file_paths = []

        for file in files:
            document = Document.objects.create(
                title=request.data.get('title', file.name),
                file=file,
                status=Document.Status.PROCESSING
            )
            documents.append(document)
            file_paths.append(document.file.path)

        # Now batch ingest all documents at once
        ingest_results = rag_service.ingest_multiple_documents(file_paths)

        # Update document statuses based on results
        results = []
        for document in documents:
            if document.file.path in ingest_results["success"]:
                document.status = Document.Status.COMPLETED
            else:
                document.status = Document.Status.FAILED
            document.save()
            results.append(DocumentSerializer(document).data)

        return Response(results, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["delete"])
    def delete_all(self, request):
        """Delete all documents and reset the index"""
        # Get count before deletion
        count = Document.objects.count()

        # Delete all document records
        Document.objects.all().delete()

        # Delete media files
        media_dir = Path(__file__).resolve().parent.parent / \
            "media" / "documents"
        if media_dir.exists():
            shutil.rmtree(media_dir)
            media_dir.mkdir(parents=True, exist_ok=True)

        # Delete storage/index files
        storage_dir = Path(__file__).resolve().parent.parent / "storage"
        if storage_dir.exists():
            shutil.rmtree(storage_dir)

        # Reset the RAG service index
        rag_service.reset_index()

        return Response({
            "message": f"Deleted {count} documents and reset index",
            "deleted_count": count
        })

    @action(detail=False, methods=["get"])
    def debug_index(self, request):
        """Check the status of the RAG index"""
        stats = rag_service.get_index_stats()
        return Response(stats)

    @action(detail=False, methods=["post"])
    def test_query(self, request):
        """Test a direct query to the RAG system"""
        question = request.data.get("question", "What is an organization?")
        response = rag_service.query(question)
        return Response({
            "question": question,
            "response": response,
            "index_stats": rag_service.get_index_stats()
        })
