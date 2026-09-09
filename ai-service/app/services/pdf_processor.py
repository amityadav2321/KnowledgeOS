from pathlib import Path

from pypdf import PdfReader


def extract_text_from_pdf(pdf_path: str | Path) -> str:
    """
    Extract text from all pages of a PDF.

    Args:
        pdf_path: Path to the PDF file.

    Returns:
        Combined text extracted from the PDF.
    """

    pdf_path = Path(pdf_path)

    if not pdf_path.exists():
        raise FileNotFoundError(
            f"PDF file not found: {pdf_path}"
        )

    if pdf_path.suffix.lower() != ".pdf":
        raise ValueError(
            f"Expected a PDF file, got: {pdf_path.suffix}"
        )

    reader = PdfReader(str(pdf_path))

    pages = []

    for page in reader.pages:
        # "layout" mode reconstructs line breaks from each character's
        # x/y position on the page, instead of emitting text purely in
        # PDF content-stream order. Plain extraction frequently merges
        # entire table rows (or several rows) into one run-on line when
        # a PDF doesn't use explicit line-break operators between them.
        text = page.extract_text(extraction_mode="layout") or ""

        if text.strip():
            pages.append(text.strip())

    return "\n\n".join(pages)


def get_pdf_info(pdf_path: str | Path) -> dict:
    """
    Return basic information about a PDF.

    Args:
        pdf_path: Path to the PDF file.

    Returns:
        Dictionary containing file name, page count and extracted text length.
    """

    pdf_path = Path(pdf_path)

    if not pdf_path.exists():
        raise FileNotFoundError(
            f"PDF file not found: {pdf_path}"
        )

    reader = PdfReader(str(pdf_path))

    text = extract_text_from_pdf(pdf_path)

    return {
        "file_name": pdf_path.name,
        "page_count": len(reader.pages),
        "text_length": len(text),
    }