from typing import Dict, Optional, Any

from pydantic import BaseModel, Field, field_validator


class RequestAnalysisInput(BaseModel):
    request: str = Field(
        ...,
        min_length=3,
        description="Natural-language employee request"
    )

    top_k: int = Field(
        default=5,
        ge=1,
        le=10,
        description="Number of knowledge chunks to retrieve"
    )


class RequestEntities(BaseModel):
    item: Optional[str] = None

    amount: Optional[float] = None

    leave_type: Optional[str] = None

    leave_days: Optional[float] = None

    resource: Optional[str] = None

    device_type: Optional[str] = None

    reason: Optional[str] = None

    date: Optional[str] = None

    severity: Optional[str] = None

    additional: Dict[str, Any] = Field(
        default_factory=dict
    )

    @field_validator("amount", mode="before")
    @classmethod
    def parse_amount(cls, value):
        """
        Convert common currency/number formats into float.

        Examples:
            ₹80000   -> 80000.0
            ₹80,000  -> 80000.0
            80,000   -> 80000.0
            "80000"  -> 80000.0
        """

        if value is None:
            return None

        if isinstance(value, (int, float)):
            return float(value)

        if isinstance(value, str):
            cleaned = (
                value
                .strip()
                .replace("₹", "")
                .replace(",", "")
                .replace("INR", "")
                .replace("Rs.", "")
                .replace("Rs", "")
                .strip()
            )

            if not cleaned:
                return None

            try:
                return float(cleaned)
            except ValueError:
                raise ValueError(
                    f"Invalid amount value: {value}"
                )

        return value

    @field_validator("leave_days", mode="before")
    @classmethod
    def parse_leave_days(cls, value):
        """
        Convert leave-day values returned as strings into float.
        """

        if value is None:
            return None

        if isinstance(value, (int, float)):
            return float(value)

        if isinstance(value, str):
            cleaned = value.strip()

            try:
                return float(cleaned)
            except ValueError:
                raise ValueError(
                    f"Invalid leave_days value: {value}"
                )

        return value


class RequestAnalysis(BaseModel):
    intent: str

    department: str

    priority: str

    action_required: bool

    entities: RequestEntities

    confidence: float = Field(
        ge=0.0,
        le=1.0
    )

    explanation: Optional[str] = None


class RequestAnalysisResponse(BaseModel):
    analysis: RequestAnalysis

    sources: list = Field(
        default_factory=list
    )

    retrieval_available: bool = True

    analysis_provider: Optional[str] = None
