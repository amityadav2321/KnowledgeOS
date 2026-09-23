"""Configurable local and hosted LLM providers.

Set LLM_API_KEY (and optionally LLM_PROVIDER, LLM_BASE_URL and LLM_MODEL) in
ai-service/.env to use a hosted API. With no key, Ollama is selected. Hosted
providers use the OpenAI chat-completions protocol; Gemini is supported too.
"""

import json
import os
import urllib.error
import urllib.request
from abc import ABC, abstractmethod

from dotenv import load_dotenv

load_dotenv()


class LLMProvider(ABC):
    @abstractmethod
    def generate_text(self, system_prompt: str, user_prompt: str) -> str:
        raise NotImplementedError

    def generate_structured(self, system_prompt: str, user_prompt: str) -> dict:
        content = self.generate_text(
            system_prompt + " Return only a valid JSON object, with no markdown.",
            user_prompt,
        )
        try:
            return json.loads(content)
        except json.JSONDecodeError as exc:
            cleaned = content.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
            start, end = cleaned.find("{"), cleaned.rfind("}")
            if start >= 0 and end > start:
                try:
                    return json.loads(cleaned[start : end + 1])
                except json.JSONDecodeError:
                    pass
            raise RuntimeError("LLM returned invalid JSON") from exc


class OllamaProvider(LLMProvider):
    def __init__(self):
        self.base_url = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
        self.model = os.getenv("OLLAMA_MODEL", "llama3.2:3b")

    def generate_text(self, system_prompt: str, user_prompt: str) -> str:
        payload = {
            "model": self.model,
            "stream": False,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "options": {"temperature": 0},
        }
        if "JSON object" in system_prompt:
            payload["format"] = "json"
        data = _post_json(f"{self.base_url}/api/chat", payload)
        content = data.get("message", {}).get("content")
        if not content:
            raise RuntimeError("Ollama returned an empty response")
        return content


class OpenAICompatibleProvider(LLMProvider):
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        self.model = os.getenv("LLM_MODEL", "gpt-4o-mini")

    def generate_text(self, system_prompt: str, user_prompt: str) -> str:
        payload = {
            "model": self.model,
            "temperature": 0,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        if "JSON object" in system_prompt:
            payload["response_format"] = {"type": "json_object"}
        data = _post_json(
            f"{self.base_url}/chat/completions",
            payload,
            {"Authorization": f"Bearer {self.api_key}"},
        )
        try:
            return data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise RuntimeError("Hosted LLM returned an unexpected response") from exc


class GeminiProvider(LLMProvider):
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.model = os.getenv("LLM_MODEL", "gemini-3.6-flash")
        self.base_url = os.getenv(
            "GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta"
        ).rstrip("/")

    def generate_text(self, system_prompt: str, user_prompt: str) -> str:
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {"temperature": 0},
        }
        data = _post_json(
            f"{self.base_url}/models/{self.model}:generateContent?key={self.api_key}",
            payload,
        )
        try:
            return "".join(part.get("text", "") for part in data["candidates"][0]["content"]["parts"])
        except (KeyError, IndexError, TypeError) as exc:
            raise RuntimeError("Gemini returned an unexpected response") from exc


def _post_json(url: str, payload: dict, headers: dict | None = None) -> dict:
    request_headers = {"Content-Type": "application/json", **(headers or {})}
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=request_headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=int(os.getenv("LLM_TIMEOUT_SECONDS", "90"))) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise RuntimeError(f"LLM API returned HTTP {exc.code}: {detail}") from exc
    except (urllib.error.URLError, TimeoutError) as exc:
        raise RuntimeError(f"Could not connect to configured LLM API: {exc}") from exc


def get_llm_provider() -> LLMProvider:
    configured = os.getenv("LLM_PROVIDER", "auto").strip().lower()
    if configured == "auto":
        if os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY"):
            configured = "openai-compatible"
        elif os.getenv("GEMINI_API_KEY"):
            configured = "gemini"
        else:
            configured = "ollama"
    if configured in {"ollama", "local"}:
        return OllamaProvider()
    if configured in {"openai", "openai-compatible", "external"}:
        api_key = os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY")
        if not api_key:
            return OllamaProvider()
        return OpenAICompatibleProvider(api_key)
    if configured == "gemini":
        api_key = os.getenv("LLM_API_KEY") or os.getenv("GEMINI_API_KEY")
        if not api_key:
            return OllamaProvider()
        return GeminiProvider(api_key)
    raise RuntimeError(f"Unsupported LLM provider: {configured}")


def generate_with_fallback(system_prompt: str, user_prompt: str) -> tuple[str, str]:
    """Use the configured provider and fall back to Ollama if hosted inference fails."""
    provider = get_llm_provider()
    try:
        return provider.generate_text(system_prompt, user_prompt), type(provider).__name__
    except Exception:
        if isinstance(provider, OllamaProvider):
            raise
        return OllamaProvider().generate_text(system_prompt, user_prompt), "OllamaProvider"
