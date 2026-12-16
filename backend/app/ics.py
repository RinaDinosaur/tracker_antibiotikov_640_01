"""Экспорт оставшихся приёмов в iCalendar (RFC 5545)."""
from datetime import datetime, timedelta, timezone

from .models import Course


def _escape(text: str) -> str:
    text = text.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")
    return text.replace("\r\n", "\\n").replace("\n", "\\n").replace("\r", "\\n")


def _fold(line: str) -> str:
    """Строка не длиннее 75 байт; многобайтные символы не разрываются."""
    parts, current, size = [], "", 0
    for char in line:
        width = len(char.encode())
        if size + width > 75:
            parts.append(current)
            current, size = " ", 1
        current += char
        size += width
    return "\r\n".join([*parts, current])


def build_calendar(course: Course) -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    title = _escape(f"{course.drug}, {course.dose}")
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Antibiotic course tracker//RU",
        "CALSCALE:GREGORIAN",
    ]
    for dose in course.doses:
        if dose.status != "pending":
            continue
        start = datetime.fromisoformat(dose.scheduled_at)
        # Без TZID и Z: календарь покажет это же время по местным часам.
        lines += [
            "BEGIN:VEVENT",
            f"UID:dose-{dose.id}@antibiotic-course-tracker",
            f"DTSTAMP:{stamp}",
            f"DTSTART:{start:%Y%m%dT%H%M%S}",
            f"DTEND:{start + timedelta(minutes=10):%Y%m%dT%H%M%S}",
            f"SUMMARY:{title}",
            f"DESCRIPTION:{_escape(course.notes)}",
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            f"DESCRIPTION:{title}",
            "TRIGGER:PT0M",
            "END:VALARM",
            "END:VEVENT",
        ]
    lines.append("END:VCALENDAR")
    return "\r\n".join(_fold(line) for line in lines) + "\r\n"
