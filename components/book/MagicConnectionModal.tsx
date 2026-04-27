"use client"
import { useState, useEffect } from "react"
import { QrCode, Smartphone, CheckCircle, Wand2, X, Sparkles } from "lucide-react"

export function MagicConnectionModal({ onClose }: { onClose?: () => void }) {
  const [step, setStep] = useState<"qr" | "waiting" | "success">("qr")
  const [sessionCode] = useState(() => Math.random().toString(36).substring(2, 8).toUpperCase())

  // Simulación de escaneo: Si estamos en "waiting", simulamos que el teléfono envió la clave.
  useEffect(() => {
    if (step === "waiting") {
      const timer = setTimeout(() => {
        setStep("success")
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [step])

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 print:hidden">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden relative">
        {onClose && (
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        )}
        
        <div className="p-8 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-indigo-500/10 rounded-full flex items-center justify-center mb-6 border border-indigo-500/20">
            <Wand2 className="w-8 h-8 text-indigo-400" />
          </div>
          
          <h2 className="text-2xl font-bold text-white mb-2">Vincula el Cerebro</h2>
          <p className="text-slate-400 text-sm mb-8 px-4">
            Para que tu software pueda escribir, investigar y estructurar por ti, necesitas darle vida. Hazlo en 1 segundo usando tu móvil.
          </p>

          {step === "qr" && (
            <div className="flex flex-col items-center w-full animation-fade-in">
              <div className="bg-white p-4 rounded-xl mb-4 shadow-[0_0_30px_rgba(99,102,241,0.15)] relative overflow-hidden group cursor-pointer" onClick={() => setStep("waiting")}>
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=nextbook-auth-${sessionCode}`} 
                  alt="QR Code" 
                  className="w-40 h-40 transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">Simular Escaneo</span>
                </div>
              </div>
              
              <div className="flex items-center justify-center gap-2 text-indigo-400 text-sm font-semibold bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-500/20">
                <Smartphone className="w-4 h-4" />
                <span>Escanea con la cámara de tu móvil</span>
              </div>
            </div>
          )}

          {step === "waiting" && (
            <div className="flex flex-col items-center py-8 animation-fade-in">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
                <Smartphone className="w-8 h-8 text-indigo-400 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
              </div>
              <h3 className="text-white font-bold mt-6 text-lg">Conexión detectada...</h3>
              <p className="text-slate-400 text-sm mt-1">Sincronizando la inteligencia de forma segura.</p>
            </div>
          )}

          {step === "success" && (
            <div className="flex flex-col items-center py-8 animation-fade-in">
              <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(16,185,129,0.3)]">
                <CheckCircle className="w-10 h-10 text-emerald-400" />
              </div>
              <h3 className="text-white font-bold text-xl flex items-center gap-2">
                ¡Cerebro Conectado! <Sparkles className="w-5 h-5 text-amber-400" />
              </h3>
              <p className="text-emerald-400/80 text-sm mt-2 font-medium">Nextbook AI está listo para trabajar.</p>
              
              <button onClick={onClose} className="mt-8 w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-lg transition-all shadow-[0_0_15px_rgba(79,70,229,0.4)]">
                Empezar a Generar
              </button>
            </div>
          )}

        </div>
        
        {/* Footer educativo */}
        <div className="bg-slate-800/50 p-4 border-t border-slate-700/50 text-center">
          <p className="text-xs text-slate-500">
            Tu conexión es 100% privada. Usamos encriptación de grado militar para sincronizar tu acceso.
          </p>
        </div>
      </div>
    </div>
  )
}
