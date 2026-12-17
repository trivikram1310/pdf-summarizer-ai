import re

RULES = [
    ("new", r"(create |start )?(a )?new (chat|conversation|session)"),
    ("open_pdf", r"(open|upload) (a |the )?(pdf|document)"),
    ("open", r"(?:open|switch to) (?:chat |conversation )?(.+)"),
    ("rename", r"rename(?: (?:this |the )?(?:current )?(?:chat|chart|conversation)| it)?(?: name)?(?: to| as)? (.+)"),
    ("logout", r"(log|sign) ?out"),
    ("pdfs", r"(list|show)( me)?( all)?( my| the)?( uploaded)? (pdfs|documents)"),
    ("delete", r"delete (this |the )?(current )?(chat|conversation)"),
    ("clear", r"clear (the )?(conversation )?history"),
    ("list", r"list (my |the )?(previous )?(chats|conversations)"),
    ("repeat", r"repeat( that| the (previous|last) (answer|response))?"),
    ("stop", r"stop( speaking| talking)?"),
    ("provider", r"(check |what is )?(the )?(current )?ai provider"),
    ("exit", r"exit( the)?( application| app)?"),
]


def route(text: str) -> dict:
    """Whole-sentence matches are commands; everything else goes to the AI."""
    clean = text.strip().rstrip(".?!")
    for action, pattern in RULES:
        m = re.fullmatch(pattern, clean, re.I)
        if m:
            return {"action": action, "arg": m.group(1) if action in ("open", "rename") else ""}
    return {"action": "ask", "arg": clean}
