from datetime import time
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, NaiveDatetime, StringConstraints, model_validator

Food = Literal["any", "before", "with", "after"]
DoseStatus = Literal["pending", "taken", "skipped"]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Notes = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]


class CourseCreate(BaseModel):
    drug: Name
    dose: Name
    food: Food = "any"
    notes: Notes = ""
    days: int = Field(ge=1, le=60)
    times: list[time] = Field(min_length=1, max_length=6)
    first_dose: NaiveDatetime
    # Приёмы раньше этого момента сразу считаются принятыми (курс уже идёт).
    taken_before: NaiveDatetime | None = None

    @model_validator(mode="after")
    def check_times(self):
        if any(t.tzinfo or t.second or t.microsecond for t in self.times):
            raise ValueError("Время приёма указывается в формате ЧЧ:ММ")
        if len(set(self.times)) != len(self.times):
            raise ValueError("Времена приёма не должны повторяться")
        if self.first_dose.time() not in self.times:
            raise ValueError("Первый приём должен совпадать с одним из времён приёма")
        if not 2000 <= self.first_dose.year <= 2100:
            raise ValueError("Проверьте дату начала курса")
        return self


class CourseUpdate(BaseModel):
    drug: Name | None = None
    dose: Name | None = None
    food: Food | None = None
    notes: Notes | None = None
    stopped: bool | None = None


class DoseUpdate(BaseModel):
    """Полностью задаёт состояние приёма."""

    status: DoseStatus
    taken_at: NaiveDatetime | None = None
    snoozed_until: NaiveDatetime | None = None

    @model_validator(mode="after")
    def check_state(self):
        if (self.status == "taken") != (self.taken_at is not None):
            raise ValueError("Время приёма указывается только для принятой дозы")
        if self.snoozed_until and self.status != "pending":
            raise ValueError("Отложить можно только неотмеченный приём")
        return self


class DoseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    scheduled_at: str
    status: DoseStatus
    taken_at: str | None
    snoozed_until: str | None


class CourseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    drug: str
    dose: str
    food: Food
    notes: str
    days: int
    stopped: bool
    doses: list[DoseOut]
