import json
import os
import urllib.error
import urllib.request
from abc import ABC, abstractmethod

from dotenv import load_dotenv

load_dotenv()


class LLMProvider(ABC):
    """
    Abstract interface for all LLM providers used by KnowledgeOS.
    """

    @abstractmethod
    def generate_structured(self, system_prompt: str, user_prompt: str) -> dict:
        raise NotImplementedError


class OllamaProvider(LLMProvider):
    """
    Local LLM provider using Ollama.

    KnowledgeOS sends retrieved enterprise context to the local model
    and expects a JSON response.
    """

    def __init__(self):
        self.base_url = os.getenv(
            "OLLAMA_BASE_URL",
            "http://127.0.0.1:11434"
        )

        self.model = os.getenv(
            "OLLAMA_MODEL",
            "llama3.2:3b"
        )

    def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str
    ) -> dict:

        payload = {
            "model": self.model,
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0
            },
            "messages": [
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": user_prompt
                }
            ]
        }

        request = urllib.request.Request(
            f"{self.base_url}/api/chat",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json"
            },
            method="POST"
        )

        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                response_data = json.loads(
                    response.read().decode("utf-8")
                )

        except urllib.error.URLError as exc:
            raise RuntimeError(
                "Could not connect to Ollama. "
                "Make sure Ollama is running on "
                f"{self.base_url}."
            ) from exc

        except Exception as exc:
            raise RuntimeError(
                f"Ollama request failed: {exc}"
            ) from exc

        content = (
            response_data
            .get("message", {})
            .get("content")
        )

        if not content:
            raise RuntimeError(
                "Ollama returned an empty response."
            )

        try:
            return json.loads(content)

        except json.JSONDecodeError as exc:
            raise RuntimeError(
                "Ollama returned invalid JSON."
            ) from exc


def get_llm_provider() -> LLMProvider:
    """
    Select the LLM provider from environment configuration.

    Supported providers:
    - ollama
    """

    provider_name = os.getenv(
        "LLM_PROVIDER",
        "ollama"
    ).lower()

    if provider_name == "ollama":
        return OllamaProvider()

    raise RuntimeError(
        f"Unsupported LLM provider: {provider_name}"
    )