import re


def normalize_text(text: str) -> str:
    """
    Normalize extracted document text while preserving
    paragraphs and important policy structure.
    """

    if not text:
        return ""

    # Normalize line endings
    text = text.replace("\r\n", "\n")
    text = text.replace("\r", "\n")

    # Normalize spaces and tabs
    text = re.sub(r"[ \t]+", " ", text)

    # Remove spaces around newlines
    text = re.sub(r" *\n *", "\n", text)

    # Avoid excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


def split_long_text(
    text: str,
    chunk_size: int,
    overlap: int,
) -> list[str]:
    """
    Split a long section into overlapping pieces.

    Prefer sentence boundaries.
    """

    chunks = []

    start = 0
    text_length = len(text)

    while start < text_length:

        end = min(
            start + chunk_size,
            text_length
        )

        # Try to end at a sentence boundary
        if end < text_length:

            boundary_candidates = [
                text.rfind(". ", start, end),
                text.rfind("? ", start, end),
                text.rfind("! ", start, end),
                text.rfind("; ", start, end),
            ]

            boundary = max(boundary_candidates)

            # Only use boundary if chunk remains reasonably large
            if boundary > start + int(chunk_size * 0.55):
                end = boundary + 1

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end >= text_length:
            break

        next_start = end - overlap

        if next_start <= start:
            next_start = end

        start = next_start

    return chunks


def split_into_chunks(
    text: str,
    chunk_size: int = 1200,
    overlap: int = 150,
) -> list[str]:
    """
    Split a document into semantically useful chunks.

    Strategy:
    1. Preserve paragraphs/sections.
    2. Keep related paragraphs together.
    3. Split only when a section becomes too large.
    4. Preserve tables and policy statements as much as possible.
    """

    if not text or not text.strip():
        return []

    if overlap >= chunk_size:
        raise ValueError(
            "overlap must be smaller than chunk_size"
        )

    text = normalize_text(text)

    # --------------------------------------------------
    # Split document into paragraphs
    # --------------------------------------------------

    paragraphs = [
        paragraph.strip()
        for paragraph in re.split(
            r"\n\s*\n",
            text
        )
        if paragraph.strip()
    ]

    chunks = []
    current = ""

    for paragraph in paragraphs:

        # --------------------------------------------------
        # Very large paragraph/section
        # --------------------------------------------------

        if len(paragraph) > chunk_size:

            if current:
                chunks.append(
                    current.strip()
                )
                current = ""

            large_chunks = split_long_text(
                paragraph,
                chunk_size,
                overlap
            )

            chunks.extend(
                large_chunks
            )

            continue

        # --------------------------------------------------
        # Add paragraph to current chunk
        # --------------------------------------------------

        if not current:

            current = paragraph

        elif (
            len(current)
            + 2
            + len(paragraph)
            <= chunk_size
        ):

            current += (
                "\n\n"
                + paragraph
            )

        else:

            chunks.append(
                current.strip()
            )

            # Small overlap between semantic sections
            previous_tail = (
                current[-overlap:].strip()
            )

            current = (
                previous_tail
                + "\n\n"
                + paragraph
            )

    # --------------------------------------------------
    # Final chunk
    # --------------------------------------------------

    if current.strip():

        chunks.append(
            current.strip()
        )

    # --------------------------------------------------
    # Final cleanup
    # --------------------------------------------------

    cleaned_chunks = []

    for chunk in chunks:

        chunk = normalize_text(chunk)

        if chunk and (
            not cleaned_chunks
            or chunk != cleaned_chunks[-1]
        ):

            cleaned_chunks.append(
                chunk
            )

    return cleaned_chunks