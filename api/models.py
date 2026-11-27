from typing import Optional
from pydantic import BaseModel, field_validator
import re


class ConsultaRequest(BaseModel):
    placa: str

    @field_validator("placa")
    @classmethod
    def validate_placa(cls, v: str) -> str:
        v = v.upper().strip()
        # Peru: formato ABC-123, ABC123, A1B-234, etc.
        if not re.match(r"^[A-Z0-9]{2,8}(-[A-Z0-9]{2,4})?$", v):
            raise ValueError("Formato de placa inválido")
        return v


class CamposVehiculares():
    placa: Optional[str] = None
    propietario: Optional[str] = None
    marca: Optional[str] = None
    modelo: Optional[str] = None
    anio_fabricacion: Optional[str] = None
    anio_modelo: Optional[str] = None
    color: Optional[str] = None
    categoria: Optional[str] = None
    clase: Optional[str] = None
    carroceria: Optional[str] = None
    num_ejes: Optional[str] = None
    tara: Optional[str] = None
    carga_util: Optional[str] = None
    peso_bruto: Optional[str] = None
    asientos: Optional[str] = None
    pasajeros: Optional[str] = None
    num_motor: Optional[str] = None
    vin: Optional[str] = None
    combustible: Optional[str] = None
    cilindrada: Optional[str] = None
    gravamenes: Optional[str] = None
    estado: Optional[str] = None
    alerta_robo: Optional[str] = None
    departamento: Optional[str] = None


class ConsultaResponse(BaseModel):
    placa: str
    campos: CamposVehiculares
    texto_completo: str
    imagen_base64: Optional[str] = None
    cached: bool = False


class ErrorResponse(BaseModel):
    error: str
    detalle: Optional[str] = None
