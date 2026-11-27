from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator
import re

from db.models import UserRole, VehicleSource, CertificateStatus, CertificateTipo


# ── Empresa ───────────────────────────────────────────────────────────────────

class EmpresaIn(BaseModel):
    razon_social: str
    ruc: Optional[str] = None
    direccion: Optional[str] = None
    telefono: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    resolucion_directorial: Optional[str] = None


class EmpresaOut(EmpresaIn):
    id: int
    updated_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ── Sedes ─────────────────────────────────────────────────────────────────────

class SedeIn(BaseModel):
    nombre: str
    direccion: Optional[str] = None
    ciudad: Optional[str] = None
    telefono: Optional[str] = None
    activo: bool = True


class SedeOut(SedeIn):
    id: int
    created_at: datetime
    model_config = {"from_attributes": True}


# ── Catálogo vehicular ────────────────────────────────────────────────────────

class VersionIn(BaseModel):
    nombre: str
    num_cilindros: Optional[str] = None
    cilindrada: Optional[str] = None
    combustible: Optional[str] = None
    activo: bool = True

class VersionOut(VersionIn):
    id: int
    modelo_id: int
    created_at: datetime
    model_config = {"from_attributes": True}


class ModeloIn(BaseModel):
    nombre: str
    categoria: Optional[str] = None
    activo: bool = True

class ModeloOut(ModeloIn):
    id: int
    marca_id: int
    versiones: list[VersionOut] = []
    created_at: datetime
    model_config = {"from_attributes": True}

class ModeloFlat(BaseModel):
    id: int
    nombre: str
    categoria: Optional[str]
    activo: bool
    model_config = {"from_attributes": True}


class MarcaIn(BaseModel):
    nombre: str
    pais_origen: Optional[str] = None
    activo: bool = True

class MarcaOut(MarcaIn):
    id: int
    modelos: list[ModeloFlat] = []
    created_at: datetime
    model_config = {"from_attributes": True}

class MarcaFlat(BaseModel):
    id: int
    nombre: str
    pais_origen: Optional[str]
    activo: bool
    model_config = {"from_attributes": True}


# ── Auth ──────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


# ── Users ─────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None
    password: str
    role: UserRole = UserRole.operator
    sede_ids: list[int] = []

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Mínimo 8 caracteres")
        return v


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None
    sede_ids: Optional[list[int]] = None

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(v) < 8:
            raise ValueError("Mínimo 8 caracteres")
        return v


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    full_name: Optional[str]
    role: UserRole
    is_active: bool
    created_at: datetime
    sede_ids: list[int] = []

    @classmethod
    def model_validate(cls, obj, **kw):
        instance = super().model_validate(obj, **kw)
        if hasattr(obj, "sedes"):
            instance.sede_ids = [s.id for s in obj.sedes]
        return instance

    model_config = {"from_attributes": True}


# ── Vehicles ──────────────────────────────────────────────────────────────────

class VehicleBase(BaseModel):
    placa: str
    propietario: Optional[str] = None
    categoria: Optional[str] = None
    marca: Optional[str] = None
    modelo: Optional[str] = None
    version: Optional[str] = None
    anio_fabricacion: Optional[str] = None
    vin: Optional[str] = None
    num_motor: Optional[str] = None
    num_cilindros: Optional[str] = None
    cilindrada: Optional[str] = None
    combustible_original: Optional[str] = None
    num_ejes: Optional[str] = None
    num_ruedas: Optional[str] = None
    num_asientos: Optional[str] = None
    num_pasajeros: Optional[str] = None
    largo: Optional[float] = None
    ancho: Optional[float] = None
    alto: Optional[float] = None
    peso_neto: Optional[float] = None
    peso_bruto: Optional[float] = None
    carga_util: Optional[float] = None

    @field_validator("placa")
    @classmethod
    def normalize_plate(cls, v: str) -> str:
        return v.upper().strip().replace(" ", "")


class VehicleCreate(VehicleBase):
    source: VehicleSource = VehicleSource.manual


class VehicleUpdate(BaseModel):
    propietario: Optional[str] = None
    categoria: Optional[str] = None
    marca: Optional[str] = None
    modelo: Optional[str] = None
    version: Optional[str] = None
    anio_fabricacion: Optional[str] = None
    vin: Optional[str] = None
    num_motor: Optional[str] = None
    num_cilindros: Optional[str] = None
    cilindrada: Optional[str] = None
    combustible_original: Optional[str] = None
    num_ejes: Optional[str] = None
    num_ruedas: Optional[str] = None
    num_asientos: Optional[str] = None
    num_pasajeros: Optional[str] = None
    largo: Optional[float] = None
    ancho: Optional[float] = None
    alto: Optional[float] = None
    peso_neto: Optional[float] = None
    peso_bruto: Optional[float] = None
    carga_util: Optional[float] = None


class VehicleOut(VehicleBase):
    id: int
    source: VehicleSource
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class VehicleLookupResult(BaseModel):
    vehicle: VehicleOut
    from_cache: bool
    scraper_success: bool
    message: Optional[str] = None


# ── Certificate Components ────────────────────────────────────────────────────

class ComponentIn(BaseModel):
    item: int
    componente: str
    marca: Optional[str] = None
    modelo: Optional[str] = None
    num_serie: Optional[str] = None


class ComponentOut(ComponentIn):
    id: int
    model_config = {"from_attributes": True}


# ── Certificates ──────────────────────────────────────────────────────────────

class CertificateCreate(BaseModel):
    vehicle_id: int
    tipo: CertificateTipo = CertificateTipo.conversion
    sede_id: Optional[int] = None
    taller_nombre: Optional[str] = None
    taller_ruc: Optional[str] = None
    taller_direccion: Optional[str] = None
    combustible_original: Optional[str] = None
    peso_neto_original: Optional[float] = None
    carga_util_original: Optional[float] = None
    combustible_convertido: str = "BI-COMBUSTIBLE GLP"
    peso_neto_convertido: Optional[float] = None
    carga_util_convertido: Optional[float] = None
    fecha_expedicion: date
    fecha_vencimiento: Optional[date] = None
    nombre_gerente: Optional[str] = None
    cargo_gerente: Optional[str] = None
    nombre_ingeniero: Optional[str] = None
    cip_ingeniero: Optional[str] = None
    observaciones: Optional[str] = None
    components: list[ComponentIn] = []


class CertificateUpdate(BaseModel):
    taller_nombre: Optional[str] = None
    taller_ruc: Optional[str] = None
    taller_direccion: Optional[str] = None
    combustible_original: Optional[str] = None
    peso_neto_original: Optional[float] = None
    carga_util_original: Optional[float] = None
    combustible_convertido: Optional[str] = None
    peso_neto_convertido: Optional[float] = None
    carga_util_convertido: Optional[float] = None
    fecha_expedicion: Optional[date] = None
    fecha_vencimiento: Optional[date] = None
    nombre_gerente: Optional[str] = None
    cargo_gerente: Optional[str] = None
    nombre_ingeniero: Optional[str] = None
    cip_ingeniero: Optional[str] = None
    observaciones: Optional[str] = None
    components: Optional[list[ComponentIn]] = None


class CertificateOut(BaseModel):
    id: int
    numero: str
    correlativo: Optional[int] = None
    vehicle_id: int
    vehicle: Optional[VehicleOut] = None
    tipo: CertificateTipo = CertificateTipo.conversion
    sede_id: Optional[int] = None
    sede: Optional[SedeOut] = None
    taller_nombre: Optional[str]
    taller_ruc: Optional[str]
    taller_direccion: Optional[str]
    combustible_original: Optional[str]
    peso_neto_original: Optional[float]
    carga_util_original: Optional[float]
    combustible_convertido: Optional[str]
    peso_neto_convertido: Optional[float]
    carga_util_convertido: Optional[float]
    fecha_expedicion: date
    fecha_vencimiento: Optional[date]
    nombre_gerente: Optional[str]
    cargo_gerente: Optional[str]
    nombre_ingeniero: Optional[str]
    cip_ingeniero: Optional[str]
    observaciones: Optional[str]
    status: CertificateStatus
    components: list[ComponentOut] = []
    created_by: Optional[int]
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Pagination ────────────────────────────────────────────────────────────────

class PaginatedVehicles(BaseModel):
    items: list[VehicleOut]
    total: int
    page: int
    page_size: int
    pages: int


class PaginatedCertificates(BaseModel):
    items: list[CertificateOut]
    total: int
    page: int
    page_size: int
    pages: int
