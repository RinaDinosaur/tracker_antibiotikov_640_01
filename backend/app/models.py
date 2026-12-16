from sqlalchemy import CheckConstraint, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Course(Base):
    __tablename__ = "courses"
    __table_args__ = (CheckConstraint("food IN ('any', 'before', 'with', 'after')"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    drug: Mapped[str]
    dose: Mapped[str]
    food: Mapped[str]
    notes: Mapped[str] = mapped_column(default="")
    days: Mapped[int]
    stopped: Mapped[bool] = mapped_column(default=False)

    doses: Mapped[list["Dose"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="Dose.scheduled_at",
        lazy="selectin",
    )


class Dose(Base):
    """Один приём. Время — строки «ГГГГ-ММ-ДДTчч:мм» без часового пояса."""

    __tablename__ = "doses"
    __table_args__ = (
        UniqueConstraint("course_id", "scheduled_at"),
        CheckConstraint("status IN ('pending', 'taken', 'skipped')"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"))
    scheduled_at: Mapped[str]
    status: Mapped[str] = mapped_column(default="pending")
    taken_at: Mapped[str | None]
    snoozed_until: Mapped[str | None]

    course: Mapped[Course] = relationship(back_populates="doses")
