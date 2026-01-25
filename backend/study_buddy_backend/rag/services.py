from llama_index.core import (
    StorageContext,
    load_index_from_storage,
    Settings,
    VectorStoreIndex,
    SimpleDirectoryReader,
    Document
)

from llama_index.vector_stores.faiss import FaissVectorStore
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.llms.ollama import Ollama
import faiss
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
STORAGE_DIR = BASE_DIR / "storage"
MEDIA_DIR = BASE_DIR / "media"/"documents"

Settings.embed_model = HuggingFaceEmbedding(
    model_name="BAAI/bge-small-en-v1.5")
Settings.llm = Ollama(
    model="llama3.2",
    request_timeout=300.0,
    context_window=2048,
    additional_kwargs={"num_ctx": 2048}
)


class RAGService:
    _instance = None
    _index = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def get_index(self, force_reload: bool = False):
        """
        Load or create FAISS index
        """
        if force_reload:
            self._index = None

        if self._index is not None:
            return self._index

        if self._index_exists():
            self._index = self._load_index()
        else:
            self._index = self._create_empty_index()

        return self._index

    def _index_exists(self) -> bool:
        return (STORAGE_DIR / "default__vector_store.faiss").exists()

    def _load_index(self) -> VectorStoreIndex:
        vector_store = FaissVectorStore.from_persist_dir(str(STORAGE_DIR))
        storage_context = StorageContext.from_defaults(
            vector_store=vector_store,
            persist_dir=str(STORAGE_DIR)
        )
        return load_index_from_storage(storage_context)

    def _create_empty_index(self):
        os.makedirs(STORAGE_DIR, exist_ok=True)
        faiss_index = faiss.IndexFlatL2(384)
        vector_store = FaissVectorStore(faiss_index=faiss_index)
        storage_context = StorageContext.from_defaults(
            vector_store=vector_store)

        # Create with empty document for initialization
        index = VectorStoreIndex.from_documents(
            [Document(text="Placeholder document for initialization.")],
            storage_context=storage_context
        )

        index.storage_context.persist(persist_dir=str(STORAGE_DIR))
        return index

    def ingest_document(self, file_path: str) -> bool:
        try:
            reader = SimpleDirectoryReader(input_files=[file_path])
            documents = reader.load_data()

            if not documents:
                print(f"No valid content found in: {file_path}")
                return False

            # Get existing index (don't reset - we want to add to existing)
            index = self.get_index()

            ingested_count = 0
            for doc in documents:
                if doc.text and doc.text.strip():
                    print(
                        f"Ingesting chunk with {len(doc.text)} characters from {file_path}")
                    index.insert(doc)
                    ingested_count += 1

            # Persist after each file to ensure data is saved
            index.storage_context.persist(persist_dir=str(STORAGE_DIR))
            print(
                f"Successfully ingested {ingested_count} chunks from {file_path}")

            return True

        except Exception as e:
            print(f"Error ingesting document: {e}")
            import traceback
            traceback.print_exc()
            return False

    def ingest_multiple_documents(self, file_paths: list) -> dict:
        """
        Ingest multiple documents at once - more efficient than one at a time
        """
        results = {"success": [], "failed": []}

        try:
            # Get or create index once
            index = self.get_index()

            for file_path in file_paths:
                try:
                    reader = SimpleDirectoryReader(input_files=[file_path])
                    documents = reader.load_data()

                    if not documents:
                        print(f"No valid content found in: {file_path}")
                        results["failed"].append(file_path)
                        continue

                    for doc in documents:
                        if doc.text and doc.text.strip():
                            index.insert(doc)

                    results["success"].append(file_path)
                    print(f"Ingested: {file_path}")

                except Exception as e:
                    print(f"Failed to ingest {file_path}: {e}")
                    results["failed"].append(file_path)

            # Persist once after all files are processed
            index.storage_context.persist(persist_dir=str(STORAGE_DIR))
            print(f"Persisted index with {len(results['success'])} new files")

        except Exception as e:
            print(f"Error in batch ingestion: {e}")
            import traceback
            traceback.print_exc()

        return results

    def reset_index(self):
        """Reset the index (used when deleting all documents)"""
        self._index = None

    def query(self, question: str) -> str:
        try:
            index = self.get_index()
            query_engine = index.as_query_engine(similarity_top_k=5)
            response = query_engine.query(question)

            result = str(response)
            if not result or result.strip() == "":
                return "I couldn't find relevant information in the uploaded documents."
            return result
        except Exception as e:
            print(f"Query error: {e}")
            import traceback
            traceback.print_exc()
            return f"Error processing query: {e}"

    def get_all_content_summary(self) -> str:
        """Get a summary of all document content for broad queries"""
        try:
            index = self.get_index()
            docstore = index.docstore

            if not docstore or not docstore.docs:
                return ""

            # Collect text from all documents
            all_text = []
            for doc_id, doc in docstore.docs.items():
                if hasattr(doc, 'text') and doc.text and doc.text.strip():
                    # Skip placeholder
                    if "Placeholder document" not in doc.text:
                        # First 1000 chars of each doc
                        all_text.append(doc.text[:1000])

            # Limit to first 10 chunks
            return "\n\n---\n\n".join(all_text[:10])
        except Exception as e:
            print(f"Error getting content summary: {e}")
            return ""

    def is_instructional_query(self, question: str) -> bool:
        """Check if the query is asking for a task like flashcards, quiz, summary"""
        instructional_keywords = [
            'flashcard', 'quiz', 'mcq', 'multiple choice', 'summarize', 'summary',
            'explain', 'create', 'make', 'generate', 'test me', 'quiz me',
            'help me study', 'key points', 'main ideas', 'review'
        ]
        question_lower = question.lower()
        return any(keyword in question_lower for keyword in instructional_keywords)

    def _retrieve_context(self, question: str, top_k: int = 5) -> tuple[str, float]:
        """
        Retrieve relevant context from the index and return context + relevance score.
        Returns (context_text, max_similarity_score)
        """
        try:
            index = self.get_index()
            retriever = index.as_retriever(similarity_top_k=top_k)
            nodes = retriever.retrieve(question)

            if not nodes:
                return "", 0.0

            # Filter out placeholder documents
            valid_nodes = [
                node for node in nodes
                if "Placeholder document" not in node.text
            ]

            if not valid_nodes:
                return "", 0.0

            # Get the highest similarity score (lower distance = better match for L2)
            # LlamaIndex returns score where higher is better after normalization
            max_score = max(
                node.score for node in valid_nodes) if valid_nodes else 0.0

            # Combine context from retrieved nodes
            context_parts = []
            for node in valid_nodes:
                context_parts.append(node.text)

            context_text = "\n\n---\n\n".join(context_parts)
            return context_text, max_score

        except Exception as e:
            print(f"Error retrieving context: {e}")
            return "", 0.0

    def _has_documents(self) -> bool:
        """Check if there are any real documents in the index (not just placeholder)"""
        try:
            index = self.get_index()
            docstore = index.docstore

            if not docstore or not docstore.docs:
                return False

            for doc_id, doc in docstore.docs.items():
                if hasattr(doc, 'text') and doc.text:
                    if "Placeholder document" not in doc.text:
                        return True
            return False
        except Exception:
            return False

    def chat(self, question: str, chat_history: list = None) -> str:
        try:
            # First check if we have any documents
            if not self._has_documents():
                return "📚 No documents uploaded yet! Please upload your study materials first, then I can help you learn from them."

            # Retrieve relevant context
            context, relevance_score = self._retrieve_context(
                question, top_k=5)

            # Threshold for determining if context is relevant
            # Adjust this value based on testing (0.3-0.5 is usually reasonable)
            RELEVANCE_THRESHOLD = 0.25

            print(
                f"Query: {question[:50]}... | Relevance score: {relevance_score:.3f}")

            if not context or relevance_score < RELEVANCE_THRESHOLD:
                return """🔍 I couldn't find relevant information about this topic in your uploaded documents.

**What I can help with:**
I can only answer questions based on the study materials you've uploaded. Your current documents don't seem to contain information about this topic.

**Suggestions:**
- Upload documents related to this topic
- Try rephrasing your question
- Ask about topics covered in your uploaded materials

Would you like me to summarize what topics are covered in your current documents?"""

            # Build prompt with strict context grounding
            system_prompt = """You are Study Buddy, an AI tutor that ONLY answers based on the provided context.

CRITICAL RULES:
1. ONLY use information from the CONTEXT PROVIDED BELOW to answer questions
2. If the context doesn't contain the answer, say "This topic is not covered in your uploaded documents"
3. NEVER use your general knowledge to answer - only the provided context
4. Always cite or reference the material when possible
5. Be helpful and format responses clearly with markdown

Your capabilities (using ONLY the provided context):
- Answer questions about the study materials
- Create flashcards from the content
- Generate quizzes/MCQs from the materials
- Summarize topics covered in the documents
- Explain concepts found in the materials

When creating flashcards, format as:
**Flashcard 1:**
Q: [Question from context]
A: [Answer from context]

When creating MCQs, format as:
**Question 1:** [Question from context]
A) [Option]
B) [Option]
C) [Option]
D) [Option]
**Correct Answer:** [Letter]"""

            # Create augmented prompt with context
            augmented_prompt = f"""CONTEXT FROM UPLOADED DOCUMENTS:
---
{context}
---

USER QUESTION: {question}

Remember: ONLY answer based on the context above. If the context doesn't contain relevant information to answer this question, clearly state that this topic is not covered in the uploaded documents."""

            # Use query engine with context mode for strict grounding
            # For instructional queries, we already have context, just use LLM directly
            llm = Settings.llm
            full_prompt = f"{system_prompt}\n\n{augmented_prompt}"
            response = llm.complete(full_prompt)

            result = str(response)
            if not result or result.strip() == "":
                return "I couldn't generate a response. Please try rephrasing your question."
            return result

        except Exception as e:
            print(f"Chat error: {e}")
            import traceback
            traceback.print_exc()
            return f"Error processing chat: {e}"

    def get_index_stats(self) -> dict:
        """Debug method to check index status"""
        try:
            index = self.get_index()
            docstore = index.docstore
            return {
                "index_exists": self._index_exists(),
                "storage_dir": str(STORAGE_DIR),
                "num_documents": len(docstore.docs) if docstore else 0,
            }
        except Exception as e:
            return {"error": str(e)}


rag_service = RAGService()
