"""Generation service layer: DeepSeek first, local template fallback otherwise."""

from . import deepseek
from .fallback import build_content
from .schema import ValidationError, normalize_content, validate_payload


def generate_content(raw_payload):
    """Return (content, provider, usage) where provider is "deepseek" or "template"."""
    payload = validate_payload(raw_payload)

    if deepseek.is_configured():
        data, usage = deepseek.generate_with_deepseek(payload)
        if data:
            try:
                return normalize_content(data, payload), "deepseek", usage
            except ValidationError:
                pass

    return build_content(payload), "template", None
