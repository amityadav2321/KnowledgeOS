import re


def clean_text(text: str) -> str:
    """
    Clean extracted PDF text while preserving
    the actual meaning and structure of the document.
    """

    if not text:
        return ""

    # Normalize line endings.
    text = text.replace("\r\n", "\n")
    text = text.replace("\r", "\n")

    # Remove excessive spaces while keeping newlines.
    text = re.sub(r"[ \t]+", " ", text)

    # Remove spaces around newlines.
    text = re.sub(r" *\n *", "\n", text)

    # Remove excessive blank lines.
    text = re.sub(r"\n{3,}", "\n\n", text)

    # Remove spaces before common punctuation.
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)

    # Remove trailing and leading whitespace.
    text = text.strip()

    return text