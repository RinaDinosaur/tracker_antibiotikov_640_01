"""Расчёт расписания. Всё время — «настенное», без часового пояса:
приём в 08:00 остаётся приёмом в 08:00 независимо от TZ контейнера."""
from datetime import datetime, time, timedelta


def build_schedule(first_dose: datetime, times: list[time], days: int) -> list[datetime]:
    """Возвращает ровно days * len(times) приёмов, начиная с first_dose.

    Если курс начат не с первого приёма дня, недостающие приёмы переносятся
    в конец, чтобы курс не оказался короче назначенного.
    """
    slots = sorted(set(times))
    if first_dose.time() not in slots:
        raise ValueError("Первый приём должен совпадать с одним из времён приёма")
    offset = slots.index(first_dose.time())
    result = []
    for n in range(offset, offset + days * len(slots)):
        day, slot = divmod(n, len(slots))
        result.append(datetime.combine(first_dose.date() + timedelta(days=day), slots[slot]))
    return result
