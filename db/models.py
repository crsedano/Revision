import enum
from datetime import datetime, date

from sqlalchemy import (
    Boolean, Column, Date, DateTime, Enum, Float,
    ForeignKey, Integer, String, Table, Text, func,
)
from sqlalchemy.orm import relationship

from db.database import Base


class UserRole(str, enum.Enum):
    admin = "admin"
    operator = "operator"


class VehicleSource(str, enum.Enum):
    scraper = "scraper"
    manual = "manual"


class CertificateStatus(str, enum.Enum):
    draft = "draft"
    issued = "issued"
    revoked = "revoked"


class CertificateTipo(str, enum.Enum):
    conversion = "conversion"
    inspeccion = "inspeccion"


user_sedes = Table(
    "user_sedes",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("sede_id", Integer, ForeignKey("sedes.id", ondelete="CASCADE"), primary_key=True),
)


class Empresa(Base):
    __tablename__ = "empresa"

    id = Column(Integer, primary_key=True, index=True)
    razon_social = Column(String(200), nullable=False, default="RTV Centro Peru")
    ruc = Column(String(11))
    direccion = Column(String(300))
    telefono = Column(String(20))
    email = Column(String(120))
    website = Column(String(200))
    resolucion_directorial = Column(String(100))
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


class Sede(Base):
    __tablename__ = "sedes"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False)
    direccion = Column(String(300))
    ciudad = Column(String(100))
    telefono = Column(String(20))
    activo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())

    certificates = relationship("Certificate", back_populates="sede")


class VehicleMarca(Base):
    __tablename__ = "vehicle_marcas"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(80), unique=True, nullable=False, index=True)
    pais_origen = Column(String(40))
    activo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())

    modelos = relationship("VehicleModelo", back_populates="marca", cascade="all, delete-orphan")


class VehicleModelo(Base):
    __tablename__ = "vehicle_modelos"

    id = Column(Integer, primary_key=True, index=True)
    marca_id = Column(Integer, ForeignKey("vehicle_marcas.id"), nullable=False)
    nombre = Column(String(80), nullable=False, index=True)
    categoria = Column(String(20))   # M1, M2, N1, L...
    activo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())

    marca = relationship("VehicleMarca", back_populates="modelos")
    versiones = relationship("VehicleVersion", back_populates="modelo", cascade="all, delete-orphan")


class VehicleVersion(Base):
    __tablename__ = "vehicle_versiones"

    id = Column(Integer, primary_key=True, index=True)
    modelo_id = Column(Integer, ForeignKey("vehicle_modelos.id"), nullable=False)
    nombre = Column(String(80), nullable=False)
    num_cilindros = Column(String(5))
    cilindrada = Column(String(10))
    combustible = Column(String(30))
    activo = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())

    modelo = relationship("VehicleModelo", back_populates="versiones")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(120), unique=True, nullable=False)
    full_name = Column(String(150))
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.operator, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    certificates = relationship("Certificate", back_populates="created_by_user")
    sedes = relationship("Sede", secondary="user_sedes", lazy="select")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    placa = Column(String(10), unique=True, nullable=False, index=True)

    propietario = Column(String(300))

    categoria = Column(String(10))
    marca = Column(String(60))
    modelo = Column(String(60))
    version = Column(String(60))
    anio_fabricacion = Column(String(4))
    vin = Column(String(30))
    num_motor = Column(String(30))

    num_cilindros = Column(String(5))
    cilindrada = Column(String(10))
    combustible_original = Column(String(30))
    num_ejes = Column(String(5))
    num_ruedas = Column(String(5))
    num_asientos = Column(String(5))
    num_pasajeros = Column(String(5))
    largo = Column(Float)
    ancho = Column(Float)
    alto = Column(Float)
    peso_neto = Column(Float)
    peso_bruto = Column(Float)
    carga_util = Column(Float)

    source = Column(Enum(VehicleSource), default=VehicleSource.scraper)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    certificates = relationship("Certificate", back_populates="vehicle")


class Certificate(Base):
    __tablename__ = "certificates"

    id = Column(Integer, primary_key=True, index=True)
    numero = Column(String(40), unique=True, nullable=False, index=True)
    # Correlativo global compartido entre todas las sedes (asignado por SEQUENCE en PostgreSQL)
    correlativo = Column(Integer, unique=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    sede_id = Column(Integer, ForeignKey("sedes.id"), nullable=True)

    # Taller de conversión
    taller_nombre = Column(String(200))
    taller_ruc = Column(String(11))
    taller_direccion = Column(String(300))

    # Pre-conversión
    combustible_original = Column(String(30))
    peso_neto_original = Column(Float)
    carga_util_original = Column(Float)

    # Post-conversión
    combustible_convertido = Column(String(30), default="BI-COMBUSTIBLE GLP")
    peso_neto_convertido = Column(Float)
    carga_util_convertido = Column(Float)

    # Vigencia
    fecha_expedicion = Column(Date, nullable=False)
    fecha_vencimiento = Column(Date)

    # Firmantes
    nombre_gerente = Column(String(150))
    cargo_gerente = Column(String(100))
    nombre_ingeniero = Column(String(150))
    cip_ingeniero = Column(String(20))

    observaciones = Column(Text)

    tipo = Column(Enum(CertificateTipo), default=CertificateTipo.conversion, nullable=False)
    status = Column(Enum(CertificateStatus), default=CertificateStatus.draft)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    vehicle = relationship("Vehicle", back_populates="certificates")
    sede = relationship("Sede", back_populates="certificates")
    created_by_user = relationship("User", back_populates="certificates")
    components = relationship("CertificateComponent", back_populates="certificate",
                              cascade="all, delete-orphan", order_by="CertificateComponent.item")


class CertificateComponent(Base):
    __tablename__ = "certificate_components"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=False)
    item = Column(Integer, nullable=False)
    componente = Column(String(80), nullable=False)
    marca = Column(String(80))
    modelo = Column(String(100))
    num_serie = Column(String(80))

    certificate = relationship("Certificate", back_populates="components")
