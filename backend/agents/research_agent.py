import os
import requests
import chromadb
from utils.logger import add_log, extract_text
from services.scraper_service import scrape_website
from services.llm_service import llm_service
from prompts.research_prompt import RESEARCH_PROMPT

# ChromaDB Setup
CHROMA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "chroma_db")
chroma_client = chromadb.PersistentClient(path=CHROMA_DIR)


def chunk_text(text: str, chunk_size: int = 1500, chunk_overlap: int = 300) -> list[str]:
    chunks = []
    start = 0
    text_len = len(text)
    while start < text_len:
        end = start + chunk_size
        chunks.append(text[start:end])
        start += chunk_size - chunk_overlap
    return chunks


def get_gemini_embeddings_batch(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise ValueError("GOOGLE_API_KEY not found in environment.")
    
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:batchEmbedContents?key={api_key}"
    
    requests_payload = []
    for text in texts:
        requests_payload.append({
            "model": "models/gemini-embedding-2",
            "content": {
                "parts": [{"text": text}]
            }
        })
    
    payload = {"requests": requests_payload}
    res = requests.post(url, json=payload, timeout=30)
    res.raise_for_status()
    embeddings_data = res.json()["embeddings"]
    return [item["values"] for item in embeddings_data]


def research_agent(state):
    state["current_agent"] = "Research Agent"
    add_log(
        state,
        f"Reading {len(state['search_results'])} sources..."
    )
    state["progress"] = 50

    llm = llm_service.get_llm("research")
    report_id = state.get("report_id")

    summaries = []
    documents = []
    
    # We will accumulate all chunks to embed and write in one batch at the end
    all_chunks = []
    all_metadata = []
    all_ids = []

    chunk_counter = 0

    for source in state["search_results"][:10]:
        link = source.get("link", "")
        title = source.get("title", "Untitled source")
        
        content = scrape_website(link)
        if not content:
            continue

        documents.append(content)

        # Generate summary
        prompt = RESEARCH_PROMPT.format(
            query=state["query"],
            content=content[:5000]
        )
        response = llm.invoke(prompt)
        
        summaries.append(
            {
                "summary": extract_text(response.content),
                "source": link,
                "title": title
            }
        )

        # Chunk content for ChromaDB
        chunks = chunk_text(content)
        for chunk in chunks:
            all_chunks.append(chunk)
            all_metadata.append({"source": link, "title": title})
            all_ids.append(f"chunk_{report_id}_{chunk_counter}")
            chunk_counter += 1

    # Save to ChromaDB if we have chunks and a valid report_id
    if all_chunks and report_id:
        try:
            add_log(state, f"Indexing {len(all_chunks)} text segments into vector store...")
            
            # Embed chunks in batches of 50 to avoid payload limits
            embeddings = []
            batch_size = 50
            for i in range(0, len(all_chunks), batch_size):
                batch_chunks = all_chunks[i:i + batch_size]
                batch_embeddings = get_gemini_embeddings_batch(batch_chunks)
                embeddings.extend(batch_embeddings)
            
            # Write to ChromaDB
            collection_name = f"report_{report_id}"
            
            # Delete collection if it exists (fresh run)
            try:
                chroma_client.delete_collection(name=collection_name)
            except Exception:
                pass
                
            collection = chroma_client.get_or_create_collection(name=collection_name)
            collection.add(
                documents=all_chunks,
                embeddings=embeddings,
                metadatas=all_metadata,
                ids=all_ids
            )
            add_log(state, "Vector index successfully created.")
        except Exception as e:
            add_log(state, f"Warning: Failed to index documents in vector store: {str(e)}")

    state["raw_documents"] = documents
    state["summaries"] = summaries

    return state
