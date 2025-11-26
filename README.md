# Study Buddy 📚

An AI-powered study companion that helps you learn from your documents using RAG (Retrieval-Augmented Generation).

## Features

- **Document Upload** – Upload PDFs and text files to build your knowledge base
- **Context-Aware Chat** – Ask questions and get answers grounded in your uploaded materials
- **Flashcard Generation** – Create flashcards from your study content
- **Quiz Creation** – Generate MCQs to test your understanding
- **Summarization** – Get concise summaries of topics from your documents

## Tech Stack

### Frontend
- Next.js 16 (App Router)
- Tailwind CSS v4
- TypeScript
- Lucide Icons

### Backend
- Django + Django REST Framework
- LlamaIndex for RAG pipeline
- FAISS vector store
- HuggingFace embeddings (`BAAI/bge-small-en-v1.5`)
- Ollama (Llama 3.2)

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+
- Ollama with `llama3.2` model

### Backend Setup

```bash
cd backend/study_buddy_backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### Start Ollama

```bash
ollama serve
```

Open [http://localhost:3000](http://localhost:3000) to start studying.

## Usage

1. **Upload Documents** – Go to the Library tab and upload your study materials
2. **Ask Questions** – Start a chat and ask questions about your documents
3. **Generate Study Aids** – Request flashcards, quizzes, or summaries

> **Note:** The AI only answers based on your uploaded documents. It won't use general knowledge for topics not covered in your materials.

## License

MIT
