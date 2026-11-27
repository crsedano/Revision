from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False

    # Database
    database_url: str = "sqlite:///./rtv_centro.db"

    # Auth — JWT
    jwt_secret: str = "CHANGE_ME_IN_PRODUCTION_USE_LONG_RANDOM_STRING"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 120  # 2 horas
    cookie_secure: bool = True     # False solo en dev sin HTTPS

    # CORS origins permitidos (separados por coma)
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # Scraper — "virtual" usa Xvfb (mejor tasa Turnstile en Linux/Docker), "true"=headless puro, "false"=headed
    browser_headless: str = "true"
    scraper_timeout_ms: int = 45000
    scraper_max_retries: int = 2

    # OCR — en Windows instalar desde https://github.com/UB-Mannheim/tesseract/wiki
    tesseract_cmd: str = "tesseract"
    ocr_lang: str = "spa"

    # Cache — TTL en segundos para resultados por placa
    cache_ttl: int = 3600
    cache_max_size: int = 500

    # SUNARP
    sunarp_url: str = "https://consultavehicular.sunarp.gob.pe/consulta-vehicular"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
