import contextlib
import io
import json
import os
import re
import shutil
import sys
import unicodedata
import pdfplumber

# Optional dependencies
with contextlib.redirect_stdout(io.StringIO()):
    try:
        import pymupdf as fitz
        HAS_FITZ = True
    except ImportError:
        HAS_FITZ = False

    try:
        import pytesseract
        from PIL import Image, ImageOps, ImageEnhance
        HAS_OCR = True
    except ImportError:
        HAS_OCR = False

if HAS_OCR:
    def _find_tesseract_cmd():
        # 1. Check system PATH first
        which_cmd = shutil.which("tesseract") or shutil.which("tesseract.exe")
        if which_cmd and os.path.exists(which_cmd):
            return which_cmd

        search_roots = []
        if getattr(sys, "frozen", False):
            search_roots.append(os.path.dirname(sys.executable))
        if "__file__" in globals():
            search_roots.append(os.path.dirname(os.path.abspath(__file__)))

        candidates = [
            os.path.join(root, sub, "tesseract.exe")
            for root in search_roots
            for sub in ("tesseract", "Tesseract-OCR", "")
        ] + [
            r"C:\Program Files\Tesseract-OCR\tesseract.exe",
            r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
            r"C:\Tesseract-OCR\tesseract.exe",
            r"C:\tesseract\tesseract.exe",
        ]

        found = next((c for c in candidates if os.path.exists(c)), None)
        print(f"[ocr-setup] Tesseract search: {'FOUND at ' + found if found else 'NOT FOUND'}",
              file=sys.stderr)
        return found

    _tess_cmd = _find_tesseract_cmd()
    if _tess_cmd:
        pytesseract.pytesseract.tesseract_cmd = _tess_cmd
        # Linux packages normally install tessdata under /usr/share, while
        # Windows bundles keep it beside tesseract.exe.  Do not disable OCR
        # merely because the executable and data live in different folders.
        _tessdata_candidates = [
            os.path.join(os.path.dirname(_tess_cmd), "tessdata"),
            "/usr/share/tesseract-ocr/5/tessdata",
            "/usr/share/tesseract-ocr/4.00/tessdata",
            "/usr/share/tessdata",
        ]
        _tessdata_dir = next((p for p in _tessdata_candidates if os.path.isdir(p)), "")
        _has_tessdata = os.path.isdir(_tessdata_dir)
        _has_ara = os.path.exists(os.path.join(_tessdata_dir, "ara.traineddata"))
        print(f"[ocr-setup] tessdata folder: {'found' if _has_tessdata else 'MISSING'} at {_tessdata_dir}; "
              f"ara.traineddata: {'found' if _has_ara else 'MISSING'}", file=sys.stderr)
        if _has_tessdata:
            os.environ["TESSDATA_PREFIX"] = _tessdata_dir
        if not _has_ara:
            print("[ocr-setup] Warning: Arabic pack ('ara') missing. OCR fallback disabled.", file=sys.stderr)
            HAS_OCR = False
    else:
        HAS_OCR = False

UNIT_WORDS = {
    "BOX", "BOTTLE", "PCS", "PC", "DOZ", "DOZEN", "TUBE", "VIAL", "VIALS",
    "AMP", "AMPS", "AMBOLS", "STRIP", "STRIPT", "TAB", "TABS", "CAP", "CAPS",
    "BOTELL", "BOTTEL", "UNIT", "PACKET", "DRIP", "DROP", "SOAP", "INHALER", "SACHET",
}

HEADER_VOCAB = {
    "item", "item name", "name", "trade name", "generic name", "description",
    "discription", "unit", "price", "qty", "quantity", "rate", "total","QUANTITY",
    "expiry", "exp", "exp date", "exp-date", "batch", "no", "no.", "#",
    "الصنف", "البيان", "الوحدة", "الكمية", "سعر الوحدة", "الجملة", "الصلاحية",
    "الباتش", "النوع", "م", "whole price", "whole p.", "retail p.", "pack",
    "display of items", "product", "product name", "amount", "value",
    "expiration", "expiration date", "date", "expir", "expiry date",
    "الاسم", "اسم الصنف", "الدواء", "الكمية", "عدد", "الوحدة", "العبوة",
    "التعبئة", "السعر", "سعر", "سعر الوحدة", "الإجمالي", "المجموع",
    "تاريخ الصلاحية", "صلاحية", "انتهاء", "انتهاء الصلاحية", "التاريخ",
}

# Supports DD/MM/YYYY, MM/DD/YYYY, YYYY/MM/DD, YYYY-MM-DD, MM/YY, and spaced separators
DATE_RE = re.compile(
    r"(?:^|\b)(?:\d{1,2}\s*[/\-.]\s*\d{1,2}\s*[/\-.]\s*(?:\d{2}|\d{4})|"
    r"\d{4}\s*[/\-.]\s*\d{1,2}(?:\s*[/\-.]\s*\d{1,2})?|"
    r"\d{1,2}\s*[/\-.]\s*(?:\d{2}|\d{4}))(?:\b|$)"
)

# Complete Arabic & Eastern numeral and separator mapping
NUM_TRANSLATE = str.maketrans(
    "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫٬",
    "01234567890123456789.,"
)

def normalize_num(s):
    if s is None:
        return None
    s = unicodedata.normalize("NFKC", str(s)).strip().replace("\n", " ").replace(" ", "")
    if not s:
        return None
    s = s.translate(NUM_TRANSLATE)

    m = re.search(r"-?[\d.,]+", s)
    if not m:
        return None
    s = m.group(0).rstrip(".,")

    has_comma = "," in s
    has_dot = "." in s

    if has_comma and has_dot:
        # Whichever separator appears LAST is the real decimal point
        if s.rfind(",") > s.rfind("."):
            s = s.replace(".", "").replace(",", ".")
        else:
            s = s.replace(",", "")
    elif has_comma and not has_dot:
        # Handle European decimal notation (e.g. 12,50)
        if re.search(r",\d{1,2}$", s) and s.count(",") == 1:
            s = s.replace(",", ".")
        else:
            s = s.replace(",", "")

    try:
        return float(s)
    except ValueError:
        return None


def is_date(s):
    if not s:
        return False
    first_part = unicodedata.normalize("NFKC", str(s)).strip().translate(NUM_TRANSLATE)
    return bool(DATE_RE.search(first_part))


def extract_date(s):
    """Return the date-like portion of a cell, accepting EXP prefixes and
    surrounding OCR/table noise without treating arbitrary numbers as dates."""
    if not s:
        return None
    text = unicodedata.normalize("NFKC", str(s)).translate(NUM_TRANSLATE)
    match = DATE_RE.search(text)
    if not match:
        return None
    value = re.sub(r"\s*([/\-.])\s*", r"\1", match.group(0)).strip(" :.-")
    return value or None


# Supports prefixes and suffixes for currencies
CURRENCY_RE = re.compile(
    r"^\s*([$€£]|S\.?D\.?G\.?|SDG|EGP|USD|SAR|AED|ج\.س|جنيه|ريال)?\s*"
    r"-?[\d.,]+\s*"
    r"([$€£]|S\.?D\.?G\.?|SDG|EGP|USD|SAR|AED|ج\.س|جنيه|ريال)?\s*$",
    re.IGNORECASE
)

def is_pure_numeric_cell(s):
    if s is None:
        return False
    # Strip ALL whitespace (not just collapse it) before testing: PDF table
    # extraction frequently splits a single number into space-separated
    # fragments (e.g. "2 0" for "20"), and normalize_num already strips
    # whitespace when producing the final value, so classification must use
    # the same whitespace-insensitive view or it will disagree with itself.
    s = str(s).strip().replace("\n", "").replace(" ", "")
    if not s:
        return False
    s = s.translate(NUM_TRANSLATE)
    return bool(CURRENCY_RE.match(s)) and normalize_num(s) is not None


# Prefixes of common unit words. Matching by prefix (rather than exact
# equality) tolerates OCR/extraction noise such as misspellings ("bottl"
# for "bottle") and cells whose characters got split by stray whitespace
# ("b o x"), both of which are collapsed away before comparison here.
UNIT_ROOTS = {
    "BOX": "box", "BOTT": "bottle", "BOTTEL": "bottle", "BOTELL": "bottle",
    "TUBE": "tube", "VIAL": "vial", "AMP": "amp", "AMBOL": "amp",
    "STRIP": "strip", "TAB": "tab", "CAP": "cap", "UNIT": "unit",
    "PACKET": "packet", "DRIP": "drip", "DROP": "drop", "SOAP": "soap",
    "INHALER": "inhaler", "SACHET": "sachet", "PC": "pc", "DOZ": "dozen",
}


def _normalize_unit_text(s):
    if not s:
        return ""
    first_line = str(s).strip().split("\n")[0]
    return re.sub(r"\s+", "", first_line).upper()


def match_unit_word(s):
    """Return the canonical unit name if s looks like a (possibly
    fragmented/misspelled) unit word, else None."""
    norm = _normalize_unit_text(s)
    if not norm or norm in UNIT_WORDS:
        return norm.lower() if norm in UNIT_WORDS else None
    for root, canonical in UNIT_ROOTS.items():
        if norm.startswith(root) or (len(norm) >= 3 and root.startswith(norm)):
            return canonical
    return None


def is_unit_word(s):
    if not s:
        return False
    norm = _normalize_unit_text(s)
    return norm in UNIT_WORDS or match_unit_word(s) is not None


def clean_text(s):
    if not s:
        return ""
    return " ".join(str(s).replace("\n", " ").split())


NOISE_PHRASES = [
    "الرصيد السابق", "اجمالي المبلغ المطلوب", "الرصيد", "المطلوب", "اجمالي",
    "المبلغ", "صافي الفاتورة", "الفاتورة", "المندوب", "العميل", "شركة",
    "قائمة الأسعار", "win2pdf", "pdffactory", "www.", "http", ".com",
    "invoice", "balance due", "total due", "previous balance",
]


def _supplier_candidates(line):
    raw = clean_text(line)
    if not raw:
        return []
    reversed_visual = clean_text(unicodedata.normalize("NFKC", raw[::-1]))
    return [raw, reversed_visual] if reversed_visual != raw else [raw]


def extract_supplier_name(page_text):
    candidates = []
    for line_no, line in enumerate((page_text or "").splitlines()[:30]):
        for candidate in _supplier_candidates(line):
            lower = candidate.lower()
            if len(candidate) < 4:
                continue
            if any(term in lower for term in (
                "phone", "mobile", "fax", "website", "email", "address",
                "price list", "prices' list", "item name", "trade name",
                "generic name", "customer", "date", "invoice", "invoice #",
            )):
                if "invoice" in lower and any(term in lower for term in (
                    "company", "co.", "pharma", "medical", "شركة", "فارما",
                )):
                    candidate = re.sub(r"\s+invoice\b.*$", "", candidate, flags=re.IGNORECASE).strip()
                    lower = candidate.lower()
                else:
                    continue

            has_company_marker = any(term in lower for term in (
                "company", "co.", "co ltd", "co. ltd", "pharma",
                "medical", "enterprises", "شركة", "فارما",
            ))
            if not has_company_marker:
                continue

            replacement_count = candidate.count("\ufffd")
            ascii_letters = sum(ch.isascii() and ch.isalpha() for ch in candidate)
            score = 0
            score += 6 if "company" in lower else 0
            score += 5 if "co." in lower or "co ltd" in lower else 0
            score += 4 if "pharma" in lower or "فارما" in lower else 0
            score += 3 if "medical" in lower or "enterprises" in lower else 0
            score += 3 if "شركة" in lower else 0
            score += min(ascii_letters, 12) / 12
            score -= replacement_count * 2
            score -= line_no * 0.01
            candidates.append((score, replacement_count, candidate))

    if not candidates:
        return None

    candidates.sort(key=lambda value: (value[0], -value[1]), reverse=True)
    best = candidates[0][2].strip(" -:|")
    if best.count("\ufffd") > max(2, len(best) // 5):
        return None
    return best


def is_header_like(text):
    t = clean_text(text).lower().strip(":.# ")
    if t in HEADER_VOCAB:
        return True
    reversed_t = t[::-1]
    if reversed_t in HEADER_VOCAB:
        return True
    for phrase in NOISE_PHRASES:
        if phrase in t or phrase in reversed_t:
            return True
    return False


def is_ascending_index(values):
    nums = [normalize_num(v) for v in values]
    present = [(i, n) for i, n in enumerate(nums) if n is not None]
    if len(present) < 3:
        return False
    increasing = sum(
        1 for k in range(1, len(present))
        if present[k][1] > present[k - 1][1] and present[k][1] - present[k - 1][1] <= 2
    )
    all_small_ints = all(n == int(n) and 0 < n <= 2000 for _, n in present)
    return all_small_ints and increasing / (len(present) - 1) > 0.85


def has_variance(values):
    nums = [normalize_num(v) for v in values if normalize_num(v) is not None]
    if len(nums) < 2:
        return False
    return len(set(nums)) > 1


def classify_column(values):
    non_empty = [v for v in values if v and str(v).strip()]
    if not non_empty:
        return "other"

    n = len(non_empty)
    if is_ascending_index(values):
        return "index"

    date_hits = sum(1 for v in non_empty if is_date(v))
    if date_hits / n > 0.5:
        return "date"

    unit_hits = sum(1 for v in non_empty if is_unit_word(v))
    if unit_hits / n > 0.5:
        return "unit"

    strict_num_hits = sum(1 for v in non_empty if is_pure_numeric_cell(v))
    if strict_num_hits / n > 0.6:
        nums = [normalize_num(v) for v in non_empty]
        numeric_vals = [x for x in nums if x is not None]
        if not numeric_vals:
            return "other"

        small_int_ratio = sum(
            1 for x in numeric_vals if 0 <= x <= 1000 and x == int(x)
        ) / len(numeric_vals)
        avg = sum(numeric_vals) / len(numeric_vals)

        # Quantity columns are often uniform (e.g., all 1s); preserve them despite 0 variance
        if small_int_ratio > 0.7 and avg < 500:
            return "qty"

        if not has_variance(non_empty):
            return "other"

        return "price_or_total"

    return "name"


def dedupe_qty(col_roles, columns):
    """When more than one column classifies as quantity (e.g. a real,
    varying quantity column plus a flat all-zero "bonus" column), keep the
    one that actually varies -- a constant column carries no quantity
    information and is almost always a decoy (bonus/discount/serial)."""
    qty_cols = [i for i, r in enumerate(col_roles) if r == "qty"]
    if len(qty_cols) <= 1:
        return col_roles

    scored = []
    for i in qty_cols:
        nums = [normalize_num(v) for v in columns[i] if normalize_num(v) is not None]
        variance = len(set(nums)) > 1 if nums else False
        scored.append((i, variance, len(nums)))

    with_variance = [s for s in scored if s[1]]
    pool = with_variance if with_variance else scored
    keep = max(pool, key=lambda s: s[2])[0]

    for i in qty_cols:
        if i != keep:
            col_roles[i] = "other"
    return col_roles


def dedupe_price_total(col_roles, columns):
    price_cols = [i for i, r in enumerate(col_roles) if r == "price_or_total"]
    if len(price_cols) <= 1:
        for i in price_cols:
            col_roles[i] = "price"
        return col_roles

    qty_idx = next((i for i, r in enumerate(col_roles) if r == "qty"), None)

    if qty_idx is not None and len(price_cols) >= 2:
        best = None
        rows = len(columns[price_cols[0]])
        for a_i in range(len(price_cols)):
            for b_i in range(len(price_cols)):
                if a_i == b_i:
                    continue
                a, b = price_cols[a_i], price_cols[b_i]
                matches = 0
                checked = 0
                for r in range(rows):
                    q = normalize_num(columns[qty_idx][r]) if r < len(columns[qty_idx]) else None
                    va = normalize_num(columns[a][r]) if r < len(columns[a]) else None
                    vb = normalize_num(columns[b][r]) if r < len(columns[b]) else None
                    if q and va and vb:
                        checked += 1
                        if abs(q * va - vb) < max(1.0, vb * 0.02):
                            matches += 1
                if checked >= 2 and (best is None or matches / checked > best[2]):
                    best = (a, b, matches / checked)
        if best and best[2] > 0.5:
            price_idx, total_idx = best[0], best[1]
            for i in price_cols:
                if i == price_idx:
                    col_roles[i] = "price"
                elif i == total_idx:
                    col_roles[i] = "total"
                else:
                    col_roles[i] = "other"
            return col_roles

    avgs = []
    for i in price_cols:
        nums = [normalize_num(v) for v in columns[i] if normalize_num(v) is not None]
        avgs.append((i, sum(nums) / len(nums) if nums else 0))
    avgs.sort(key=lambda x: x[1])
    for rank, (i, _) in enumerate(avgs):
        col_roles[i] = "price" if rank == 0 else ("total" if rank == 1 else "other")
    return col_roles


NAME_HEADER_TERMS = {
    "item", "item name", "trade name", "name", "الصنف", "البيان", "الاسم",
}
DESCRIPTION_HEADER_TERMS = {
    "generic name", "description", "discription", "generic",
}


def pick_name_column(col_roles, columns, header_row=None):
    candidates = [i for i, r in enumerate(col_roles) if r == "name"]

    if header_row is not None and candidates:
        header_name_hits = [
            c for c in candidates
            if clean_text(header_row[c]).lower().strip(":.# ") in NAME_HEADER_TERMS
        ]
        if len(header_name_hits) == 1:
            return header_name_hits[0]

    if not candidates:
        best_i, best_score = None, -1
        for c in range(len(columns)):
            vals = [v for v in columns[c] if v and str(v).strip()]
            score = sum(1 for v in vals if normalize_num(v) is None and not is_date(v) and not is_unit_word(v))
            if score > best_score:
                best_i, best_score = c, score
        return best_i

    if len(candidates) == 1:
        return candidates[0]

    non_desc = [
        c for c in candidates
        if header_row is None or clean_text(header_row[c]).lower().strip(":.# ") not in DESCRIPTION_HEADER_TERMS
    ]
    pool = non_desc if non_desc else candidates

    best_i, best_score = pool[0], -1
    for c in pool:
        vals = [clean_text(v) for v in columns[c] if v and str(v).strip()]
        score = len(set(vals))
        if score > best_score:
            best_i, best_score = c, score
    return best_i


def merge_fragment_columns(header_row, columns):
    ncols = len(columns)
    nrows = len(columns[0]) if columns else 0
    if nrows == 0:
        return header_row, columns

    merged_header = []
    merged_columns = []
    i = 0
    while i < ncols:
        group_end = i
        while group_end + 1 < ncols:
            candidate = group_end + 1
            both_filled = 0
            checked = 0
            for r in range(nrows):
                a_filled = any(
                    columns[c][r] and str(columns[c][r]).strip()
                    for c in range(i, group_end + 1)
                )
                b_filled = bool(columns[candidate][r] and str(columns[candidate][r]).strip())
                if a_filled or b_filled:
                    checked += 1
                    if a_filled and b_filled:
                        both_filled += 1

            group_fill = sum(
                1 for r in range(nrows)
                if any(columns[c][r] and str(columns[c][r]).strip() for c in range(i, group_end + 1))
            ) / nrows
            candidate_fill = sum(
                1 for r in range(nrows) if columns[candidate][r] and str(columns[candidate][r]).strip()
            ) / nrows
            if checked > 0 and both_filled / checked < 0.05 and group_fill < 0.9 and candidate_fill < 0.9:
                group_end += 1
            else:
                break

        if group_end > i:
            merged_col = []
            for r in range(nrows):
                val = None
                for c in range(i, group_end + 1):
                    if columns[c][r] and str(columns[c][r]).strip():
                        val = columns[c][r]
                        break
                merged_col.append(val)
            merged_columns.append(merged_col)

            # Preserve all non-empty header parts by concatenating them
            h_parts = [
                str(header_row[c]).strip()
                for c in range(i, group_end + 1)
                if header_row[c] and str(header_row[c]).strip()
            ]
            merged_header.append(" ".join(h_parts) if h_parts else None)
        else:
            merged_columns.append(columns[i])
            merged_header.append(header_row[i])

        i = group_end + 1

    return merged_header, merged_columns


def normalize_header(s):
    if not s:
        return ""
    text = unicodedata.normalize("NFKC", clean_text(s)).lower()
    text = text.replace("ـ", "")
    text = "".join(ch for ch in text if unicodedata.category(ch) not in {"Mn", "Cf"})
    return re.sub(r"[^\w\u0600-\u06ff]+", " ", text).strip()


HEADER_ROLE_TERMS = {
    "name": {"name", "item", "item name", "product", "product name", "trade name",
              "description", "generic name", "الصنف", "اسم الصنف", "الاسم", "الدواء", "البيان"},
    "qty": {"qty", "quantity", "quant", "amount", "عدد", "الكمية"},
    "unit": {"unit", "pack", "packing", "package", "form", "الوحدة", "العبوة", "التعبئة"},
    "price": {"price", "unit price", "cost", "rate", "السعر", "سعر", "سعر الوحدة"},
    "total": {"total", "value", "الإجمالي", "المجموع", "amount"},
    "date": {"expiry", "expire", "expiration", "exp", "exp date", "expiry date", "date",
             "الصلاحية", "تاريخ الصلاحية", "صلاحية", "انتهاء", "التاريخ"},
}


def header_role(value):
    label = normalize_header(value)
    if not label:
        return None
    for role, terms in HEADER_ROLE_TERMS.items():
        if label in terms or any(label.startswith(term + " ") for term in terms):
            return role
    return None


def find_header_row(rows):
    """Find the most semantic row near the top; supplier/title rows are not
    assumed to be the first row of a table."""
    best = (None, -1)
    for idx, row in enumerate(rows[:12]):
        score = sum(2 if header_role(cell) else (1 if is_header_like(cell) else 0) for cell in row)
        roles = {header_role(cell) for cell in row if header_role(cell)}
        score += len(roles)
        if score > best[1] and len(roles) >= 2:
            best = (idx, score)
    return best[0] if best[0] is not None else 0


def parse_ruled_table(table):
    if not table or len(table) < 2:
        return []

    ncols = max(len(r) for r in table)
    padded = [list(r) + [None] * (ncols - len(r)) for r in table]

    header_idx = find_header_row(padded)
    header_row = padded[header_idx]
    data_rows = padded[header_idx + 1:]

    columns = [[row[c] for row in data_rows] for c in range(ncols)]
    header_row, columns = merge_fragment_columns(header_row, columns)
    nrows = len(columns[0]) if columns else 0

    col_roles = [header_role(header_row[c]) or classify_column(columns[c]) for c in range(len(columns))]
    col_roles = dedupe_qty(col_roles, columns)
    col_roles = dedupe_price_total(col_roles, columns)

    name_idx = pick_name_column(col_roles, columns, header_row)
    if name_idx is None:
        return []
    col_roles[name_idx] = "name"

    qty_idx = col_roles.index("qty") if "qty" in col_roles else None
    price_idx = col_roles.index("price") if "price" in col_roles else None
    total_idx = col_roles.index("total") if "total" in col_roles else None
    unit_idx = col_roles.index("unit") if "unit" in col_roles else None
    date_idx = col_roles.index("date") if "date" in col_roles else None

    # Columns nobody claimed. When a unit word gets visually split across
    # two adjacent table cells (e.g. "b" / "ox" for "box"), neither cell
    # alone matches a known unit and both fall through to "name"/"other".
    # Keep them around so a per-row unit can be reassembled below.
    claimed = {name_idx, qty_idx, price_idx, total_idx, unit_idx, date_idx}

    def _is_alpha_fragment_column(col):
        vals = [str(v).strip() for v in col if v and str(v).strip()]
        if not vals:
            return False
        return all(re.fullmatch(r"[A-Za-z\s]{1,10}", v) for v in vals)

    leftover_idx = [
        i for i in range(len(columns))
        if i not in claimed and _is_alpha_fragment_column(columns[i])
    ]

    header_name_text = clean_text(header_row[name_idx]) if name_idx is not None else ""

    results = []
    for r in range(nrows):
        name = clean_text(columns[name_idx][r]) if name_idx is not None else ""
        if not name or len(name) < 2:
            continue
        if is_header_like(name) or name.lower() == header_name_text.lower():
            continue

        qty = normalize_num(columns[qty_idx][r]) if qty_idx is not None else None
        price = normalize_num(columns[price_idx][r]) if price_idx is not None else None
        total = normalize_num(columns[total_idx][r]) if total_idx is not None else None
        raw_unit = clean_text(columns[unit_idx][r]) if unit_idx is not None else None
        expiry = extract_date(columns[date_idx][r]) if date_idx is not None else None
        if expiry is None and date_idx is None:
            # Headerless tables can still identify expiry from a date-dense
            # column; classify_column calls this role "date" below.
            for candidate, role in enumerate(col_roles):
                if role == "date":
                    expiry = extract_date(columns[candidate][r])
                    break

        unit = match_unit_word(raw_unit) if raw_unit else None
        if unit is None and raw_unit:
            # Unit cell didn't match on its own; try gluing it to whatever
            # leftover fragment columns hold in this same row.
            extra = "".join(
                clean_text(columns[li][r]) for li in leftover_idx if columns[li][r]
            )
            if extra:
                unit = match_unit_word(raw_unit + extra) or raw_unit
        if unit is None:
            unit = raw_unit

        if price is None and total is not None and qty:
            price = round(total / qty, 2)
        if qty is None:
            qty = 1

        results.append({
            "name": name,
            "quantity": qty,
            "unit_price": price,
            "total": total,
            "unit": unit or None,
            "expiry_date": expiry or None,
        })

    return results


def is_plausible_table(table):
    if not table or len(table) < 3:
        return False
    ncols = max(len(r) for r in table)
    if ncols < 3:
        return False
    data_rows = table[1:]
    numeric_rows = sum(
        1 for row in data_rows if any(normalize_num(c) is not None for c in row)
    )
    return numeric_rows >= max(2, len(data_rows) * 0.4)


def parse_borderless_page(page):
    words = page.extract_words()
    if not words:
        return []

    header_terms = {
        "quantity": "qty", "qty": "qty", "quant": "qty", "amount": "qty", "الكمية": "qty", "عدد": "qty",
        "item": "name_hint", "name": "name_hint", "product": "name_hint", "description": "name_hint",
        "الصنف": "name_hint", "اسم": "name_hint", "الاسم": "name_hint", "الدواء": "name_hint",
        "generic": "generic_hint", "generic name": "generic_hint",
        "whole": "price_hint", "price": "price_hint", "rate": "price_hint", "cost": "price_hint", "السعر": "price_hint", "سعر": "price_hint",
        "total": "total_hint", "value": "total_hint", "الإجمالي": "total_hint", "المجموع": "total_hint",
        "unit": "unit_hint", "pack": "unit_hint", "package": "unit_hint", "الوحدة": "unit_hint", "العبوة": "unit_hint",
        "expiry": "date_hint", "expiration": "date_hint", "exp": "date_hint", "date": "date_hint", "الصلاحية": "date_hint", "تاريخ": "date_hint",
    }

    rows = {}
    for w in words:
        key = round(w["top"] / 3) * 3
        rows.setdefault(key, []).append(w)

    best_row_key, best_hits = None, 0
    for key, ws in rows.items():
        hits = sum(1 for w in ws if w["text"].strip(":").lower() in header_terms)
        if hits > best_hits:
            best_row_key, best_hits = key, hits

    if best_row_key is None or best_hits < 2:
        return []

    header_words = sorted(rows[best_row_key], key=lambda w: w["x0"])

    col_defs = []
    i = 0
    while i < len(header_words):
        w = header_words[i]
        label = header_terms.get(w["text"].strip(":").lower())
        if label:
            if i + 1 < len(header_words):
                w2 = header_words[i + 1]
                combo = (w["text"] + " " + w2["text"]).strip(":").lower()
                if combo in header_terms:
                    label = header_terms[combo]
                    col_defs.append((label, (w["x0"] + w2["x1"]) / 2))
                    i += 2
                    continue
            col_defs.append((label, (w["x0"] + w["x1"]) / 2))
        i += 1

    if not any(l == "name_hint" for l, _ in col_defs):
        return []

    header_bottom = max(w["bottom"] for w in header_words)
    data_words = [w for w in words if w["top"] > header_bottom + 2]
    data_rows = {}
    for w in data_words:
        key = round(w["top"] / 5) * 5
        data_rows.setdefault(key, []).append(w)

    def nearest_col(x):
        return min(col_defs, key=lambda cd: abs(cd[1] - x))[0]

    results = []
    for key in sorted(data_rows.keys()):
        ws = sorted(data_rows[key], key=lambda w: w["x0"])
        buckets = {}
        for w in ws:
            label = nearest_col((w["x0"] + w["x1"]) / 2)
            buckets.setdefault(label, []).append(w["text"])

        name = " ".join(buckets.get("name_hint", [])).strip()
        generic = " ".join(buckets.get("generic_hint", [])).strip()
        if not name and generic:
            name = generic
        if not name or len(name) < 2 or is_header_like(name):
            continue

        qty = normalize_num(" ".join(buckets.get("qty", [])))
        price = normalize_num(" ".join(buckets.get("price_hint", [])))
        total = normalize_num(" ".join(buckets.get("total_hint", [])))
        unit = " ".join(buckets.get("unit_hint", [])).strip() or None
        expiry = extract_date(" ".join(buckets.get("date_hint", [])))

        if price is None and total is not None and qty:
            price = round(total / qty, 2)
        if qty is None:
            qty = 1

        results.append({
            "name": name,
            "quantity": qty,
            "unit_price": price,
            "total": total,
            "unit": unit,
            "expiry_date": expiry,
        })

    return results


def _page_needs_fallback(items):
    """Trigger fallback when extraction is empty or a field contains clear
    encoding damage.  Presentation-form Arabic alone is not damage because
    it can be normalized; control/replacement/private-use characters are."""
    if not items:
        return True
    for it in items:
        for key in ("name", "unit"):
            text = it.get(key) or ""
            if "\ufffd" in text or any(unicodedata.category(ch) in {"Cc", "Co"} for ch in text):
                return True
    return False


def _fitz_tables_for_page(fitz_doc, page_num):
    if not fitz_doc:
        return []
    try:
        if page_num - 1 >= len(fitz_doc):
            return []
        page = fitz_doc[page_num - 1]
        with contextlib.redirect_stdout(io.StringIO()):
            found = page.find_tables()
        return [t.extract() for t in found.tables]
    except Exception:
        return []


def _reextract_page_with_fitz(fitz_doc, page_num, page_items):
    if not _page_needs_fallback(page_items):
        return page_items

    fitz_tables = _fitz_tables_for_page(fitz_doc, page_num)
    fitz_items = []
    for table in fitz_tables:
        if is_plausible_table(table):
            items = parse_ruled_table(table)
            if items:
                fitz_items.extend(items)

    if fitz_items and not _page_needs_fallback(fitz_items):
        print(f"[fitz-fallback] page {page_num}: fitz table extraction recovered {len(fitz_items)} item(s)",
              file=sys.stderr)
        return fitz_items

    return page_items if page_items else fitz_items


OCR_HEADER_TERMS = {
    "اسم": "name_hint", "الدواء": "name_hint", "الدواء اسم": "name_hint",
    "المورد": "supplier_hint",
    "الكمية": "qty", "كمية": "qty", "مية": "qty", "quantity": "qty",
    "السعر": "price_hint", "سعر": "price_hint",
    "الوحدة": "unit_hint", "وحدة": "unit_hint",
    "صلاحية": "date_hint", "الصلاحية": "date_hint", "تاريخ": "date_hint", "expiry": "date_hint", "exp": "date_hint",
}


def _ocr_words_for_page(fitz_doc, page_num, dpi=300):
    if not HAS_OCR or not fitz_doc:
        return []
    try:
        if page_num - 1 >= len(fitz_doc):
            return []
        page = fitz_doc[page_num - 1]
        zoom = dpi / 72
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        pix = None  # Free pixmap buffer immediately
    except Exception as ex:
        print(f"[ocr] page {page_num}: render failed: {ex}", file=sys.stderr)
        return []

    try:
        gray = ImageOps.grayscale(img)
        img = ImageEnhance.Contrast(gray).enhance(1.8)
    except Exception:
        pass

    try:
        data = pytesseract.image_to_data(
            img, lang="ara+eng", config="--psm 6",
            output_type=pytesseract.Output.DICT
        )
    except Exception as ex:
        print(f"[ocr] page {page_num}: tesseract failed: {ex}", file=sys.stderr)
        return []

    scale = 72 / dpi
    words = []
    for i in range(len(data["text"])):
        text = data["text"][i].strip()
        if not text:
            continue
        try:
            conf = float(data["conf"][i])
        except (ValueError, TypeError):
            conf = -1
        if conf < 25:
            continue
        words.append({
            "text": text,
            "x0": data["left"][i] * scale,
            "x1": (data["left"][i] + data["width"][i]) * scale,
            "top": data["top"][i] * scale,
            "bottom": (data["top"][i] + data["height"][i]) * scale,
        })
    return words


def parse_borderless_words(words, header_terms):
    if not words:
        return []

    rows = {}
    for w in words:
        key = round(w["top"] / 4) * 4
        rows.setdefault(key, []).append(w)

    best_row_key, best_hits = None, 0
    for key, ws in rows.items():
        hits = sum(1 for w in ws if header_terms.get(w["text"].strip(":").lower())
                   or header_terms.get(w["text"].strip(":")))
        if hits > best_hits:
            best_row_key, best_hits = key, hits

    if best_row_key is None or best_hits < 2:
        return []

    header_words = sorted(rows[best_row_key], key=lambda w: w["x0"])
    col_defs = []
    for w in header_words:
        raw = w["text"].strip(":")
        label = header_terms.get(raw.lower()) or header_terms.get(raw)
        if label:
            col_defs.append((label, (w["x0"] + w["x1"]) / 2))

    if not any(l == "name_hint" for l, _ in col_defs):
        return []

    header_bottom = max(w["bottom"] for w in header_words)
    data_words = [w for w in words if w["top"] > header_bottom + 2]
    data_rows = {}
    for w in data_words:
        key = round(w["top"] / 5) * 5
        data_rows.setdefault(key, []).append(w)

    def nearest_col(x):
        return min(col_defs, key=lambda cd: abs(cd[1] - x))[0]

    results = []
    for key in sorted(data_rows.keys()):
        ws = sorted(data_rows[key], key=lambda w: w["x0"])
        buckets = {}
        for w in ws:
            label = nearest_col((w["x0"] + w["x1"]) / 2)
            buckets.setdefault(label, []).append(w["text"])

        name_tokens = buckets.get("name_hint", [])
        # Only reverse word order if Arabic is detected (Arabic reads RTL, left-to-right bucketed)
        if any(_is_arabic_token(t) for t in name_tokens):
            name_tokens = list(reversed(name_tokens))
        name = " ".join(name_tokens).strip()

        if not name or len(name) < 2 or is_header_like(name):
            continue

        qty = normalize_num(" ".join(buckets.get("qty", [])))
        price = normalize_num(" ".join(buckets.get("price_hint", [])))
        unit = " ".join(buckets.get("unit_hint", [])).strip() or None
        expiry = extract_date(" ".join(buckets.get("date_hint", [])))

        results.append({
            "name": name,
            "quantity": qty if qty is not None else 1,
            "unit_price": price,
            "total": None,
            "unit": unit,
            "expiry_date": expiry,
        })

    return results


def _ocr_name_rows(words):
    """Recover row text when OCR sees the table body but misses the name
    header.  Anchors (date/unit/price) define the right edge of the name
    region; no supplier coordinates or filenames are involved."""
    rows = {}
    for word in words or []:
        rows.setdefault(round(word["top"] / 6) * 6, []).append(word)
    recovered = []
    for key in sorted(rows):
        ws = sorted(rows[key], key=lambda w: w["x0"])
        if not ws:
            continue
        anchor = None
        for i, word in enumerate(ws):
            text = word["text"].strip()
            if extract_date(text) or is_unit_word(text) or is_pure_numeric_cell(text):
                anchor = i if anchor is None else anchor
        if anchor is None or anchor < 1:
            continue
        tokens = [w["text"] for w in ws[:anchor]]
        while tokens and (normalize_num(tokens[0]) is not None or tokens[0] in {"|", "-", "No."}):
            tokens.pop(0)
        name = clean_text(" ".join(tokens))
        if len(name) >= 2 and not is_header_like(name):
            recovered.append({"name": name, "quantity": None, "unit_price": None,
                              "total": None, "unit": None, "expiry_date": None,
                              "_ocr_sourced": True})
    return recovered


def _ocr_fallback_for_page(fitz_doc, page_num, page_items):
    if not _page_needs_fallback(page_items):
        return page_items

    if not HAS_OCR:
        print(f"[ocr] page {page_num}: OCR fallback needed but pytesseract not available.", file=sys.stderr)
        return page_items

    words = _ocr_words_for_page(fitz_doc, page_num)
    if not words:
        return page_items

    ocr_items = parse_borderless_words(words, OCR_HEADER_TERMS)
    if not ocr_items:
        ocr_items = _ocr_name_rows(words)
    # Tesseract already returns Arabic in correct logical reading order, so
    # (unlike pdfplumber/fitz positional extraction) OCR-derived names must
    # NOT go through the visual-order reversal fix.
    for it in ocr_items:
        it["_ocr_sourced"] = True

    if ocr_items and not _page_needs_fallback(ocr_items):
        print(f"[ocr] page {page_num}: OCR recovered {len(ocr_items)} item(s)", file=sys.stderr)
        # OCR is a field-level fallback.  Keep PDF-extracted structured data
        # (quantity, prices, totals, and dates) whenever it is present, and
        # borrow the OCR name/unit only when the PDF text is damaged.
        if page_items:
            merged = []
            for idx, pdf_item in enumerate(page_items):
                item = dict(pdf_item)
                used_ocr_name = (
                    not item.get("name")
                    or "\ufffd" in item.get("name", "")
                    or any(unicodedata.category(ch) in {"Cc", "Co"} for ch in (item.get("name") or ""))
                )
                if idx < len(ocr_items):
                    ocr_item = ocr_items[idx]
                    if used_ocr_name:
                        item["name"] = ocr_item.get("name")
                    if not item.get("unit") and ocr_item.get("unit"):
                        item["unit"] = ocr_item["unit"]
                item["_ocr_sourced"] = used_ocr_name
                merged.append(item)
            return merged
        return ocr_items

    return page_items if page_items else ocr_items


def _reconcile_price_scale(items):
    for it in items:
        qty = it.get("quantity")
        price = it.get("unit_price")
        total = it.get("total")
        if not qty or not price or not total:
            continue
        computed = price * qty
        if computed <= 0:
            continue
        ratio = total / computed
        if 900 <= ratio <= 1100:
            it["unit_price"] = round(price * 1000, 2)
        elif 0.0009 <= ratio <= 0.0011:
            it["unit_price"] = round(price / 1000, 4)
    return items


_ARABIC_RANGES = (
    (0x0600, 0x06FF),   # Arabic
    (0x0750, 0x077F),   # Arabic Supplement
    (0xFB50, 0xFDFF),   # Arabic Presentation Forms-A
    (0xFE70, 0xFEFF),   # Arabic Presentation Forms-B
)

def _is_arabic_char(ch):
    cp = ord(ch)
    return any(lo <= cp <= hi for lo, hi in _ARABIC_RANGES)

def _is_arabic_token(token):
    return any(_is_arabic_char(ch) for ch in token)

_ARABIC_PRESENTATION_RE = re.compile(r"[\uFB50-\uFDFF\uFE70-\uFEFF]")
_ARABIC_RUN_RE = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\uFFFD]+")

# Whole common Arabic function words that only "make sense" when read in
# correct logical order -- their mirror images are not real words, so
# finding one intact is strong evidence the text is already correctly
# ordered and should be left alone.
_COMMON_CORRECT_ARABIC_WORDS = {
    "في", "من", "على", "الى", "إلى", "او", "أو", "مع", "عدد", "نسبة", "هذا",
}
_TAA_MARBUTA = "ة"
_ALEF_LAM = "ال"


def _looks_already_correct_arabic(tokens):
    """Best-effort check for whether Arabic tokens are already in correct
    logical reading order, using signals that are directional by
    construction (e.g. taa marbuta 'ة' is a word-FINAL letter in real
    Arabic orthography and never word-initial)."""
    arabic_tokens = [t.strip("().,:؛،") for t in tokens if _is_arabic_token(t)]
    arabic_tokens = [t for t in arabic_tokens if t]
    if not arabic_tokens:
        return False

    correct_signals = sum(
        1 for t in arabic_tokens
        if t in _COMMON_CORRECT_ARABIC_WORDS
        or t.startswith(_ALEF_LAM)
        or t.endswith(_TAA_MARBUTA)
    )
    reversed_signals = sum(
        1 for t in arabic_tokens
        if t.endswith(_ALEF_LAM[::-1]) or t.startswith(_TAA_MARBUTA)
    )
    return correct_signals > reversed_signals

def _fix_arabic_chars_in_token(token):
    return _ARABIC_RUN_RE.sub(
        lambda m: unicodedata.normalize("NFKC", m.group(0)[::-1]), token
    )

_LATIN_RE = re.compile(r"[A-Za-z]")

def _is_latin_token(token):
    return bool(_LATIN_RE.search(token))


def _fix_arabic_order(text):
    if not text:
        return text

    tokens_all = text.split(" ")
    if not any(_is_arabic_token(t) for t in tokens_all):
        return unicodedata.normalize("NFKC", text)

    # Presentation-form glyphs are a hard signal of broken/visual-order
    # extraction regardless of the word-shape heuristic below.
    if not _ARABIC_PRESENTATION_RE.search(text) and _looks_already_correct_arabic(tokens_all):
        return unicodedata.normalize("NFKC", text)

    # A run to reverse is a maximal span of tokens that contains at least
    # one Arabic token and no Latin-alphabetic token; "neutral" tokens
    # (pure punctuation/digits, e.g. "+") don't break a run -- they were
    # written inside the same RTL span and must travel with it -- only an
    # actual Latin word (which is never RTL) is a hard boundary.
    tokens = text.split(" ")
    result = []
    i = 0
    while i < len(tokens):
        if _is_latin_token(tokens[i]):
            result.append(tokens[i])
            i += 1
            continue

        j = i
        has_arabic = False
        while j < len(tokens) and not _is_latin_token(tokens[j]):
            if _is_arabic_token(tokens[j]):
                has_arabic = True
            j += 1

        if not has_arabic:
            result.extend(tokens[i:j])
        else:
            run = [_fix_arabic_chars_in_token(t) for t in tokens[i:j]]
            result.extend(reversed(run))
        i = j
    return " ".join(result)


def parse_pdf(path):
    all_items = []
    fitz_doc = None
    if HAS_FITZ:
        try:
            fitz_doc = fitz.open(path)
        except Exception as e:
            print(f"[fitz] Warning: Could not open {path}: {e}", file=sys.stderr)

    try:
        with pdfplumber.open(path) as pdf:
            first_page_text = pdf.pages[0].extract_text() if pdf.pages else ""
            supplier = extract_supplier_name(first_page_text)

            for page_num, page in enumerate(pdf.pages, start=1):
                tables = page.extract_tables()
                page_items = []
                used_ruled = False
                for table in tables:
                    if is_plausible_table(table):
                        items = parse_ruled_table(table)
                        if items:
                            page_items.extend(items)
                            used_ruled = True

                if not used_ruled:
                    items = parse_borderless_page(page)
                    page_items.extend(items)

                # 1. Fallback to Fitz tables if empty or corrupted
                page_items = _reextract_page_with_fitz(fitz_doc, page_num, page_items)

                # 2. Fallback to OCR if still empty or corrupted
                page_items = _ocr_fallback_for_page(fitz_doc, page_num, page_items)

                # 3. Post-process all rows uniformly (including OCR results)
                for it in page_items:
                    if not it.pop("_ocr_sourced", False):
                        it["name"] = _fix_arabic_order(it.get("name"))
                    it["page"] = page_num
                    it["supplier"] = supplier

                all_items.extend(page_items)
    finally:
        if fitz_doc:
            fitz_doc.close()

    return _reconcile_price_scale(all_items)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(f"Usage: python {os.path.basename(sys.argv[0])} <path_to_pdf>", file=sys.stderr)
        sys.exit(1)

    path = sys.argv[1]
    if not os.path.exists(path):
        print(f"Error: File not found: {path}", file=sys.stderr)
        sys.exit(1)

    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

    with contextlib.redirect_stdout(io.StringIO()):
        try:
            items = parse_pdf(path)
        except Exception as e:
            print(f"Error: Failed to parse '{path}': {e}", file=sys.stderr)
            sys.exit(1)

    sys.stdout.write(json.dumps(items, indent=2, ensure_ascii=False))
    sys.stdout.write("\n")
    sys.stdout.flush()
