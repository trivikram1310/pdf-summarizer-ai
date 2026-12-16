
import re

CHAT = r"(?:chat|chart|conversation)"

RULES = [
    (
        "open_pdf",
        r"(?:please )?(?:open|upload|select|choose|pick)"
        r"(?: up)?(?: a| the)?(?: pdf| document)(?: file)?"
    ),
    (
        "pdfs",
        r"(list|show)( me)?( all)?( my| the)?( uploaded)? "
        r"(pdfs|pdf files|documents)"
    ),
    ("new", rf"(create |start )?(a )?new ({CHAT}|session)"),
    ("open", r"(?:open|switch to) (?:chat |conversation )?(.+)"),
    (
        "rename",
        rf"rename(?: (?:this |the )?(?:current )?{CHAT}| it| this)?"
        r"(?: name)?(?: to| as)? (.+)"
    ),
    ("delete", rf"delete (this |the )?(current )?{CHAT}"),
    ("clear", r"clear (the )?(conversation )?history"),
    ("list", rf"list (my |the )?(previous )?{CHAT}s"),
    ("repeat", r"repeat( that| the (previous|last) (answer|response))?"),
    ("stop", r"stop( speaking| talking)?"),
    ("provider", r"(check |what is )?(the )?(current )?ai provider"),
    ("exit", r"exit( the)?( application| app)?"),
]


def route(text: str) -> dict:
    """Recognize voice commands; everything else goes to the AI."""

    clean = text.strip().rstrip(".?!")

    # Remove an optional wake word if it reaches the backend.
    clean = re.sub(
        r"^(?:hey\s+)?nova[\s,]+",
        "",
        clean,
        flags=re.I
    ).strip()

    for action, pattern in RULES:
        match = re.fullmatch(pattern, clean, re.I)

        if match:
            return {
                "action": action,
                "arg": (
                    match.group(1)
                    if action in ("open", "rename")
                    else ""
                )
            }

    return {"action": "ask", "arg": clean}
