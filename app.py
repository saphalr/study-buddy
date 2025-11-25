import streamlit as st 
from llama_index.core import StorageContext, load_index_from_storage, Settings 
from llama_index.llms.ollama import Ollama
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.vector_stores.faiss import FaissVectorStore

Settings.llm = Ollama(model="llama3.2", request_timeout=300.0, context_window=2048,
        additional_kwargs={"num_ctx": 2048})
Settings.embed_model = HuggingFaceEmbedding(model_name="BAAI/bge-small-en-v1.5")

st.title("Study Buddy")

@st.cache_resource
def load_knowledge_base():
    vector_store = FaissVectorStore.from_persist_dir("./storage")
    storage_context = StorageContext.from_defaults(vector_store= vector_store, persist_dir="./storage")
    return load_index_from_storage(storage_context)

index = load_knowledge_base()
chat_engine = index.as_chat_engine(chat_mode="context", system_prompt="You are a helpful tutor. Use the context provided to answer questions.")

if prompt := st.chat_input("Ask a question about your notes..."):
    st.chat_message("user").write(prompt)
    response = chat_engine.chat(prompt)
    st.chat_message("assistant").write(str(response))
