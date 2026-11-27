from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from config import settings

engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if "sqlite" in settings.database_url else {},
    echo=settings.debug,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from db import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    _create_sequences()


def _is_postgres() -> bool:
    return "postgresql" in settings.database_url.lower() or "postgres" in settings.database_url.lower()


def _create_sequences():
    if not _is_postgres():
        return
    with engine.connect() as conn:
        conn.execute(text(
            "CREATE SEQUENCE IF NOT EXISTS cert_correlativo_seq "
            "START WITH 1 INCREMENT BY 1 NO CYCLE"
        ))
        conn.commit()
