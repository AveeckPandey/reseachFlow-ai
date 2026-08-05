import os
from pathlib import Path
from functools import lru_cache

BASE_DIR = Path(__file__).resolve().parent.parent

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

if load_dotenv is not None:
    load_dotenv(BASE_DIR / ".env")
    load_dotenv(BASE_DIR / ".env.local", override=True)


class LLMService:
    """
    Centralized LLM service supporting both Gemini and local Ollama.
    """

    def __init__(self):
        self.provider = os.getenv("LLM_PROVIDER", "gemini").lower()
        self.api_key = os.getenv("GOOGLE_API_KEY")
        self.ollama_base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
        self.ollama_model = os.getenv("OLLAMA_MODEL", "llama3")
        self.flash_llm = None
        self.pro_llm = None

    def _build_llm(self, model: str, temperature: float):
        if self.provider == "ollama":
            try:
                from langchain_ollama import ChatOllama
            except ImportError as exc:
                raise ImportError(
                    "langchain-ollama is not installed in the active environment."
                ) from exc
            return ChatOllama(
                model=self.ollama_model,
                temperature=temperature,
                base_url=self.ollama_base_url,
            )

        # Default Gemini
        try:
            from langchain_google_genai import ChatGoogleGenerativeAI
        except ImportError as exc:
            raise ImportError(
                "langchain-google-genai is not installed in the active environment."
            ) from exc

        if not self.api_key:
            raise ValueError(
                "GOOGLE_API_KEY not found in environment."
            )

        return ChatGoogleGenerativeAI(
            model=model,
            temperature=temperature,
            max_retries=3,
            google_api_key=self.api_key,
        )

    def get_llm(self, agent_type: str = "default"):
        flash_model = os.getenv("GEMINI_FLASH_MODEL", "gemini-3.5-flash")
        pro_model = os.getenv("GEMINI_PRO_MODEL", "gemini-3.1-pro-preview")

        if self.flash_llm is None:
            self.flash_llm = self._build_llm(
                model=flash_model,
                temperature=0.3,
            )

        if self.pro_llm is None:
            self.pro_llm = self._build_llm(
                model=pro_model,
                temperature=0.1,
            )

        use_pro = os.getenv("USE_PRO_MODELS", "false").lower() == "true"

        # If using Ollama, we direct all agent queries to the local model instance
        if self.provider == "ollama":
            return self.flash_llm

        mapping = {
            "search": self.flash_llm,
            "research": self.flash_llm,
            "writer": self.flash_llm,
            "fact_checker": self.pro_llm if use_pro else self.flash_llm,
            "planner": self.pro_llm if use_pro else self.flash_llm,
            "critic": self.pro_llm if use_pro else self.flash_llm,
            "default": self.flash_llm,
        }

        return mapping.get(agent_type, self.flash_llm)


@lru_cache
def get_llm_service():
    return LLMService()


llm_service = get_llm_service()
