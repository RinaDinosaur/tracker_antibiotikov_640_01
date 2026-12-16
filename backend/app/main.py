from contextlib import asynccontextmanager
from datetime import datetime
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .ics import build_calendar
from .models import Course, Dose
from .schedule import build_schedule
from .schemas import CourseCreate, CourseOut, CourseUpdate, DoseOut, DoseUpdate

Db = Annotated[Session, Depends(get_db)]


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Трекер курса антибиотиков", lifespan=lifespan)


def to_minute(value: datetime | None) -> str | None:
    return value and value.isoformat(timespec="minutes")


def find_course(db: Session, course_id: int) -> Course:
    course = db.get(Course, course_id)
    if course is None:
        raise HTTPException(404, "Курс не найден")
    return course


@app.get("/api/health")
def health(db: Db):
    db.execute(select(Course.id).limit(1))
    return {"status": "ok"}


@app.get("/api/courses", response_model=list[CourseOut])
def list_courses(db: Db):
    return db.scalars(select(Course).order_by(Course.id.desc())).all()


@app.post("/api/courses", response_model=CourseOut, status_code=201)
def create_course(data: CourseCreate, db: Db):
    course = Course(**data.model_dump(include={"drug", "dose", "food", "notes", "days"}))
    for moment in build_schedule(data.first_dose, data.times, data.days):
        at = to_minute(moment)
        taken = data.taken_before is not None and moment < data.taken_before
        course.doses.append(
            Dose(scheduled_at=at, status="taken" if taken else "pending", taken_at=at if taken else None)
        )
    db.add(course)
    db.commit()
    return course


@app.patch("/api/courses/{course_id}", response_model=CourseOut)
def update_course(course_id: int, data: CourseUpdate, db: Db):
    course = find_course(db, course_id)
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(course, field, value)
    db.commit()
    return course


@app.delete("/api/courses/{course_id}", status_code=204)
def delete_course(course_id: int, db: Db):
    db.delete(find_course(db, course_id))
    db.commit()


@app.get("/api/courses/{course_id}/calendar.ics")
def export_calendar(course_id: int, db: Db):
    return Response(
        build_calendar(find_course(db, course_id)),
        media_type="text/calendar; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="course-{course_id}.ics"'},
    )


@app.put("/api/doses/{dose_id}", response_model=DoseOut)
def update_dose(dose_id: int, data: DoseUpdate, db: Db):
    dose = db.get(Dose, dose_id)
    if dose is None:
        raise HTTPException(404, "Приём не найден")
    dose.status = data.status
    dose.taken_at = to_minute(data.taken_at)
    dose.snoozed_until = to_minute(data.snoozed_until)
    db.commit()
    return dose
