import pymupdf


def chunks(data: bytes, size=1500, overlap=200) -> list[tuple[int, str]]:
    with pymupdf.open(stream=data, filetype="pdf") as doc:
        return [(n, text[i:i + size])
                for n, page in enumerate(doc, 1)
                for text in [page.get_text().strip()]
                for i in range(0, len(text), size - overlap)]
