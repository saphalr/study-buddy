# from operator import index
from llama_index.core import VectorStoreIndex, Document, Settings 
from llama_index.llms.ollama import Ollama
from llama_index.embeddings.huggingface import HuggingFaceEmbedding

def main():
    Settings.embed_model = Settings.embed_model = HuggingFaceEmbedding(model_name="BAAI/bge-small-en-v1.5")
    
    Settings.llm = Ollama(model="llama3.2", request_timeout=360,
                          context_window=2048,
        additional_kwargs={"num_ctx": 2048})
    data = ['The sky is blue.', 'The sun is bright.', 'Earth is the third planet from the Sun.', 'Python is a programming language.', 'AI is transforming the world.']
    documents = [Document(text=text) for text in data]
    index = VectorStoreIndex.from_documents(documents)
    query_engine = index.as_query_engine()
    response = query_engine.query("What color is the sky?")
    print(response)


if __name__ == "__main__":
    main()
