import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useAuth } from "../store/auth";
import { Spinner } from "../components/ui/Spinner";

const schema = z.object({
  username: z.string().min(1, "Requerido"),
  password: z.string().min(1, "Requerido"),
});
type Form = z.infer<typeof schema>;

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: Form) => {
    setError("");
    try {
      await login(data.username, data.password);
      navigate("/");
    } catch {
      setError("Usuario o contraseña incorrectos");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo card */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/10 backdrop-blur mb-4">
            <span className="text-3xl font-bold text-white">R</span>
          </div>
          <h1 className="text-2xl font-bold text-white">RTV Centro Peru</h1>
          <p className="text-brand-200 text-sm mt-1">Sistema de Certificados GLP</p>
        </div>

        <div className="card shadow-2xl">
          <div className="p-8">
            <h2 className="text-xl font-semibold text-slate-800 mb-6">Iniciar sesión</h2>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="label">Usuario</label>
                <input
                  {...register("username")}
                  className={errors.username ? "input-error" : "input"}
                  placeholder="Ingresa tu usuario"
                  autoComplete="username"
                  autoFocus
                />
                {errors.username && <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>}
              </div>

              <div>
                <label className="label">Contraseña</label>
                <div className="relative">
                  <input
                    {...register("password")}
                    type={showPass ? "text" : "password"}
                    className={`${errors.password ? "input-error" : "input"} pr-10`}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
              </div>

              {error && (
                <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">
                  {error}
                </div>
              )}

              <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center py-2.5">
                {isSubmitting ? <Spinner className="h-4 w-4" /> : <LogIn size={16} />}
                {isSubmitting ? "Ingresando..." : "Ingresar"}
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-brand-300 text-xs mt-6">
          MTC · Entidad Certificadora de Conversión a GLP
        </p>
      </div>
    </div>
  );
}
